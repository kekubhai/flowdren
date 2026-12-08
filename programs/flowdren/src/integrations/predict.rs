//! PREDICT (pm-AMM) integration.
//!
//! PREDICT is built with Anchor 1.0 while Flowdren uses Anchor 0.31, so
//! instead of depending on its crate we read the `Market` account by byte
//! offset and build CPI instructions by hand. Every value below comes from
//! sparkfun-labs/pm-amm @ d5b407b (anchor/programs/pm_amm/src/state.rs,
//! instructions/swap.rs, instructions/claim_winnings.rs, idl/pm_amm.json),
//! checked against tests/fixtures/pm_amm.json and the devnet bytecode.

use anchor_lang::prelude::*;
use anchor_lang::solana_program::instruction::{AccountMeta, Instruction};
use anchor_lang::solana_program::program::invoke_signed;

use crate::constants::PREDICT_PROGRAM_ID;
use crate::errors::FlowdrenError;
use crate::state::OutcomeSide;

/// Anchor discriminators from the PREDICT IDL.
pub const MARKET_DISCRIMINATOR: [u8; 8] = [219, 190, 213, 55, 0, 227, 198, 154];
pub const SWAP_DISCRIMINATOR: [u8; 8] = [248, 198, 158, 145, 225, 117, 135, 200];
pub const CLAIM_WINNINGS_DISCRIMINATOR: [u8; 8] = [161, 215, 24, 59, 14, 236, 242, 221];

/// `Market::LEN` in PREDICT (`client.fetchAllMarkets(443)` in the SDK).
pub const MARKET_LEN: usize = 443;

// Byte offsets inside the Market account (including the 8-byte discriminator).
const OFF_AUTHORITY: usize = 8;
const OFF_COLLATERAL_MINT: usize = 48;
const OFF_YES_MINT: usize = 80;
const OFF_NO_MINT: usize = 112;
const OFF_VAULT: usize = 144;
const OFF_END_TS: usize = 184;
const OFF_RESOLVED: usize = 312;
const OFF_WINNING_SIDE: usize = 313;

/// `SwapDirection` variant indices (Borsh enum tag).
#[derive(Clone, Copy)]
#[repr(u8)]
pub enum SwapDirection {
    UsdcToYes = 0,
    UsdcToNo = 1,
    YesToUsdc = 2,
    NoToUsdc = 3,
}

impl SwapDirection {
    pub fn buy(side: OutcomeSide) -> Self {
        match side {
            OutcomeSide::Yes => Self::UsdcToYes,
            OutcomeSide::No => Self::UsdcToNo,
        }
    }
    pub fn sell(side: OutcomeSide) -> Self {
        match side {
            OutcomeSide::Yes => Self::YesToUsdc,
            OutcomeSide::No => Self::NoToUsdc,
        }
    }
}

/// The subset of PREDICT's `Market` Flowdren relies on.
pub struct MarketView {
    pub authority: Pubkey,
    pub collateral_mint: Pubkey,
    pub yes_mint: Pubkey,
    pub no_mint: Pubkey,
    pub vault: Pubkey,
    pub end_ts: i64,
    pub resolved: bool,
    /// 0 = unresolved, 1 = Yes, 2 = No.
    pub winning_side: u8,
}

fn read_pubkey(d: &[u8], off: usize) -> Pubkey {
    Pubkey::new_from_array(d[off..off + 32].try_into().unwrap())
}

impl MarketView {
    /// Validates owner, size and discriminator, then decodes.
    pub fn load(info: &AccountInfo) -> Result<Self> {
        require_keys_eq!(*info.owner, PREDICT_PROGRAM_ID, FlowdrenError::InvalidMarket);
        let d = info.try_borrow_data()?;
        require!(d.len() == MARKET_LEN, FlowdrenError::InvalidMarket);
        require!(d[..8] == MARKET_DISCRIMINATOR, FlowdrenError::InvalidMarket);
        Ok(Self {
            authority: read_pubkey(&d, OFF_AUTHORITY),
            collateral_mint: read_pubkey(&d, OFF_COLLATERAL_MINT),
            yes_mint: read_pubkey(&d, OFF_YES_MINT),
            no_mint: read_pubkey(&d, OFF_NO_MINT),
            vault: read_pubkey(&d, OFF_VAULT),
            end_ts: i64::from_le_bytes(d[OFF_END_TS..OFF_END_TS + 8].try_into().unwrap()),
            resolved: d[OFF_RESOLVED] != 0,
            winning_side: d[OFF_WINNING_SIDE],
        })
    }

    pub fn mint_for(&self, side: OutcomeSide) -> Pubkey {
        match side {
            OutcomeSide::Yes => self.yes_mint,
            OutcomeSide::No => self.no_mint,
        }
    }
}

/// Accounts shared by `swap` and `claim_winnings`.
pub struct PredictAccounts<'a, 'info> {
    pub predict_program: &'a AccountInfo<'info>,
    /// Treasury vault PDA: the `signer` / token owner on PREDICT's side.
    pub treasury: &'a AccountInfo<'info>,
    pub market: &'a AccountInfo<'info>,
    pub collateral_mint: &'a AccountInfo<'info>,
    pub yes_mint: &'a AccountInfo<'info>,
    pub no_mint: &'a AccountInfo<'info>,
    pub predict_vault: &'a AccountInfo<'info>,
    pub treasury_usdc: &'a AccountInfo<'info>,
    pub treasury_yes: &'a AccountInfo<'info>,
    pub treasury_no: &'a AccountInfo<'info>,
    pub token_program: &'a AccountInfo<'info>,
}

fn check_program(p: &AccountInfo) -> Result<()> {
    require_keys_eq!(*p.key, PREDICT_PROGRAM_ID, FlowdrenError::InvalidMarket);
    require!(p.executable, FlowdrenError::InvalidMarket);
    Ok(())
}

/// CPI `pm_amm::swap(direction, amount_in, min_output)` signed by the treasury PDA.
/// Account order matches the IDL:
/// signer, market, collateral_mint, yes_mint, no_mint, vault, user_collateral,
/// user_yes, user_no, dao_usdc, creator_usdc (optional; always provided), token_program.
pub fn swap<'info>(
    a: &PredictAccounts<'_, 'info>,
    dao_usdc: &AccountInfo<'info>,
    creator_usdc: &AccountInfo<'info>,
    direction: SwapDirection,
    amount_in: u64,
    min_output: u64,
    signer_seeds: &[&[&[u8]]],
) -> Result<()> {
    check_program(a.predict_program)?;
    let mut data = Vec::with_capacity(8 + 1 + 8 + 8);
    data.extend_from_slice(&SWAP_DISCRIMINATOR);
    data.push(direction as u8);
    data.extend_from_slice(&amount_in.to_le_bytes());
    data.extend_from_slice(&min_output.to_le_bytes());

    let ix = Instruction {
        program_id: PREDICT_PROGRAM_ID,
        accounts: vec![
            AccountMeta::new(*a.treasury.key, true),
            AccountMeta::new(*a.market.key, false),
            AccountMeta::new_readonly(*a.collateral_mint.key, false),
            AccountMeta::new(*a.yes_mint.key, false),
            AccountMeta::new(*a.no_mint.key, false),
            AccountMeta::new(*a.predict_vault.key, false),
            AccountMeta::new(*a.treasury_usdc.key, false),
            AccountMeta::new(*a.treasury_yes.key, false),
            AccountMeta::new(*a.treasury_no.key, false),
            AccountMeta::new(*dao_usdc.key, false),
            AccountMeta::new(*creator_usdc.key, false),
            AccountMeta::new_readonly(*a.token_program.key, false),
        ],
        data,
    };
    invoke_signed(
        &ix,
        &[
            a.treasury.clone(),
            a.market.clone(),
            a.collateral_mint.clone(),
            a.yes_mint.clone(),
            a.no_mint.clone(),
            a.predict_vault.clone(),
            a.treasury_usdc.clone(),
            a.treasury_yes.clone(),
            a.treasury_no.clone(),
            dao_usdc.clone(),
            creator_usdc.clone(),
            a.token_program.clone(),
            a.predict_program.clone(),
        ],
        signer_seeds,
    )?;
    Ok(())
}

/// CPI `pm_amm::claim_winnings(amount)` signed by the treasury PDA.
/// PREDICT burns ALL of the treasury's YES and NO tokens for this market,
/// pays 1 USDC per winning token into `treasury_usdc`, and closes the
/// emptied YES/NO token accounts (rent goes to the treasury PDA).
/// Account order: signer, market, collateral_mint, yes_mint, no_mint, vault,
/// user_yes, user_no, user_collateral, token_program.
pub fn claim_winnings<'info>(
    a: &PredictAccounts<'_, 'info>,
    signer_seeds: &[&[&[u8]]],
) -> Result<()> {
    check_program(a.predict_program)?;
    let mut data = Vec::with_capacity(16);
    data.extend_from_slice(&CLAIM_WINNINGS_DISCRIMINATOR);
    data.extend_from_slice(&0u64.to_le_bytes()); // `_amount` is unused by PREDICT

    let ix = Instruction {
        program_id: PREDICT_PROGRAM_ID,
        accounts: vec![
            AccountMeta::new(*a.treasury.key, true),
            AccountMeta::new_readonly(*a.market.key, false),
            AccountMeta::new_readonly(*a.collateral_mint.key, false),
            AccountMeta::new(*a.yes_mint.key, false),
            AccountMeta::new(*a.no_mint.key, false),
            AccountMeta::new(*a.predict_vault.key, false),
            AccountMeta::new(*a.treasury_yes.key, false),
            AccountMeta::new(*a.treasury_no.key, false),
            AccountMeta::new(*a.treasury_usdc.key, false),
            AccountMeta::new_readonly(*a.token_program.key, false),
        ],
        data,
    };
    invoke_signed(
        &ix,
        &[
            a.treasury.clone(),
            a.market.clone(),
            a.collateral_mint.clone(),
            a.yes_mint.clone(),
            a.no_mint.clone(),
            a.predict_vault.clone(),
            a.treasury_yes.clone(),
            a.treasury_no.clone(),
            a.treasury_usdc.clone(),
            a.token_program.clone(),
            a.predict_program.clone(),
        ],
        signer_seeds,
    )?;
    Ok(())
}
