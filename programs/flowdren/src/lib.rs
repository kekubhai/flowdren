//! Flowdren: programmable treasury governance for PREDICT prediction markets.
//!
//! Members propose YES/NO trades on PREDICT (pm-AMM) markets; approvers vote
//! on-chain; once the threshold is met the program itself executes the trade
//! by CPI, signing as the treasury PDA, so USDC and outcome tokens never
//! leave treasury custody. Once governance is active, loosening the
//! configuration itself needs an approved config proposal.

use anchor_lang::prelude::*;

pub mod constants;
pub mod errors;
pub mod events;
pub mod instructions;
pub mod integrations;
pub mod state;

use instructions::*;
use state::ConfigChange;

declare_id!("Ftx1BTP2NUhUUH3FseXxZiGgAFwg7DBkkgBKJL9oYoiJ");

#[program]
pub mod flowdren {
    use super::*;

    // ── Treasury ────────────────────────────────────────────────────────────
    pub fn initialize_vault(ctx: Context<InitializeVault>) -> Result<()> {
        instructions::vault_admin::handle_initialize_vault(ctx)
    }
    pub fn deposit(ctx: Context<Deposit>, amount: u64) -> Result<()> {
        instructions::vault_admin::handle_deposit(ctx, amount)
    }
    pub fn add_approver(ctx: Context<ManageApprovers>, new_approver: Pubkey) -> Result<()> {
        instructions::vault_admin::handle_add_approver(ctx, new_approver)
    }
    pub fn remove_approver(ctx: Context<ManageApprovers>, approver: Pubkey) -> Result<()> {
        instructions::vault_admin::handle_remove_approver(ctx, approver)
    }
    pub fn set_approval_threshold(ctx: Context<ManageApprovers>, threshold: u8) -> Result<()> {
        instructions::vault_admin::handle_set_approval_threshold(ctx, threshold)
    }
    pub fn set_payout_threshold(ctx: Context<ManageApprovers>, threshold: u64) -> Result<()> {
        instructions::vault_admin::handle_set_payout_threshold(ctx, threshold)
    }
    pub fn set_max_trade_amount(ctx: Context<ManageApprovers>, max_trade_amount: u64) -> Result<()> {
        instructions::vault_admin::handle_set_max_trade_amount(ctx, max_trade_amount)
    }
    pub fn report_accounting(ctx: Context<ReportAccounting>) -> Result<()> {
        instructions::vault_admin::handle_report_accounting(ctx)
    }

    // ── Governed configuration changes ──────────────────────────────────────
    pub fn create_config_proposal(ctx: Context<CreateConfigProposal>, change: ConfigChange, ttl_seconds: i64) -> Result<()> {
        instructions::config_governance::handle_create_config_proposal(ctx, change, ttl_seconds)
    }
    pub fn vote_config_proposal(ctx: Context<VoteConfig>, approve: bool) -> Result<()> {
        instructions::config_governance::handle_vote_config_proposal(ctx, approve)
    }
    pub fn execute_config_proposal(ctx: Context<ExecuteConfig>) -> Result<()> {
        instructions::config_governance::handle_execute_config_proposal(ctx)
    }
    pub fn close_config_proposal(ctx: Context<CloseConfig>) -> Result<()> {
        instructions::config_governance::handle_close_config_proposal(ctx)
    }

    // ── Prediction-market governance ────────────────────────────────────────
    pub fn create_trade_proposal(ctx: Context<CreateTradeProposal>, args: TradeProposalArgs) -> Result<()> {
        instructions::trade_governance::handle_create_trade_proposal(ctx, args)
    }
    pub fn approve_trade(ctx: Context<VoteTrade>) -> Result<()> {
        instructions::trade_governance::handle_approve_trade(ctx)
    }
    pub fn reject_trade(ctx: Context<VoteTrade>) -> Result<()> {
        instructions::trade_governance::handle_reject_trade(ctx)
    }
    pub fn cancel_trade(ctx: Context<CloseTrade>) -> Result<()> {
        instructions::trade_governance::handle_cancel_trade(ctx)
    }
    pub fn expire_trade(ctx: Context<CloseTrade>) -> Result<()> {
        instructions::trade_governance::handle_expire_trade(ctx)
    }
    pub fn execute_trade(ctx: Context<ExecuteTrade>) -> Result<()> {
        instructions::trade_execution::handle_execute_trade(ctx)
    }
    pub fn settle_position(ctx: Context<SettlePosition>) -> Result<()> {
        instructions::positions::handle_settle_position(ctx)
    }

    // ── Payroll (legacy features, accounting fixed) ─────────────────────────
    pub fn create_stream(ctx: Context<CreateStream>, rate_per_second: u64, start_timestamp: i64, end_timestamp: i64) -> Result<()> {
        instructions::streams::handle_create_stream(ctx, rate_per_second, start_timestamp, end_timestamp)
    }
    pub fn withdraw_from_stream(ctx: Context<WithdrawFromStream>) -> Result<()> {
        instructions::streams::handle_withdraw_from_stream(ctx)
    }
    pub fn pause_stream(ctx: Context<PauseStream>, paused: bool) -> Result<()> {
        instructions::streams::handle_pause_stream(ctx, paused)
    }
    pub fn cancel_stream(ctx: Context<CancelStream>) -> Result<()> {
        instructions::streams::handle_cancel_stream(ctx)
    }
    pub fn create_one_time_payout(ctx: Context<CreateOneTimePayout>, payout_id: u64, amount: u64, execute_after: i64) -> Result<()> {
        instructions::payouts::handle_create_one_time_payout(ctx, payout_id, amount, execute_after)
    }
    pub fn approve_payout(ctx: Context<ApprovePayout>) -> Result<()> {
        instructions::payouts::handle_approve_payout(ctx)
    }
    pub fn execute_pending_payout(ctx: Context<ApprovePayout>) -> Result<()> {
        instructions::payouts::handle_execute_pending_payout(ctx)
    }
    pub fn cancel_pending_payout(ctx: Context<CancelPendingPayout>) -> Result<()> {
        instructions::payouts::handle_cancel_pending_payout(ctx)
    }
}
