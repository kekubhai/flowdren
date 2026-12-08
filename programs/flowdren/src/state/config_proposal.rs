use anchor_lang::prelude::*;

use crate::state::ProposalStatus;

/// A change to the vault's governance configuration.
#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, PartialEq, Eq, Debug, InitSpace)]
pub enum ConfigChange {
    AddApprover(Pubkey),
    RemoveApprover(Pubkey),
    SetApprovalThreshold(u8),
    /// Replaces the authority's remaining unilateral budget.
    SetPayoutThreshold(u64),
    SetMaxTradeAmount(u64),
}

/// Governed configuration change. PDA seeds: ["config", vault, proposal_id].
///
/// Once governance is active (`approval_threshold >= 1`) the authority alone
/// may only tighten the configuration. Anything that loosens it (adding or
/// removing approvers, lowering the threshold, raising a limit) must pass
/// through one of these, approved by the current threshold. `proposal_id`
/// shares `vault.proposal_count` with trade proposals.
#[account]
#[derive(InitSpace)]
pub struct ConfigProposal {
    pub vault: Pubkey,
    pub proposal_id: u64,
    pub proposer: Pubkey,
    pub change: ConfigChange,
    pub approvals: u8,
    pub rejections: u8,
    /// Threshold snapshot at creation.
    pub required_approvals: u8,
    pub config_version: u32,
    pub status: ProposalStatus,
    pub created_at: i64,
    pub expires_at: i64,
    pub executed_at: i64,
    pub bump: u8,
}

impl ConfigProposal {
    pub fn is_open(&self) -> bool {
        matches!(self.status, ProposalStatus::Pending | ProposalStatus::Approved)
    }
}
