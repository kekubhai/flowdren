/**
 * Flowdren client: PDAs, on-chain reads and instruction builders.
 * Every number the UI shows comes from these reads; nothing is simulated.
 */
import { AnchorProvider, BN, EventParser, Program } from "@coral-xyz/anchor";
import {
  ComputeBudgetProgram,
  Connection,
  Keypair,
  PublicKey,
  SystemProgram,
  SYSVAR_RENT_PUBKEY,
  TransactionInstruction,
} from "@solana/web3.js";
import {
  ASSOCIATED_TOKEN_PROGRAM_ID,
  TOKEN_PROGRAM_ID,
  createAssociatedTokenAccountIdempotentInstruction,
  getAssociatedTokenAddressSync,
} from "@solana/spl-token";

import idl from "./idl/flowdren.json";
import type { Flowdren } from "./idl/flowdren-types";
import { FLOWDREN_PROGRAM_ID, PREDICT_PROGRAM_ID, PROTOCOL_DAO } from "./config";
import type { PredictMarket } from "./predict";

const programIdl = { ...(idl as any), address: FLOWDREN_PROGRAM_ID.toBase58() };

export function getProgram(connection: Connection) {
  // Read-only provider: instructions are signed by the wallet adapter, not here.
  const wallet = { publicKey: Keypair.generate().publicKey, signTransaction: async (t: any) => t, signAllTransactions: async (t: any) => t };
  return new Program<Flowdren>(programIdl, new AnchorProvider(connection, wallet as any, { commitment: "confirmed" }));
}

const u64le = (n: number | BN) => new BN(n).toArrayLike(Buffer, "le", 8);
const pda = (seeds: Buffer[]) => PublicKey.findProgramAddressSync(seeds, FLOWDREN_PROGRAM_ID)[0];

export const vaultPda = (authority: PublicKey) => pda([Buffer.from("vault"), authority.toBuffer()]);
export const vaultUsdcPda = (vault: PublicKey) => pda([Buffer.from("vault-usdc"), vault.toBuffer()]);
export const tradePda = (vault: PublicKey, id: number | BN) => pda([Buffer.from("trade"), vault.toBuffer(), u64le(id)]);
export const votePda = (proposal: PublicKey, approver: PublicKey) => pda([Buffer.from("trade-vote"), proposal.toBuffer(), approver.toBuffer()]);
export const positionPda = (vault: PublicKey, market: PublicKey) => pda([Buffer.from("position"), vault.toBuffer(), market.toBuffer()]);
export const configPda = (vault: PublicKey, id: number | BN) => pda([Buffer.from("config"), vault.toBuffer(), u64le(id)]);
export const ata = (mint: PublicKey, owner: PublicKey) => getAssociatedTokenAddressSync(mint, owner, true);

// ── Types (decoded account shapes) ──────────────────────────────────────────
export type Program_ = ReturnType<typeof getProgram>;
export type VaultAccount = Awaited<ReturnType<Program_["account"]["vault"]["fetch"]>>;
export type Proposal = { publicKey: PublicKey; account: Awaited<ReturnType<Program_["account"]["tradeProposal"]["fetch"]>> };
export type Vote = { publicKey: PublicKey; account: Awaited<ReturnType<Program_["account"]["tradeApproval"]["fetch"]>> };
export type Position = { publicKey: PublicKey; account: Awaited<ReturnType<Program_["account"]["marketPosition"]["fetch"]>> };
export type ConfigProposal = { publicKey: PublicKey; account: Awaited<ReturnType<Program_["account"]["configProposal"]["fetch"]>> };

export interface TreasurySnapshot {
  vault: PublicKey;
  state: VaultAccount;
  /** Real SPL balance of the vault's USDC account (source of truth). */
  usdcBalance: bigint;
  /** Ledger implied by the counters; should equal usdcBalance. */
  ledgerBalance: bigint;
  reserved: bigint;
  available: bigint;
  proposals: Proposal[];
  configProposals: ConfigProposal[];
  positions: Position[];
  /** Outcome-token balances of treasury-owned accounts, keyed by token account. */
  tokenBalances: Record<string, bigint>;
  fetchedAt: number;
}

const big = (b: BN) => BigInt(b.toString());

export async function loadTreasury(connection: Connection, vault: PublicKey): Promise<TreasurySnapshot | null> {
  const program = getProgram(connection);
  const state = await program.account.vault.fetchNullable(vault);
  if (!state) return null;
  const vaultFilter = [{ memcmp: { offset: 8, bytes: vault.toBase58() } }];
  const [bal, proposals, configProposals, positions] = await Promise.all([
    connection.getTokenAccountBalance(state.usdcTokenAccount),
    program.account.tradeProposal.all(vaultFilter),
    program.account.configProposal.all(vaultFilter),
    program.account.marketPosition.all(vaultFilter),
  ]);
  const tokenAccounts = positions.flatMap((p) => [p.account.treasuryYes, p.account.treasuryNo]);
  const infos = tokenAccounts.length ? await connection.getMultipleParsedAccounts(tokenAccounts) : { value: [] };
  const tokenBalances: Record<string, bigint> = {};
  infos.value.forEach((info, i) => {
    const amt = (info?.data as any)?.parsed?.info?.tokenAmount?.amount;
    tokenBalances[tokenAccounts[i].toBase58()] = amt ? BigInt(amt) : 0n; // closed after redemption → 0
  });
  const usdcBalance = BigInt(bal.value.amount);
  const ledgerBalance =
    big(state.totalDeposited) + big(state.totalDivested) + big(state.totalRedeemed) - big(state.totalWithdrawn) - big(state.totalInvested);
  const reserved = big(state.reserved);
  proposals.sort((a, b) => b.account.proposalId.cmp(a.account.proposalId));
  configProposals.sort((a, b) => b.account.proposalId.cmp(a.account.proposalId));
  return {
    vault,
    state,
    usdcBalance,
    ledgerBalance,
    reserved,
    available: usdcBalance > reserved ? usdcBalance - reserved : 0n,
    proposals,
    configProposals,
    positions,
    tokenBalances,
    fetchedAt: Date.now(),
  };
}

export async function loadVotes(connection: Connection, proposal: PublicKey): Promise<Vote[]> {
  return getProgram(connection).account.tradeApproval.all([{ memcmp: { offset: 8, bytes: proposal.toBase58() } }]);
}

/** Vaults where `wallet` is the authority or an approver. */
export async function findMemberVaults(connection: Connection, wallet: PublicKey): Promise<PublicKey[]> {
  const program = getProgram(connection);
  const all = await program.account.vault.all();
  return all
    .filter((v) => v.account.authority.equals(wallet) || v.account.approvers.slice(0, v.account.approverCount).some((a) => a.equals(wallet)))
    .map((v) => v.publicKey);
}

export function isMember(state: VaultAccount, key: PublicKey) {
  return state.authority.equals(key) || isApprover(state, key);
}
export function isApprover(state: VaultAccount, key: PublicKey) {
  return state.approvers.slice(0, state.approverCount).some((a) => a.equals(key));
}

// ── Activity: decode Anchor events from the vault's transactions ────────────
export interface ActivityItem {
  signature: string;
  slot: number;
  blockTime: number | null;
  err: boolean;
  events: { name: string; data: any }[];
}

export async function loadActivity(connection: Connection, vault: PublicKey, limit = 40): Promise<ActivityItem[]> {
  const sigs = await connection.getSignaturesForAddress(vault, { limit });
  if (!sigs.length) return [];
  const txs = await connection.getTransactions(sigs.map((s) => s.signature), { maxSupportedTransactionVersion: 0, commitment: "confirmed" });
  const parser = new EventParser(FLOWDREN_PROGRAM_ID, getProgram(connection).coder);
  return sigs.map((s, i) => {
    const logs = txs[i]?.meta?.logMessages ?? [];
    const events: { name: string; data: any }[] = [];
    try {
      for (const e of parser.parseLogs(logs)) events.push({ name: e.name, data: e.data });
    } catch {
      /* logs truncated or foreign events */
    }
    return { signature: s.signature, slot: s.slot, blockTime: s.blockTime ?? null, err: !!s.err, events };
  });
}

// ── Instruction builders ────────────────────────────────────────────────────
export const computeBudget = (units: number) => ComputeBudgetProgram.setComputeUnitLimit({ units });

export async function ixInitializeVault(program: Program_, authority: PublicKey, usdcMint: PublicKey) {
  const vault = vaultPda(authority);
  return program.methods
    .initializeVault()
    .accountsStrict({
      authority,
      usdcMint,
      vault,
      usdcTokenAccount: vaultUsdcPda(vault),
      tokenProgram: TOKEN_PROGRAM_ID,
      systemProgram: SystemProgram.programId,
      rent: SYSVAR_RENT_PUBKEY,
    })
    .instruction();
}

export async function ixDeposit(program: Program_, depositor: PublicKey, vault: PublicKey, usdcMint: PublicKey, amount: BN) {
  return program.methods
    .deposit(amount)
    .accountsStrict({
      depositor,
      vault,
      depositorUsdcTokenAccount: ata(usdcMint, depositor),
      usdcTokenAccount: vaultUsdcPda(vault),
      tokenProgram: TOKEN_PROGRAM_ID,
    })
    .instruction();
}

type AdminMethod = "addApprover" | "removeApprover" | "setApprovalThreshold" | "setMaxTradeAmount" | "setPayoutThreshold";
export async function ixAdmin(program: Program_, authority: PublicKey, method: AdminMethod, arg: PublicKey | number | BN) {
  return (program.methods as any)[method](arg).accountsStrict({ authority, vault: vaultPda(authority) }).instruction() as Promise<TransactionInstruction>;
}

export async function ixCreateProposal(
  program: Program_,
  proposer: PublicKey,
  vault: PublicKey,
  nextId: BN,
  market: PublicKey,
  args: { action: "buy" | "sell"; side: "yes" | "no"; amount: BN; minOutput: BN; ttlSeconds: number; rationale: string }
) {
  return program.methods
    .createTradeProposal({
      action: args.action === "buy" ? { buy: {} } : { sell: {} },
      side: args.side === "yes" ? { yes: {} } : { no: {} },
      amount: args.amount,
      minOutput: args.minOutput,
      ttlSeconds: new BN(args.ttlSeconds),
      rationale: args.rationale,
    } as any)
    .accountsStrict({
      proposer,
      vault,
      usdcTokenAccount: vaultUsdcPda(vault),
      market,
      proposal: tradePda(vault, nextId),
      systemProgram: SystemProgram.programId,
    })
    .instruction();
}

export async function ixVote(program: Program_, approver: PublicKey, vault: PublicKey, proposal: PublicKey, approve: boolean) {
  const m = approve ? program.methods.approveTrade() : program.methods.rejectTrade();
  return m
    .accountsStrict({ approver, vault, proposal, vote: votePda(proposal, approver), systemProgram: SystemProgram.programId })
    .instruction();
}

export async function ixCloseProposal(program: Program_, caller: PublicKey, vault: PublicKey, proposal: PublicKey, kind: "cancel" | "expire") {
  const m = kind === "cancel" ? program.methods.cancelTrade() : program.methods.expireTrade();
  return m.accountsStrict({ caller, vault, proposal }).instruction();
}

/** Execute needs the creator's fee ATA to exist (PREDICT requires it); create idempotently. */
export async function ixsExecute(program: Program_, executor: PublicKey, vault: PublicKey, usdcMint: PublicKey, proposal: PublicKey, m: PredictMarket) {
  const creatorUsdc = ata(usdcMint, m.authority);
  return [
    computeBudget(400_000),
    createAssociatedTokenAccountIdempotentInstruction(executor, creatorUsdc, m.authority, usdcMint),
    await program.methods
      .executeTrade()
      .accountsStrict({
        executor,
        vault,
        usdcTokenAccount: vaultUsdcPda(vault),
        proposal,
        market: m.address,
        usdcMint,
        yesMint: m.yesMint,
        noMint: m.noMint,
        predictVault: m.vault,
        treasuryYes: ata(m.yesMint, vault),
        treasuryNo: ata(m.noMint, vault),
        daoUsdc: ata(usdcMint, PROTOCOL_DAO),
        creatorUsdc,
        position: positionPda(vault, m.address),
        predictProgram: PREDICT_PROGRAM_ID,
        tokenProgram: TOKEN_PROGRAM_ID,
        associatedTokenProgram: ASSOCIATED_TOKEN_PROGRAM_ID,
        systemProgram: SystemProgram.programId,
      })
      .instruction(),
  ];
}

export async function ixsSettle(program: Program_, caller: PublicKey, vault: PublicKey, usdcMint: PublicKey, m: PredictMarket) {
  return [
    computeBudget(200_000),
    await program.methods
      .settlePosition()
      .accountsStrict({
        caller,
        vault,
        usdcTokenAccount: vaultUsdcPda(vault),
        position: positionPda(vault, m.address),
        market: m.address,
        usdcMint,
        yesMint: m.yesMint,
        noMint: m.noMint,
        predictVault: m.vault,
        treasuryYes: ata(m.yesMint, vault),
        treasuryNo: ata(m.noMint, vault),
        predictProgram: PREDICT_PROGRAM_ID,
        tokenProgram: TOKEN_PROGRAM_ID,
      })
      .instruction(),
  ];
}

// ── Governed configuration changes ──────────────────────────────────────────

/** Mirrors the program's ConfigChange enum (Anchor encoding). */
export type ConfigChange =
  | { addApprover: { 0: PublicKey } }
  | { removeApprover: { 0: PublicKey } }
  | { setApprovalThreshold: { 0: number } }
  | { setPayoutThreshold: { 0: BN } }
  | { setMaxTradeAmount: { 0: BN } };

export const isGoverned = (s: VaultAccount) => s.approvalThreshold > 0;

/**
 * Same rule as `Vault::is_unilateral` on-chain: in bootstrap mode the authority
 * may change anything alone; once governed, only tightening changes. The
 * program enforces this; the UI only uses it to pick "Apply" vs "Propose".
 */
export function isUnilateral(s: VaultAccount, change: ConfigChange): boolean {
  if (!isGoverned(s)) return true;
  if ("addApprover" in change || "removeApprover" in change) return false;
  if ("setApprovalThreshold" in change) return change.setApprovalThreshold[0] > s.approvalThreshold;
  if ("setPayoutThreshold" in change) return change.setPayoutThreshold[0].lte(s.payoutThreshold);
  return change.setMaxTradeAmount[0].lte(s.maxTradeAmount);
}

/** The direct (authority-only) instruction for a change. */
export async function ixApplyDirect(program: Program_, authority: PublicKey, change: ConfigChange) {
  if ("addApprover" in change) return ixAdmin(program, authority, "addApprover", change.addApprover[0]);
  if ("removeApprover" in change) return ixAdmin(program, authority, "removeApprover", change.removeApprover[0]);
  if ("setApprovalThreshold" in change) return ixAdmin(program, authority, "setApprovalThreshold", change.setApprovalThreshold[0]);
  if ("setPayoutThreshold" in change) return ixAdmin(program, authority, "setPayoutThreshold", change.setPayoutThreshold[0]);
  return ixAdmin(program, authority, "setMaxTradeAmount", change.setMaxTradeAmount[0]);
}

export async function ixCreateConfigProposal(program: Program_, proposer: PublicKey, vault: PublicKey, nextId: BN, change: ConfigChange, ttlSeconds: number) {
  return program.methods
    .createConfigProposal(change as any, new BN(ttlSeconds))
    .accountsStrict({ proposer, vault, proposal: configPda(vault, nextId), systemProgram: SystemProgram.programId })
    .instruction();
}

export async function ixVoteConfig(program: Program_, approver: PublicKey, vault: PublicKey, proposal: PublicKey, approve: boolean) {
  return program.methods
    .voteConfigProposal(approve)
    .accountsStrict({ approver, vault, proposal, vote: votePda(proposal, approver), systemProgram: SystemProgram.programId })
    .instruction();
}

export async function ixExecuteConfig(program: Program_, executor: PublicKey, vault: PublicKey, proposal: PublicKey) {
  return program.methods.executeConfigProposal().accountsStrict({ executor, vault, proposal }).instruction();
}

export async function ixCloseConfig(program: Program_, caller: PublicKey, vault: PublicKey, proposal: PublicKey) {
  return program.methods.closeConfigProposal().accountsStrict({ caller, vault, proposal }).instruction();
}
