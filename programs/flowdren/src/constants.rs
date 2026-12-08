use anchor_lang::prelude::*;

/// Maximum approvers per vault. Kept at 5 so payout approval bitmasks fit a u8.
pub const MAX_APPROVERS: usize = 5;

/// Proposal time-to-live bounds (seconds).
pub const MIN_PROPOSAL_TTL: i64 = 60;
pub const MAX_PROPOSAL_TTL: i64 = 30 * 24 * 60 * 60;

/// Maximum rationale length stored on-chain (bytes, UTF-8).
pub const MAX_RATIONALE_LEN: usize = 200;

pub const VAULT_SEED: &[u8] = b"vault";
pub const VAULT_USDC_SEED: &[u8] = b"vault-usdc";
pub const STREAM_SEED: &[u8] = b"stream";
pub const PENDING_PAYOUT_SEED: &[u8] = b"pending-payout";
pub const TRADE_SEED: &[u8] = b"trade";
pub const CONFIG_SEED: &[u8] = b"config";
pub const TRADE_VOTE_SEED: &[u8] = b"trade-vote";
pub const POSITION_SEED: &[u8] = b"position";

/// PREDICT (pm-AMM) program. Same ID on devnet and mainnet
/// (source: github.com/sparkfun-labs/pm-amm HACKATHON.md / DEVNET.md).
/// Every CPI target is checked against this address so a caller cannot
/// substitute a malicious program and borrow the treasury PDA's signature.
pub const PREDICT_PROGRAM_ID: Pubkey = pubkey!("GV1FMGHRYBjQLaghE5fnGuYCuCcpdt3GD5xEX3TwN16y");
