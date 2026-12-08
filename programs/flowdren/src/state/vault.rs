use anchor_lang::prelude::*;

use crate::constants::MAX_APPROVERS;
use crate::errors::FlowdrenError;
use crate::state::ConfigChange;

/// Treasury vault. PDA seeds: ["vault", authority].
///
/// Accounting model (all amounts in USDC base units):
///
///   ledger_balance = total_deposited + total_divested + total_redeemed
///                  - total_withdrawn - total_invested
///
/// Every USDC movement in or out of `usdc_token_account` goes through this
/// program and updates exactly one of those counters, so
/// `ledger_balance == usdc_token_account.amount` unless someone transfers
/// USDC in directly (then `amount > ledger_balance`).
///
/// `reserved` is capital committed but not yet spent (pending payouts,
/// remaining stream budgets, open buy proposals). Availability is always
/// computed from the *actual* token balance:
///
///   available = usdc_token_account.amount - reserved
///
/// and every reservation requires `available >= amount`, so two commitments
/// can never claim the same USDC.
#[account]
#[derive(InitSpace)]
pub struct Vault {
    pub authority: Pubkey,
    pub usdc_mint: Pubkey,
    pub usdc_token_account: Pubkey,
    pub total_deposited: u64,
    /// Paid out to recipients (streams + payouts).
    pub total_withdrawn: u64,
    /// USDC spent buying outcome tokens.
    pub total_invested: u64,
    /// USDC received from selling outcome tokens before resolution.
    pub total_divested: u64,
    /// USDC received from settling resolved positions.
    pub total_redeemed: u64,
    /// Committed-but-unspent capital.
    pub reserved: u64,
    pub bump: u8,
    pub token_account_bump: u8,
    pub approvers: [Pubkey; MAX_APPROVERS],
    pub approver_count: u8,
    pub approval_threshold: u8,
    /// The authority's remaining unilateral budget: USDC it may still move
    /// without approvals (payouts and stream budgets), consumed as it is
    /// used. Only meaningful when `approval_threshold > 0`; raising it then
    /// requires an approved config proposal.
    pub payout_threshold: u64,
    /// Per-trade USDC cap for buy proposals.
    pub max_trade_amount: u64,
    /// Incremented whenever approvers or the threshold change. Votes cast
    /// under an older configuration are not counted.
    pub config_version: u32,
    /// Next trade proposal id.
    pub proposal_count: u64,
}

impl Vault {
    pub fn is_approver(&self, key: &Pubkey) -> Option<usize> {
        self.approvers[..self.approver_count as usize]
            .iter()
            .position(|k| k == key)
    }

    pub fn is_member(&self, key: &Pubkey) -> bool {
        *key == self.authority || self.is_approver(key).is_some()
    }

    pub fn ledger_balance(&self) -> Result<u64> {
        let inflow = self
            .total_deposited
            .checked_add(self.total_divested)
            .and_then(|v| v.checked_add(self.total_redeemed))
            .ok_or(FlowdrenError::MathOverflow)?;
        let outflow = self
            .total_withdrawn
            .checked_add(self.total_invested)
            .ok_or(FlowdrenError::MathOverflow)?;
        inflow.checked_sub(outflow).ok_or_else(|| FlowdrenError::MathOverflow.into())
    }

    /// Unreserved USDC, computed from the real token balance.
    pub fn available(&self, token_balance: u64) -> u64 {
        token_balance.saturating_sub(self.reserved)
    }

    /// Reserve `amount` against the real token balance.
    pub fn reserve(&mut self, amount: u64, token_balance: u64) -> Result<()> {
        require!(amount > 0, FlowdrenError::InvalidAmount);
        require!(
            self.available(token_balance) >= amount,
            FlowdrenError::InsufficientBalance
        );
        self.reserved = self
            .reserved
            .checked_add(amount)
            .ok_or(FlowdrenError::MathOverflow)?;
        Ok(())
    }

    pub fn release(&mut self, amount: u64) -> Result<()> {
        self.reserved = self
            .reserved
            .checked_sub(amount)
            .ok_or(FlowdrenError::MathOverflow)?;
        Ok(())
    }

    pub fn record_withdrawal(&mut self, amount: u64) -> Result<()> {
        self.total_withdrawn = self
            .total_withdrawn
            .checked_add(amount)
            .ok_or(FlowdrenError::MathOverflow)?;
        Ok(())
    }

    /// True when the authority must collect approvals to move `amount`.
    pub fn needs_approval(&self, amount: u64) -> bool {
        self.approval_threshold > 0 && amount > self.payout_threshold
    }

    pub fn bump_config(&mut self) {
        self.config_version = self.config_version.wrapping_add(1);
    }

    /// Governance is active once a threshold of at least one approval is set.
    /// Before that the vault is in single-admin (bootstrap) mode.
    pub fn is_governed(&self) -> bool {
        self.approval_threshold > 0
    }

    /// Spends the authority's unilateral budget. `payout_threshold` is a
    /// budget, not a per-payout cap: otherwise any nonzero limit could be
    /// drained by repeating payouts just under it. Only consumed while
    /// governance is active; callers check `needs_approval` first.
    pub fn consume_unilateral(&mut self, amount: u64) -> Result<()> {
        if self.is_governed() {
            self.payout_threshold = self
                .payout_threshold
                .checked_sub(amount)
                .ok_or(FlowdrenError::ExceedsUnilateralLimit)?;
        }
        Ok(())
    }

    /// True when the authority may apply `change` alone: always in bootstrap
    /// mode; once governed, only changes that tighten control.
    pub fn is_unilateral(&self, change: &ConfigChange) -> bool {
        if !self.is_governed() {
            return true;
        }
        match *change {
            ConfigChange::AddApprover(_) | ConfigChange::RemoveApprover(_) => false,
            ConfigChange::SetApprovalThreshold(t) => t > self.approval_threshold,
            ConfigChange::SetPayoutThreshold(v) => v <= self.payout_threshold,
            ConfigChange::SetMaxTradeAmount(v) => v <= self.max_trade_amount,
        }
    }

    /// Applies a configuration change after validating it. The single code
    /// path for both the authority's direct instructions and executed
    /// config proposals.
    pub fn apply(&mut self, change: &ConfigChange) -> Result<()> {
        match *change {
            ConfigChange::AddApprover(k) => {
                require!((self.approver_count as usize) < MAX_APPROVERS, FlowdrenError::MaxApproversReached);
                require!(self.is_approver(&k).is_none(), FlowdrenError::AlreadyAnApprover);
                require!(k != Pubkey::default(), FlowdrenError::NotAnApprover);
                let idx = self.approver_count as usize;
                self.approvers[idx] = k;
                self.approver_count += 1;
                self.bump_config();
            }
            ConfigChange::RemoveApprover(k) => {
                let idx = self.is_approver(&k).ok_or(FlowdrenError::NotAnApprover)?;
                let count = self.approver_count as usize;
                // The threshold must remain satisfiable: lower it first if needed.
                require!((self.approval_threshold as usize) < count, FlowdrenError::ThresholdTooHigh);
                for i in idx..count - 1 {
                    self.approvers[i] = self.approvers[i + 1];
                }
                self.approvers[count - 1] = Pubkey::default();
                self.approver_count -= 1;
                self.bump_config();
            }
            ConfigChange::SetApprovalThreshold(t) => {
                require!(t <= self.approver_count, FlowdrenError::ThresholdTooHigh);
                self.approval_threshold = t;
                self.bump_config();
            }
            ConfigChange::SetPayoutThreshold(v) => {
                self.payout_threshold = v;
            }
            ConfigChange::SetMaxTradeAmount(v) => {
                require!(v > 0, FlowdrenError::InvalidAmount);
                self.max_trade_amount = v;
            }
        }
        Ok(())
    }
}
