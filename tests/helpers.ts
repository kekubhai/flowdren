/**
 * Test harness: LiteSVM running
 *   - the freshly built Flowdren program (target/deploy/flowdren.so)
 *   - the PREDICT (pm-AMM) program bytecode dumped from devnet
 *   - Metaplex Token Metadata dumped from devnet (PREDICT's initialize_market CPIs into it)
 *
 * Nothing about PREDICT is mocked: markets are created, traded, resolved and
 * claimed by the same bytecode that runs on devnet. The only local
 * substitution is the collateral mint (a test USDC we can mint), which
 * PREDICT supports by design (it is collateral-agnostic).
 */
import * as anchor from "@coral-xyz/anchor";
import { BN, Program } from "@coral-xyz/anchor";
import {
  ComputeBudgetProgram,
  Connection,
  Keypair,
  LAMPORTS_PER_SOL,
  PublicKey,
  SystemProgram,
  SYSVAR_RENT_PUBKEY,
  Transaction,
  TransactionInstruction,
} from "@solana/web3.js";
import {
  ASSOCIATED_TOKEN_PROGRAM_ID,
  AccountLayout,
  MINT_SIZE,
  MintLayout,
  TOKEN_PROGRAM_ID,
  createAssociatedTokenAccountIdempotentInstruction,
  createInitializeMint2Instruction,
  createMintToInstruction,
  getAssociatedTokenAddressSync,
} from "@solana/spl-token";
import { Clock, FailedTransactionMetadata, LiteSVM } from "litesvm";
import * as path from "path";

import flowdrenIdl from "../target/idl/flowdren.json";
import pmAmmIdl from "./fixtures/pm_amm.json";
import type { Flowdren } from "../target/types/flowdren";

export const FLOWDREN_ID = new PublicKey(flowdrenIdl.address);
export const PREDICT_ID = new PublicKey("GV1FMGHRYBjQLaghE5fnGuYCuCcpdt3GD5xEX3TwN16y");
export const METAPLEX_ID = new PublicKey("metaqbxxUerdq28cj1RbAWkYQm3ybzjb6a8bt518x1s");
/** PREDICT's hard-coded fee recipient (swap.rs PROTOCOL_DAO). */
export const PROTOCOL_DAO = new PublicKey("4qXyczAr5DuBVaHUwmZT5Xt6hgQ6RwqBYcFGtrv8QEph");

export const USDC = (n: number) => new BN(Math.round(n * 1_000_000));

const root = path.resolve(__dirname, "..");

// Anchor clients are only used to *build* instructions (accountsStrict +
// .instruction()), so the connection is never contacted.
const dummyProvider = new anchor.AnchorProvider(
  new Connection("http://127.0.0.1:1"),
  new anchor.Wallet(Keypair.generate()),
  {}
);
export const flowdren = new Program<Flowdren>(flowdrenIdl as any, dummyProvider);
export const predict = new Program(pmAmmIdl as any, dummyProvider);

export class TxError extends Error {
  constructor(public logs: string[], public raw: string) {
    super(`transaction failed: ${raw}\n${logs.join("\n")}`);
  }
}

export class Env {
  svm: LiteSVM;
  payer: Keypair;
  lastComputeUnits = 0n;

  constructor() {
    this.svm = new LiteSVM();
    this.svm.addProgramFromFile(FLOWDREN_ID, path.join(root, "target/deploy/flowdren.so"));
    this.svm.addProgramFromFile(PREDICT_ID, path.join(root, "tests/fixtures/pm_amm.so"));
    this.svm.addProgramFromFile(METAPLEX_ID, path.join(root, "tests/fixtures/mpl_token_metadata.so"));
    this.payer = this.newWallet();
    // Start the clock at a realistic wall time.
    this.setTime(1_780_000_000);
  }

  newWallet(sol = 100): Keypair {
    const kp = Keypair.generate();
    this.svm.airdrop(kp.publicKey, BigInt(sol * LAMPORTS_PER_SOL));
    return kp;
  }

  now(): number {
    return Number(this.svm.getClock().unixTimestamp);
  }

  setTime(ts: number) {
    const c = this.svm.getClock();
    this.svm.setClock(
      new Clock(c.slot + 1n, c.epochStartTimestamp, c.epoch, c.leaderScheduleEpoch, BigInt(ts))
    );
  }

  advance(seconds: number) {
    this.setTime(this.now() + seconds);
  }

  /** Sends instructions; throws TxError (with program logs) on failure. */
  send(ixs: TransactionInstruction[], signers: Keypair[]): string[] {
    const tx = new Transaction();
    tx.add(ComputeBudgetProgram.setComputeUnitLimit({ units: 1_400_000 }));
    tx.add(...ixs);
    tx.recentBlockhash = this.svm.latestBlockhash();
    tx.feePayer = signers[0].publicKey;
    tx.sign(...signers);
    const res = this.svm.sendTransaction(tx);
    this.svm.expireBlockhash();
    if (res instanceof FailedTransactionMetadata) {
      throw new TxError(res.meta().logs(), res.toString());
    }
    this.lastComputeUnits = res.computeUnitsConsumed();
    return res.logs();
  }

  // ── token helpers ──────────────────────────────────────────────────────

  createMint(authority: Keypair, decimals = 6): PublicKey {
    const mint = Keypair.generate();
    const rent = Number(this.svm.minimumBalanceForRentExemption(BigInt(MINT_SIZE)));
    this.send(
      [
        SystemProgram.createAccount({
          fromPubkey: authority.publicKey,
          newAccountPubkey: mint.publicKey,
          lamports: rent,
          space: MINT_SIZE,
          programId: TOKEN_PROGRAM_ID,
        }),
        createInitializeMint2Instruction(mint.publicKey, decimals, authority.publicKey, null),
      ],
      [authority, mint]
    );
    return mint.publicKey;
  }

  ata(mint: PublicKey, owner: PublicKey): PublicKey {
    return getAssociatedTokenAddressSync(mint, owner, true);
  }

  createAta(payer: Keypair, mint: PublicKey, owner: PublicKey): PublicKey {
    const ata = this.ata(mint, owner);
    this.send(
      [createAssociatedTokenAccountIdempotentInstruction(payer.publicKey, ata, owner, mint)],
      [payer]
    );
    return ata;
  }

  mintTo(mintAuthority: Keypair, mint: PublicKey, dest: PublicKey, amount: BN) {
    this.send(
      [createMintToInstruction(mint, dest, mintAuthority.publicKey, BigInt(amount.toString()))],
      [mintAuthority]
    );
  }

  tokenBalance(account: PublicKey): bigint {
    const info = this.svm.getAccount(account);
    if (!info || info.data.length === 0) return 0n;
    return AccountLayout.decode(Buffer.from(info.data)).amount;
  }

  tokenOwner(account: PublicKey): PublicKey {
    const info = this.svm.getAccount(account)!;
    return AccountLayout.decode(Buffer.from(info.data)).owner;
  }

  mintSupply(mint: PublicKey): bigint {
    return MintLayout.decode(Buffer.from(this.svm.getAccount(mint)!.data)).supply;
  }

  exists(pk: PublicKey): boolean {
    const a = this.svm.getAccount(pk);
    return !!a && a.lamports > 0;
  }

  fetch<T = any>(name: string, pk: PublicKey): T {
    const info = this.svm.getAccount(pk);
    if (!info) throw new Error(`account ${pk.toBase58()} not found`);
    return flowdren.coder.accounts.decode(name, Buffer.from(info.data)) as T;
  }

  fetchMarket(pk: PublicKey): any {
    const info = this.svm.getAccount(pk)!;
    return predict.coder.accounts.decode("Market", Buffer.from(info.data));
  }
}

/** Asserts `fn` throws a transaction error whose logs mention `needle`. */
export function expectTxError(fn: () => unknown, needle: string) {
  try {
    fn();
  } catch (e) {
    if (e instanceof TxError) {
      const text = e.logs.join("\n") + "\n" + e.raw;
      if (!text.includes(needle)) {
        throw new Error(`expected error containing "${needle}", got:\n${text}`);
      }
      return;
    }
    throw e;
  }
  throw new Error(`expected transaction to fail with "${needle}", but it succeeded`);
}

// ── PDAs ─────────────────────────────────────────────────────────────────

const u64le = (n: number | BN) => new BN(n).toArrayLike(Buffer, "le", 8);
const pda = (seeds: (Buffer | Uint8Array)[], program = FLOWDREN_ID) =>
  PublicKey.findProgramAddressSync(seeds, program)[0];

export const vaultPda = (authority: PublicKey) => pda([Buffer.from("vault"), authority.toBuffer()]);
export const vaultUsdcPda = (vault: PublicKey) => pda([Buffer.from("vault-usdc"), vault.toBuffer()]);
export const tradePda = (vault: PublicKey, id: number | BN) =>
  pda([Buffer.from("trade"), vault.toBuffer(), u64le(id)]);
export const votePda = (proposal: PublicKey, approver: PublicKey) =>
  pda([Buffer.from("trade-vote"), proposal.toBuffer(), approver.toBuffer()]);
export const positionPda = (vault: PublicKey, market: PublicKey) =>
  pda([Buffer.from("position"), vault.toBuffer(), market.toBuffer()]);
export const streamPda = (vault: PublicKey, recipient: PublicKey) =>
  pda([Buffer.from("stream"), vault.toBuffer(), recipient.toBuffer()]);
export const payoutPda = (vault: PublicKey, id: number | BN) =>
  pda([Buffer.from("pending-payout"), vault.toBuffer(), u64le(id)]);
export const configPda = (vault: PublicKey, id: number | BN) =>
  pda([Buffer.from("config"), vault.toBuffer(), u64le(id)]);

// ── Governed configuration changes ──────────────────────────────────────────

export type ConfigChangeArg =
  | { addApprover: [PublicKey] }
  | { removeApprover: [PublicKey] }
  | { setApprovalThreshold: [number] }
  | { setPayoutThreshold: [BN] }
  | { setMaxTradeAmount: [BN] };

/** Config-proposal lifecycle for one vault. */
export function configGov(env: Env, vault: PublicKey) {
  const propose = async (proposer: Keypair, change: ConfigChangeArg, ttl = 3600): Promise<PublicKey> => {
    const id = env.fetch("vault", vault).proposalCount;
    const proposal = configPda(vault, id);
    const ix = await flowdren.methods
      .createConfigProposal(change as any, new BN(ttl))
      .accountsStrict({ proposer: proposer.publicKey, vault, proposal, systemProgram: SystemProgram.programId })
      .instruction();
    env.send([ix], [proposer]);
    return proposal;
  };
  const vote = async (approver: Keypair, proposal: PublicKey, approve = true) => {
    const ix = await flowdren.methods
      .voteConfigProposal(approve)
      .accountsStrict({
        approver: approver.publicKey,
        vault,
        proposal,
        vote: pda([Buffer.from("trade-vote"), proposal.toBuffer(), approver.publicKey.toBuffer()]),
        systemProgram: SystemProgram.programId,
      })
      .instruction();
    env.send([ix], [approver]);
  };
  const execute = async (executor: Keypair, proposal: PublicKey) => {
    const ix = await flowdren.methods.executeConfigProposal().accountsStrict({ executor: executor.publicKey, vault, proposal }).instruction();
    env.send([ix], [executor]);
  };
  const close = async (caller: Keypair, proposal: PublicKey) => {
    const ix = await flowdren.methods.closeConfigProposal().accountsStrict({ caller: caller.publicKey, vault, proposal }).instruction();
    env.send([ix], [caller]);
  };
  /** Propose, collect `voters`' approvals, execute. */
  const pass = async (change: ConfigChangeArg, voters: Keypair[]) => {
    const p = await propose(voters[0], change);
    for (const v of voters) await vote(v, p);
    await execute(voters[0], p);
    return p;
  };
  const status = (proposal: PublicKey) => Object.keys(env.fetch("configProposal", proposal).status)[0];
  return { propose, vote, execute, close, pass, status };
}

// ── PREDICT market helpers (real program, official IDL) ─────────────────────

export interface MarketAccounts {
  market: PublicKey;
  yesMint: PublicKey;
  noMint: PublicKey;
  vault: PublicKey;
  collateralMint: PublicKey;
  authority: PublicKey;
}

export function marketAccounts(id: number, collateralMint: PublicKey, authority: PublicKey): MarketAccounts {
  const market = pda([Buffer.from("market"), u64le(id)], PREDICT_ID);
  return {
    market,
    yesMint: pda([Buffer.from("yes_mint"), market.toBuffer()], PREDICT_ID),
    noMint: pda([Buffer.from("no_mint"), market.toBuffer()], PREDICT_ID),
    vault: pda([Buffer.from("vault"), market.toBuffer()], PREDICT_ID),
    collateralMint,
    authority,
  };
}

const metadataPda = (mint: PublicKey) =>
  PublicKey.findProgramAddressSync(
    [Buffer.from("metadata"), METAPLEX_ID.toBuffer(), mint.toBuffer()],
    METAPLEX_ID
  )[0];

let nextMarketId = 7_000_000;

/** Creates and seeds a PREDICT market through the real program. */
export async function createPredictMarket(
  env: Env,
  creator: Keypair,
  collateralMint: PublicKey,
  opts: { durationSecs: number; liquidity: BN; name?: string; initialPriceBps?: number }
): Promise<MarketAccounts> {
  const id = nextMarketId++;
  const m = marketAccounts(id, collateralMint, creator.publicKey);
  const init = await predict.methods
    .initializeMarket(new BN(id), new BN(env.now() + opts.durationSecs), opts.name ?? `Test market ${id}`, opts.initialPriceBps ?? 5000)
    .accountsStrict({
      authority: creator.publicKey,
      market: m.market,
      collateralMint,
      yesMint: m.yesMint,
      noMint: m.noMint,
      vault: m.vault,
      yesMetadata: metadataPda(m.yesMint),
      noMetadata: metadataPda(m.noMint),
      tokenMetadataProgram: METAPLEX_ID,
      systemProgram: SystemProgram.programId,
      tokenProgram: TOKEN_PROGRAM_ID,
      rent: SYSVAR_RENT_PUBKEY,
    })
    .instruction();
  env.send([init], [creator]);

  const lp = pda([Buffer.from("lp"), m.market.toBuffer(), creator.publicKey.toBuffer()], PREDICT_ID);
  const dep = await predict.methods
    .depositLiquidity(opts.liquidity)
    .accountsStrict({
      signer: creator.publicKey,
      market: m.market,
      collateralMint,
      vault: m.vault,
      userCollateral: env.ata(collateralMint, creator.publicKey),
      lpPosition: lp,
      systemProgram: SystemProgram.programId,
      tokenProgram: TOKEN_PROGRAM_ID,
    })
    .instruction();
  env.send([dep], [creator]);
  return m;
}

export async function resolvePredictMarket(env: Env, creator: Keypair, m: MarketAccounts, side: "yes" | "no") {
  const ix = await predict.methods
    .resolveMarket(side === "yes" ? { yes: {} } : { no: {} })
    .accountsStrict({ signer: creator.publicKey, market: m.market })
    .instruction();
  env.send([ix], [creator]);
}

export { ASSOCIATED_TOKEN_PROGRAM_ID, TOKEN_PROGRAM_ID, SystemProgram, SYSVAR_RENT_PUBKEY, Keypair, PublicKey, BN };
