use anchor_lang::prelude::*;
use anchor_spl::token::{self, Token, TokenAccount, Transfer};

use crate::constants::*;
use crate::errors::FlowdrenError;
use crate::events::FundsPaidOut;
use crate::state::{Stream, Vault};

pub(crate) fn pay_from_vault<'info>(
    token_program: &Program<'info, Token>,
    vault: &Account<'info, Vault>,
    from: &Account<'info, TokenAccount>,
    to: AccountInfo<'info>,
    amount: u64,
) -> Result<()> {
    let bump = [vault.bump];
    let seeds: &[&[u8]] = &[VAULT_SEED, vault.authority.as_ref(), &bump];
    token::transfer(
        CpiContext::new_with_signer(
            token_program.to_account_info(),
            Transfer { from: from.to_account_info(), to, authority: vault.to_account_info() },
            &[seeds],
        ),
        amount,
    )
}

#[derive(Accounts)]
pub struct CreateStream<'info> {
    #[account(mut)]
    pub authority: Signer<'info>,
    pub recipient: SystemAccount<'info>,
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
        space = 8 + Stream::INIT_SPACE,
        seeds = [STREAM_SEED, vault.key().as_ref(), recipient.key().as_ref()],
        bump
    )]
    pub stream: Account<'info, Stream>,
    pub usdc_token_account: Account<'info, TokenAccount>,
    pub system_program: Program<'info, System>,
}

/// Creates a bounded stream and reserves its full budget. The authority acts
/// alone here, so the budget is capped by the unilateral spending limit
/// (`payout_threshold`) once governance is configured.
pub fn handle_create_stream(
    ctx: Context<CreateStream>,
    rate_per_second: u64,
    start_timestamp: i64,
    end_timestamp: i64,
) -> Result<()> {
    require!(rate_per_second > 0, FlowdrenError::InvalidAmount);
    let now = Clock::get()?.unix_timestamp;
    require!(start_timestamp >= now, FlowdrenError::InvalidTimestamp);
    require!(end_timestamp > start_timestamp, FlowdrenError::InvalidTimestamp);
    let total_amount = rate_per_second
        .checked_mul((end_timestamp - start_timestamp) as u64)
        .ok_or(FlowdrenError::MathOverflow)?;

    let balance = ctx.accounts.usdc_token_account.amount;
    let vault = &mut ctx.accounts.vault;
    require!(!vault.needs_approval(total_amount), FlowdrenError::ExceedsUnilateralLimit);
    vault.consume_unilateral(total_amount)?;
    vault.reserve(total_amount, balance)?;

    let stream = &mut ctx.accounts.stream;
    stream.vault = vault.key();
    stream.recipient = ctx.accounts.recipient.key();
    stream.rate_per_second = rate_per_second;
    stream.start_timestamp = start_timestamp;
    stream.end_timestamp = end_timestamp;
    stream.total_amount = total_amount;
    stream.total_withdrawn = 0;
    stream.paused = false;
    stream.bump = ctx.bumps.stream;
    Ok(())
}

#[derive(Accounts)]
pub struct WithdrawFromStream<'info> {
    pub recipient: Signer<'info>,
    #[account(
        mut,
        seeds = [STREAM_SEED, vault.key().as_ref(), recipient.key().as_ref()],
        bump = stream.bump,
        has_one = vault,
        has_one = recipient
    )]
    pub stream: Account<'info, Stream>,
    #[account(
        mut,
        seeds = [VAULT_SEED, vault.authority.as_ref()],
        bump = vault.bump,
        has_one = usdc_token_account
    )]
    pub vault: Account<'info, Vault>,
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

pub fn handle_withdraw_from_stream(ctx: Context<WithdrawFromStream>) -> Result<()> {
    let now = Clock::get()?.unix_timestamp;
    let stream = &ctx.accounts.stream;
    require!(!stream.paused, FlowdrenError::StreamPaused);
    require!(now >= stream.start_timestamp, FlowdrenError::StreamNotStarted);
    let withdrawable = stream
        .vested_at(now)?
        .checked_sub(stream.total_withdrawn)
        .ok_or(FlowdrenError::MathOverflow)?;
    require!(withdrawable > 0, FlowdrenError::NothingToWithdraw);

    pay_from_vault(
        &ctx.accounts.token_program,
        &ctx.accounts.vault,
        &ctx.accounts.usdc_token_account,
        ctx.accounts.recipient_usdc_token_account.to_account_info(),
        withdrawable,
    )?;

    ctx.accounts.stream.total_withdrawn += withdrawable;
    let vault = &mut ctx.accounts.vault;
    vault.release(withdrawable)?;
    vault.record_withdrawal(withdrawable)?;
    emit!(FundsPaidOut { vault: vault.key(), recipient: ctx.accounts.recipient.key(), amount: withdrawable, kind: 1 });
    Ok(())
}

#[derive(Accounts)]
pub struct PauseStream<'info> {
    pub authority: Signer<'info>,
    #[account(
        mut,
        seeds = [STREAM_SEED, vault.key().as_ref(), recipient.key().as_ref()],
        bump = stream.bump,
        has_one = vault,
        has_one = recipient
    )]
    pub stream: Account<'info, Stream>,
    #[account(
        seeds = [VAULT_SEED, authority.key().as_ref()],
        bump = vault.bump,
        has_one = authority
    )]
    pub vault: Account<'info, Vault>,
    pub recipient: SystemAccount<'info>,
}

/// Withdrawal freeze: accrual continues while paused.
pub fn handle_pause_stream(ctx: Context<PauseStream>, paused: bool) -> Result<()> {
    ctx.accounts.stream.paused = paused;
    Ok(())
}

#[derive(Accounts)]
pub struct CancelStream<'info> {
    #[account(mut)]
    pub authority: Signer<'info>,
    #[account(
        mut,
        close = authority,
        seeds = [STREAM_SEED, vault.key().as_ref(), recipient.key().as_ref()],
        bump = stream.bump,
        has_one = vault,
        has_one = recipient
    )]
    pub stream: Account<'info, Stream>,
    #[account(
        mut,
        seeds = [VAULT_SEED, authority.key().as_ref()],
        bump = vault.bump,
        has_one = authority,
        has_one = usdc_token_account
    )]
    pub vault: Account<'info, Vault>,
    pub recipient: SystemAccount<'info>,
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

/// Pays the recipient everything vested but not yet withdrawn (even if the
/// stream is paused), then releases the unvested remainder.
pub fn handle_cancel_stream(ctx: Context<CancelStream>) -> Result<()> {
    let now = Clock::get()?.unix_timestamp;
    let stream = &ctx.accounts.stream;
    let vested = stream.vested_at(now)?;
    let owed = vested.checked_sub(stream.total_withdrawn).ok_or(FlowdrenError::MathOverflow)?;
    let unvested = stream.total_amount.checked_sub(vested).ok_or(FlowdrenError::MathOverflow)?;

    if owed > 0 {
        pay_from_vault(
            &ctx.accounts.token_program,
            &ctx.accounts.vault,
            &ctx.accounts.usdc_token_account,
            ctx.accounts.recipient_usdc_token_account.to_account_info(),
            owed,
        )?;
    }
    let vault = &mut ctx.accounts.vault;
    vault.release(owed.checked_add(unvested).ok_or(FlowdrenError::MathOverflow)?)?;
    vault.record_withdrawal(owed)?;
    if owed > 0 {
        emit!(FundsPaidOut { vault: vault.key(), recipient: ctx.accounts.recipient.key(), amount: owed, kind: 1 });
    }
    Ok(())
}
