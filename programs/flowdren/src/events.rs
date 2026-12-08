use anchor_lang::prelude::*;

use crate::state::{ConfigChange, OutcomeSide, ProposalStatus, TradeAction};

#[event]
pub struct VaultInitialized { pub vault: Pubkey, pub authority: Pubkey, pub usdc_mint: Pubkey }

#[event]
pub struct Deposited { pub vault: Pubkey, pub depositor: Pubkey, pub amount: u64, pub vault_balance: u64 }

#[event]
pub struct GovernanceConfigChanged {
    pub vault: Pubkey,
    pub approver_count: u8,
    pub approval_threshold: u8,
    pub config_version: u32,
}

#[event]
pub struct LimitsChanged { pub vault: Pubkey, pub payout_threshold: u64, pub max_trade_amount: u64 }

#[event]
pub struct FundsPaidOut { pub vault: Pubkey, pub recipient: Pubkey, pub amount: u64, pub kind: u8 }

#[event]
pub struct TradeProposed {
    pub vault: Pubkey,
    pub proposal: Pubkey,
    pub proposal_id: u64,
    pub proposer: Pubkey,
    pub market: Pubkey,
    pub action: TradeAction,
    pub side: OutcomeSide,
    pub amount: u64,
    pub min_output: u64,
    pub expires_at: i64,
}

#[event]
pub struct TradeVoted {
    pub proposal: Pubkey,
    pub approver: Pubkey,
    pub approve: bool,
    pub approvals: u8,
    pub rejections: u8,
    pub status: ProposalStatus,
}

#[event]
pub struct TradeClosed { pub proposal: Pubkey, pub status: ProposalStatus, pub released: u64 }

#[event]
pub struct TradeExecuted {
    pub vault: Pubkey,
    pub proposal: Pubkey,
    pub market: Pubkey,
    pub action: TradeAction,
    pub side: OutcomeSide,
    pub input_spent: u64,
    pub output_received: u64,
    pub executor: Pubkey,
}

#[event]
pub struct PositionSettledEvent {
    pub vault: Pubkey,
    pub market: Pubkey,
    pub usdc_received: u64,
    pub usdc_invested: u64,
    pub usdc_returned: u64,
    pub realized_pnl: i64,
}

#[event]
pub struct AccountingReport {
    pub vault: Pubkey,
    pub token_balance: u64,
    pub ledger_balance: u64,
    pub reserved: u64,
    pub available: u64,
    pub reconciled: bool,
}

#[event]
pub struct ConfigProposalUpdated {
    pub vault: Pubkey,
    pub proposal: Pubkey,
    pub proposal_id: u64,
    pub change: ConfigChange,
    pub status: ProposalStatus,
    pub approvals: u8,
    pub rejections: u8,
}
