use anchor_lang::prelude::*;
use anchor_spl::token::{Token, TokenAccount};

use crate::constants::*;
use crate::errors::FlowdrenError;
use crate::events::FundsPaidOut;
use crate::instructions::streams::pay_from_vault;
use crate::state::{PendingPayout, Vault};

#[derive(Accounts)]
#[instruction(payout_id: u64)]
pub struct CreateOneTimePayout<'info> {
    #[account(mut)]
    pub authority: Signer<'info>,
    /// CHECK: recipient identity; tokens go to recipient_usdc_token_account, whose owner is checked.
    pub recipient: AccountInfo<'info>,
    #[account(
        mut,
        seeds = [VAULT_SEED, authority.key().as_ref()],
        bump = vault.bump,
        has_one = authority,
        has_one = usdc_token_account
    )]
    pub vault: Account<'info, Vault>,
    #[account(
        init,
        payer = authority,
        space = 8 + PendingPayout::INIT_SPACE,
        seeds = [PENDING_PAYOUT_SEED, vault.key().as_ref(), &payout_id.to_le_bytes()],
        bump
    )]
    pub pending_payout: Account<'info, PendingPayout>,
    #[account(mut)]
    pub usdc_token_account: Account<'info, TokenAccount>,
    #[account(
        mut,
        constraint = recipient_usdc_token_account.owner == recipient.key() @ FlowdrenError::InvalidTokenOwner,
        constraint = recipient_usdc_token_account.mint == vault.usdc_mint @ FlowdrenError::InvalidMint
    )]
    pub recipient_usdc_token_account: Account<'info, TokenAccount>,
    pub token_program: Program<'info, Token>,
    pub system_program: Program<'info, System>,
}

/// Pays immediately only when no approvals are needed AND `execute_after`
/// has passed; otherwise reserves the amount and waits.
pub fn handle_create_one_time_payout(
    ctx: Context<CreateOneTimePayout>,
    payout_id: u64,
    amount: u64,
    execute_after: i64,
) -> Result<()> {
    require!(amount > 0, FlowdrenError::InvalidAmount);
    let now = Clock::get()?.unix_timestamp;
    let balance = ctx.accounts.usdc_token_account.amount;
    let needs_approval = ctx.accounts.vault.needs_approval(amount);
    let immediate = !needs_approval && execute_after <= now;
    if !needs_approval {
        // Unilateral spend: draw down the authority's budget (no-op in bootstrap mode).
        ctx.accounts.vault.consume_unilateral(amount)?;
    }

    if immediate {
        require!(ctx.accounts.vault.available(balance) >= amount, FlowdrenError::InsufficientBalance);
        pay_from_vault(
            &ctx.accounts.token_program,
            &ctx.accounts.vault,
            &ctx.accounts.usdc_token_account,
            ctx.accounts.recipient_usdc_token_account.to_account_info(),
            amount,
        )?;
        ctx.accounts.vault.record_withdrawal(amount)?;
        emit!(FundsPaidOut { vault: ctx.accounts.vault.key(), recipient: ctx.accounts.recipient.key(), amount, kind: 2 });
    } else {
        ctx.accounts.vault.reserve(amount, balance)?;
    }

    let vault = &ctx.accounts.vault;
    let payout = &mut ctx.accounts.pending_payout;
    payout.vault = vault.key();
    payout.recipient = ctx.accounts.recipient.key();
    payout.amount = amount;
    payout.payout_id = payout_id;
    payout.execute_after = execute_after;
    payout.approved_mask = 0;
    payout.required_approvals = if needs_approval { vault.approval_threshold } else { 0 };
    payout.config_version = vault.config_version;
    payout.executed = immediate;
    payout.cancelled = false;
    payout.bump = ctx.bumps.pending_payout;
    Ok(())
}

#[derive(Accounts)]
pub struct ApprovePayout<'info> {
    pub approver: Signer<'info>,
    #[account(
        mut,
        seeds = [VAULT_SEED, vault.authority.as_ref()],
        bump = vault.bump,
        has_one = usdc_token_account
    )]
    pub vault: Account<'info, Vault>,
    #[account(
        mut,
        seeds = [PENDING_PAYOUT_SEED, vault.key().as_ref(), &pending_payout.payout_id.to_le_bytes()],
        bump = pending_payout.bump,
        has_one = vault,
        has_one = recipient
    )]
    pub pending_payout: Account<'info, PendingPayout>,
    /// CHECK: matched by pending_payout.has_one = recipient
    pub recipient: AccountInfo<'info>,
    #[account(
        mut,
        constraint = recipient_usdc_token_account.owner == recipient.key() @ FlowdrenError::InvalidTokenOwner,
        constraint = recipient_usdc_token_account.mint == vault.usdc_mint @ FlowdrenError::InvalidMint
    )]
    pub recipient_usdc_token_account: Account<'info, TokenAccount>,
    #[account(mut)]
    pub usdc_token_account: Account<'info, TokenAccount>,
    pub token_program: Program<'info, Token>,
}

fn try_execute(accts: &mut ApprovePayout, now: i64) -> Result<bool> {
    let p = &accts.pending_payout;
    let ready = p.approved_mask.count_ones() as u8 >= p.required_approvals && now >= p.execute_after;
    if !ready {
        return Ok(false);
    }
    let amount = p.amount;
    pay_from_vault(
        &accts.token_program,
        &accts.vault,
        &accts.usdc_token_account,
        accts.recipient_usdc_token_account.to_account_info(),
        amount,
    )?;
    accts.pending_payout.executed = true;
    accts.vault.release(amount)?;
    accts.vault.record_withdrawal(amount)?;
    emit!(FundsPaidOut { vault: accts.vault.key(), recipient: accts.recipient.key(), amount, kind: 2 });
    Ok(true)
}

fn check_open(p: &PendingPayout, vault: &Vault) -> Result<()> {
    require!(!p.executed && !p.cancelled, FlowdrenError::PayoutAlreadyExecuted);
    if p.required_approvals > 0 {
        require!(p.config_version == vault.config_version, FlowdrenError::StaleConfiguration);
    }
    Ok(())
}

/// Records an approval. Executes in the same instruction only if the
/// threshold is met and `execute_after` has passed; a future
/// `execute_after` no longer rolls back the approval.
pub fn handle_approve_payout(ctx: Context<ApprovePayout>) -> Result<()> {
    check_open(&ctx.accounts.pending_payout, &ctx.accounts.vault)?;
    let idx = ctx
        .accounts
        .vault
        .is_approver(&ctx.accounts.approver.key())
        .ok_or(FlowdrenError::NotAnApprover)?;
    let bit = 1u8 << idx;
    let payout = &mut ctx.accounts.pending_payout;
    require!(payout.approved_mask & bit == 0, FlowdrenError::AlreadyApproved);
    payout.approved_mask |= bit;
    let now = Clock::get()?.unix_timestamp;
    try_execute(ctx.accounts, now)?;
    Ok(())
}

/// Permissionless execution once approvals and time lock are satisfied.
pub fn handle_execute_pending_payout(ctx: Context<ApprovePayout>) -> Result<()> {
    check_open(&ctx.accounts.pending_payout, &ctx.accounts.vault)?;
    let p = &ctx.accounts.pending_payout;
    require!(
        p.approved_mask.count_ones() as u8 >= p.required_approvals,
        FlowdrenError::InsufficientApprovals
    );
    let now = Clock::get()?.unix_timestamp;
    require!(now >= p.execute_after, FlowdrenError::PayoutNotReady);
    try_execute(ctx.accounts, now)?;
    Ok(())
}

#[derive(Accounts)]
pub struct CancelPendingPayout<'info> {
    pub authority: Signer<'info>,
    #[account(
        mut,
        seeds = [VAULT_SEED, authority.key().as_ref()],
        bump = vault.bump,
        has_one = authority
    )]
    pub vault: Account<'info, Vault>,
    #[account(mut, has_one = vault)]
    pub pending_payout: Account<'info, PendingPayout>,
}

/// Authority cancels an unexecuted payout and releases its reservation
/// (also the recovery path for payouts made stale by a config change).
pub fn handle_cancel_pending_payout(ctx: Context<CancelPendingPayout>) -> Result<()> {
    let p = &mut ctx.accounts.pending_payout;
    require!(!p.executed && !p.cancelled, FlowdrenError::PayoutAlreadyExecuted);
    p.cancelled = true;
    let amount = p.amount;
    ctx.accounts.vault.release(amount)?;
    Ok(())
}
