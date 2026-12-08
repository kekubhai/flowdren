//! Governed configuration changes.
//!
//! Once governance is active the authority can only tighten the vault's
//! configuration on its own. Loosening it (adding/removing approvers,
//! lowering the threshold, raising the unilateral budget or trade cap) goes
//! through a ConfigProposal approved by the current threshold, with the same
//! voting rules as trades: one vote PDA per approver, config_version
//! snapshots, expiry.

use anchor_lang::prelude::*;

use crate::constants::*;
use crate::errors::FlowdrenError;
use crate::events::ConfigProposalUpdated;
use crate::instructions::vault_admin::emit_change;
use crate::state::*;

fn emit_update(vault: Pubkey, key: Pubkey, p: &ConfigProposal) {
    emit!(ConfigProposalUpdated {
        vault,
        proposal: key,
        proposal_id: p.proposal_id,
        change: p.change,
        status: p.status,
        approvals: p.approvals,
        rejections: p.rejections,
    });
}

// ─── create_config_proposal ─────────────────────────────────────────────────

#[derive(Accounts)]
pub struct CreateConfigProposal<'info> {
    #[account(mut)]
    pub proposer: Signer<'info>,
    #[account(
        mut,
        seeds = [VAULT_SEED, vault.authority.as_ref()],
        bump = vault.bump
    )]
    pub vault: Box<Account<'info, Vault>>,
    #[account(
        init,
        payer = proposer,
        space = 8 + ConfigProposal::INIT_SPACE,
        seeds = [CONFIG_SEED, vault.key().as_ref(), &vault.proposal_count.to_le_bytes()],
        bump
    )]
    pub proposal: Box<Account<'info, ConfigProposal>>,
    pub system_program: Program<'info, System>,
}

pub fn handle_create_config_proposal(
    ctx: Context<CreateConfigProposal>,
    change: ConfigChange,
    ttl_seconds: i64,
) -> Result<()> {
    let now = Clock::get()?.unix_timestamp;
    let vault = &mut ctx.accounts.vault;
    require!(vault.is_member(&ctx.accounts.proposer.key()), FlowdrenError::NotAMember);
    // In bootstrap mode the authority configures directly.
    require!(vault.is_governed(), FlowdrenError::ThresholdNotConfigured);
    require!(
        (MIN_PROPOSAL_TTL..=MAX_PROPOSAL_TTL).contains(&ttl_seconds),
        FlowdrenError::InvalidTtl
    );
    // Reject changes that cannot apply now (duplicate approver, unreachable
    // threshold, ...). They are validated again at execution.
    let mut probe: Vault = (***vault).clone();
    probe.apply(&change)?;

    let id = vault.proposal_count;
    vault.proposal_count = id.checked_add(1).ok_or(FlowdrenError::MathOverflow)?;

    let p = &mut ctx.accounts.proposal;
    p.vault = vault.key();
    p.proposal_id = id;
    p.proposer = ctx.accounts.proposer.key();
    p.change = change;
    p.approvals = 0;
    p.rejections = 0;
    p.required_approvals = vault.approval_threshold;
    p.config_version = vault.config_version;
    p.status = ProposalStatus::Pending;
    p.created_at = now;
    p.expires_at = now + ttl_seconds;
    p.executed_at = 0;
    p.bump = ctx.bumps.proposal;
    emit_update(vault.key(), p.key(), p);
    Ok(())
}

// ─── vote_config_proposal ───────────────────────────────────────────────────

#[derive(Accounts)]
pub struct VoteConfig<'info> {
    #[account(mut)]
    pub approver: Signer<'info>,
    #[account(
        seeds = [VAULT_SEED, vault.authority.as_ref()],
        bump = vault.bump
    )]
    pub vault: Box<Account<'info, Vault>>,
    #[account(
        mut,
        seeds = [CONFIG_SEED, vault.key().as_ref(), &proposal.proposal_id.to_le_bytes()],
        bump = proposal.bump,
        has_one = vault
    )]
    pub proposal: Box<Account<'info, ConfigProposal>>,
    /// `init` fails if this approver already voted: no double votes.
    #[account(
        init,
        payer = approver,
        space = 8 + TradeApproval::INIT_SPACE,
        seeds = [TRADE_VOTE_SEED, proposal.key().as_ref(), approver.key().as_ref()],
        bump
    )]
    pub vote: Box<Account<'info, TradeApproval>>,
    pub system_program: Program<'info, System>,
}

pub fn handle_vote_config_proposal(ctx: Context<VoteConfig>, approve: bool) -> Result<()> {
    let now = Clock::get()?.unix_timestamp;
    let vault = &ctx.accounts.vault;
    let p = &mut ctx.accounts.proposal;
    require!(vault.is_approver(&ctx.accounts.approver.key()).is_some(), FlowdrenError::NotAnApprover);
    require!(p.status == ProposalStatus::Pending, FlowdrenError::InvalidProposalState);
    require!(now < p.expires_at, FlowdrenError::ProposalExpired);
    require!(p.config_version == vault.config_version, FlowdrenError::StaleConfiguration);

    let v = &mut ctx.accounts.vote;
    v.proposal = p.key();
    v.approver = ctx.accounts.approver.key();
    v.approve = approve;
    v.voted_at = now;
    v.bump = ctx.bumps.vote;

    if approve {
        p.approvals += 1;
        if p.approvals >= p.required_approvals {
            p.status = ProposalStatus::Approved;
        }
    } else {
        p.rejections += 1;
        if vault.approver_count.saturating_sub(p.rejections) < p.required_approvals {
            p.status = ProposalStatus::Rejected;
        }
    }
    emit_update(vault.key(), p.key(), p);
    Ok(())
}

// ─── execute_config_proposal ────────────────────────────────────────────────

#[derive(Accounts)]
pub struct ExecuteConfig<'info> {
    pub executor: Signer<'info>,
    #[account(
        mut,
        seeds = [VAULT_SEED, vault.authority.as_ref()],
        bump = vault.bump
    )]
    pub vault: Box<Account<'info, Vault>>,
    #[account(
        mut,
        seeds = [CONFIG_SEED, vault.key().as_ref(), &proposal.proposal_id.to_le_bytes()],
        bump = proposal.bump,
        has_one = vault
    )]
    pub proposal: Box<Account<'info, ConfigProposal>>,
}

pub fn handle_execute_config_proposal(ctx: Context<ExecuteConfig>) -> Result<()> {
    let now = Clock::get()?.unix_timestamp;
    let vault = &mut ctx.accounts.vault;
    let p = &mut ctx.accounts.proposal;
    require!(vault.is_member(&ctx.accounts.executor.key()), FlowdrenError::NotAMember);
    require!(p.status == ProposalStatus::Approved, FlowdrenError::InvalidProposalState);
    require!(p.approvals >= p.required_approvals, FlowdrenError::InsufficientApprovals);
    require!(now < p.expires_at, FlowdrenError::ProposalExpired);
    require!(p.config_version == vault.config_version, FlowdrenError::StaleConfiguration);

    vault.apply(&p.change)?;
    p.status = ProposalStatus::Executed;
    p.executed_at = now;
    emit_change(vault, &p.change);
    emit_update(vault.key(), p.key(), p);
    Ok(())
}

// ─── close_config_proposal ──────────────────────────────────────────────────

#[derive(Accounts)]
pub struct CloseConfig<'info> {
    pub caller: Signer<'info>,
    #[account(
        seeds = [VAULT_SEED, vault.authority.as_ref()],
        bump = vault.bump
    )]
    pub vault: Box<Account<'info, Vault>>,
    #[account(
        mut,
        seeds = [CONFIG_SEED, vault.key().as_ref(), &proposal.proposal_id.to_le_bytes()],
        bump = proposal.bump,
        has_one = vault
    )]
    pub proposal: Box<Account<'info, ConfigProposal>>,
}

/// The proposer or the authority may cancel an open proposal; anyone may
/// mark an expired one. Config proposals reserve nothing, so closing only
/// changes status.
pub fn handle_close_config_proposal(ctx: Context<CloseConfig>) -> Result<()> {
    let now = Clock::get()?.unix_timestamp;
    let caller = ctx.accounts.caller.key();
    let vault = &ctx.accounts.vault;
    let p = &mut ctx.accounts.proposal;
    require!(p.is_open(), FlowdrenError::InvalidProposalState);
    p.status = if caller == p.proposer || caller == vault.authority {
        ProposalStatus::Cancelled
    } else {
        require!(now >= p.expires_at, FlowdrenError::Unauthorized);
        ProposalStatus::Expired
    };
    emit_update(vault.key(), p.key(), p);
    Ok(())
}
