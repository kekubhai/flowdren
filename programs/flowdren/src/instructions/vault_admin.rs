use anchor_lang::prelude::*;
use anchor_spl::token::{self, Mint, Token, TokenAccount, Transfer};

use crate::constants::*;
use crate::errors::FlowdrenError;
use crate::events::*;
use crate::state::{ConfigChange, Vault};

// ─── initialize_vault ───────────────────────────────────────────────────────

#[derive(Accounts)]
pub struct InitializeVault<'info> {
    #[account(mut)]
    pub authority: Signer<'info>,
    pub usdc_mint: Account<'info, Mint>,
    #[account(
        init,
        payer = authority,
        space = 8 + Vault::INIT_SPACE,
        seeds = [VAULT_SEED, authority.key().as_ref()],
        bump
    )]
    pub vault: Account<'info, Vault>,
    #[account(
        init,
        payer = authority,
        token::mint = usdc_mint,
        token::authority = vault,
        seeds = [VAULT_USDC_SEED, vault.key().as_ref()],
        bump
    )]
    pub usdc_token_account: Account<'info, TokenAccount>,
    pub token_program: Program<'info, Token>,
    pub system_program: Program<'info, System>,
    pub rent: Sysvar<'info, Rent>,
}

pub fn handle_initialize_vault(ctx: Context<InitializeVault>) -> Result<()> {
    let vault = &mut ctx.accounts.vault;
    vault.authority = ctx.accounts.authority.key();
    vault.usdc_mint = ctx.accounts.usdc_mint.key();
    vault.usdc_token_account = ctx.accounts.usdc_token_account.key();
    vault.total_deposited = 0;
    vault.total_withdrawn = 0;
    vault.total_invested = 0;
    vault.total_divested = 0;
    vault.total_redeemed = 0;
    vault.reserved = 0;
    vault.bump = ctx.bumps.vault;
    vault.token_account_bump = ctx.bumps.usdc_token_account;
    vault.approvers = [Pubkey::default(); MAX_APPROVERS];
    vault.approver_count = 0;
    // Single-admin mode until approvers + a threshold are configured.
    vault.approval_threshold = 0;
    // Once a threshold is set, every payout above 0 needs approvals unless the
    // authority explicitly raises its unilateral limit.
    vault.payout_threshold = 0;
    vault.max_trade_amount = u64::MAX;
    vault.config_version = 0;
    vault.proposal_count = 0;
    emit!(VaultInitialized {
        vault: vault.key(),
        authority: vault.authority,
        usdc_mint: vault.usdc_mint,
    });
    Ok(())
}

// ─── deposit (anyone) ───────────────────────────────────────────────────────

#[derive(Accounts)]
pub struct Deposit<'info> {
    pub depositor: Signer<'info>,
    #[account(
        mut,
        seeds = [VAULT_SEED, vault.authority.as_ref()],
        bump = vault.bump,
        has_one = usdc_token_account
    )]
    pub vault: Account<'info, Vault>,
    #[account(
        mut,
        constraint = depositor_usdc_token_account.owner == depositor.key() @ FlowdrenError::InvalidTokenOwner,
        constraint = depositor_usdc_token_account.mint == vault.usdc_mint @ FlowdrenError::InvalidMint
    )]
    pub depositor_usdc_token_account: Account<'info, TokenAccount>,
    #[account(
        mut,
        seeds = [VAULT_USDC_SEED, vault.key().as_ref()],
        bump = vault.token_account_bump,
    )]
    pub usdc_token_account: Account<'info, TokenAccount>,
    pub token_program: Program<'info, Token>,
}

pub fn handle_deposit(ctx: Context<Deposit>, amount: u64) -> Result<()> {
    require!(amount > 0, FlowdrenError::InvalidAmount);
    token::transfer(
        CpiContext::new(
            ctx.accounts.token_program.to_account_info(),
            Transfer {
                from: ctx.accounts.depositor_usdc_token_account.to_account_info(),
                to: ctx.accounts.usdc_token_account.to_account_info(),
                authority: ctx.accounts.depositor.to_account_info(),
            },
        ),
        amount,
    )?;
    let vault = &mut ctx.accounts.vault;
    vault.total_deposited = vault
        .total_deposited
        .checked_add(amount)
        .ok_or(FlowdrenError::MathOverflow)?;
    ctx.accounts.usdc_token_account.reload()?;
    emit!(Deposited {
        vault: vault.key(),
        depositor: ctx.accounts.depositor.key(),
        amount,
        vault_balance: ctx.accounts.usdc_token_account.amount,
    });
    Ok(())
}

// ─── governance configuration (authority only) ──────────────────────────────

#[derive(Accounts)]
pub struct ManageApprovers<'info> {
    pub authority: Signer<'info>,
    #[account(
        mut,
        seeds = [VAULT_SEED, authority.key().as_ref()],
        bump = vault.bump,
        has_one = authority
    )]
    pub vault: Account<'info, Vault>,
}

pub(crate) fn emit_config(vault: &Account<Vault>) {
    emit!(GovernanceConfigChanged {
        vault: vault.key(),
        approver_count: vault.approver_count,
        approval_threshold: vault.approval_threshold,
        config_version: vault.config_version,
    });
}

/// The authority's direct path. Allowed for every change in bootstrap mode;
/// once governance is active, only for changes that tighten control
/// (raise the threshold, lower a limit). Everything else needs an approved
/// config proposal (see config_governance.rs).
fn apply_direct(vault: &mut Account<Vault>, change: ConfigChange) -> Result<()> {
    require!(vault.is_unilateral(&change), FlowdrenError::GovernanceRequired);
    vault.apply(&change)?;
    emit_change(vault, &change);
    Ok(())
}

pub(crate) fn emit_change(vault: &Account<Vault>, change: &ConfigChange) {
    match change {
        ConfigChange::SetPayoutThreshold(_) | ConfigChange::SetMaxTradeAmount(_) => emit!(LimitsChanged {
            vault: vault.key(),
            payout_threshold: vault.payout_threshold,
            max_trade_amount: vault.max_trade_amount,
        }),
        _ => emit_config(vault),
    }
}

pub fn handle_add_approver(ctx: Context<ManageApprovers>, new_approver: Pubkey) -> Result<()> {
    apply_direct(&mut ctx.accounts.vault, ConfigChange::AddApprover(new_approver))
}

pub fn handle_remove_approver(ctx: Context<ManageApprovers>, approver: Pubkey) -> Result<()> {
    apply_direct(&mut ctx.accounts.vault, ConfigChange::RemoveApprover(approver))
}

pub fn handle_set_approval_threshold(ctx: Context<ManageApprovers>, threshold: u8) -> Result<()> {
    apply_direct(&mut ctx.accounts.vault, ConfigChange::SetApprovalThreshold(threshold))
}

pub fn handle_set_payout_threshold(ctx: Context<ManageApprovers>, threshold: u64) -> Result<()> {
    apply_direct(&mut ctx.accounts.vault, ConfigChange::SetPayoutThreshold(threshold))
}

pub fn handle_set_max_trade_amount(ctx: Context<ManageApprovers>, max_trade_amount: u64) -> Result<()> {
    apply_direct(&mut ctx.accounts.vault, ConfigChange::SetMaxTradeAmount(max_trade_amount))
}

// ─── report_accounting (anyone; read-only check, emits an event) ────────────

#[derive(Accounts)]
pub struct ReportAccounting<'info> {
    #[account(
        seeds = [VAULT_SEED, vault.authority.as_ref()],
        bump = vault.bump,
        has_one = usdc_token_account
    )]
    pub vault: Account<'info, Vault>,
    pub usdc_token_account: Account<'info, TokenAccount>,
}

/// Emits the vault's reconciliation figures. Fails if the internal ledger
/// claims more USDC than the token account holds or if reservations exceed
/// the real balance: either would be an accounting bug.
pub fn handle_report_accounting(ctx: Context<ReportAccounting>) -> Result<()> {
    let vault = &ctx.accounts.vault;
    let balance = ctx.accounts.usdc_token_account.amount;
    let ledger = vault.ledger_balance()?;
    let reconciled = ledger <= balance && vault.reserved <= balance;
    emit!(AccountingReport {
        vault: vault.key(),
        token_balance: balance,
        ledger_balance: ledger,
        reserved: vault.reserved,
        available: vault.available(balance),
        reconciled,
    });
    require!(reconciled, FlowdrenError::InsufficientBalance);
    Ok(())
}
