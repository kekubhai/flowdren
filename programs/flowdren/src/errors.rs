use anchor_lang::prelude::*;

#[error_code]
pub enum FlowdrenError {
    #[msg("Amount must be greater than zero")]
    InvalidAmount,
    #[msg("Math overflow")]
    MathOverflow,
    #[msg("Token account owner is invalid")]
    InvalidTokenOwner,
    #[msg("Token mint is invalid")]
    InvalidMint,
    #[msg("Invalid timestamp")]
    InvalidTimestamp,
    #[msg("Insufficient available (unreserved) treasury balance")]
    InsufficientBalance,
    #[msg("Stream is paused")]
    StreamPaused,
    #[msg("Stream has not started")]
    StreamNotStarted,
    #[msg("Nothing to withdraw")]
    NothingToWithdraw,
    #[msg("This payout has already been executed")]
    PayoutAlreadyExecuted,
    #[msg("Insufficient approvals")]
    InsufficientApprovals,
    #[msg("Signer is not a registered approver for this vault")]
    NotAnApprover,
    #[msg("Approver has already approved this payout")]
    AlreadyApproved,
    #[msg("Payout execute_after time has not been reached")]
    PayoutNotReady,
    #[msg("Vault already has the maximum number of approvers")]
    MaxApproversReached,
    #[msg("Approval threshold cannot exceed the number of approvers")]
    ThresholdTooHigh,
    #[msg("Pubkey is already registered as an approver")]
    AlreadyAnApprover,
    #[msg("Amount exceeds the authority's unilateral spending limit; use an approval-gated payout")]
    ExceedsUnilateralLimit,
    #[msg("Approver/threshold configuration changed since this item was created")]
    StaleConfiguration,
    #[msg("Signer is not a treasury member (authority or approver)")]
    NotAMember,
    #[msg("Trading requires an approval threshold of at least 1")]
    ThresholdNotConfigured,
    #[msg("Trade amount exceeds the vault's per-trade limit")]
    ExceedsTradeLimit,
    #[msg("Proposal is not in a state that allows this action")]
    InvalidProposalState,
    #[msg("Proposal has expired")]
    ProposalExpired,
    #[msg("Proposal has not expired yet")]
    ProposalNotExpired,
    #[msg("Proposal time-to-live is out of bounds")]
    InvalidTtl,
    #[msg("Rationale is too long")]
    RationaleTooLong,
    #[msg("Account is not a PREDICT market")]
    InvalidMarket,
    #[msg("Market collateral does not match the treasury mint")]
    MarketCollateralMismatch,
    #[msg("Market is resolved")]
    MarketResolved,
    #[msg("Market is not resolved")]
    MarketNotResolved,
    #[msg("Market has expired")]
    MarketExpired,
    #[msg("Account does not match the market")]
    MarketAccountMismatch,
    #[msg("Received less than the minimum output")]
    SlippageExceeded,
    #[msg("Treasury spent an unexpected USDC amount during the trade")]
    UnexpectedSpend,
    #[msg("Position is already settled")]
    PositionSettled,
    #[msg("Only the proposer or the vault authority may do this")]
    Unauthorized,
    #[msg("Streams must have an end timestamp")]
    StreamMustBeBounded,
    #[msg("Governance is active: this change loosens it and needs an approved config proposal")]
    GovernanceRequired,
    #[msg("Config change is invalid for the current configuration")]
    InvalidConfigChange,
}
