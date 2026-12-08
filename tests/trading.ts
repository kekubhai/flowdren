/**
 * Governance + PREDICT trading + accounting, executed against the real
 * PREDICT bytecode (dumped from devnet) inside LiteSVM.
 */
import { expect } from "chai";
import {
  BN,
  Env,
  Keypair,
  MarketAccounts,
  PREDICT_ID,
  PROTOCOL_DAO,
  PublicKey,
  SystemProgram,
  SYSVAR_RENT_PUBKEY,
  TOKEN_PROGRAM_ID,
  ASSOCIATED_TOKEN_PROGRAM_ID,
  USDC,
  configGov,
  createPredictMarket,

  flowdren,
  positionPda,
  resolvePredictMarket,
  tradePda,
  vaultPda,
  vaultUsdcPda,
  votePda,
} from "./helpers";

type Side = "yes" | "no";
type Action = "buy" | "sell";

class Treasury {
  vault: PublicKey;
  usdcAccount: PublicKey;
  constructor(public env: Env, public authority: Keypair, public usdcMint: PublicKey) {
    this.vault = vaultPda(authority.publicKey);
    this.usdcAccount = vaultUsdcPda(this.vault);
  }

  state() {
    return this.env.fetch("vault", this.vault);
  }
  balance() {
    return this.env.tokenBalance(this.usdcAccount);
  }

  async init() {
    const ix = await flowdren.methods
      .initializeVault()
      .accountsStrict({
        authority: this.authority.publicKey,
        usdcMint: this.usdcMint,
        vault: this.vault,
        usdcTokenAccount: this.usdcAccount,
        tokenProgram: TOKEN_PROGRAM_ID,
        systemProgram: SystemProgram.programId,
        rent: SYSVAR_RENT_PUBKEY,
      })
      .instruction();
    this.env.send([ix], [this.authority]);
  }

  async deposit(depositor: Keypair, amount: BN, from?: PublicKey) {
    const ix = await flowdren.methods
      .deposit(amount)
      .accountsStrict({
        depositor: depositor.publicKey,
        vault: this.vault,
        depositorUsdcTokenAccount: from ?? this.env.ata(this.usdcMint, depositor.publicKey),
        usdcTokenAccount: this.usdcAccount,
        tokenProgram: TOKEN_PROGRAM_ID,
      })
      .instruction();
    this.env.send([ix], [depositor]);
  }

  async admin(method: "addApprover" | "removeApprover" | "setApprovalThreshold" | "setMaxTradeAmount" | "setPayoutThreshold", arg: any, signer = this.authority) {
    const ix = await (flowdren.methods as any)[method](arg)
      .accountsStrict({ authority: signer.publicKey, vault: vaultPda(signer.publicKey) })
      .instruction();
    this.env.send([ix], [signer]);
  }

  async propose(
    proposer: Keypair,
    market: PublicKey,
    p: { action?: Action; side: Side; amount: BN; minOutput: BN; ttl?: number; rationale?: string }
  ): Promise<PublicKey> {
    const id = this.state().proposalCount;
    const proposal = tradePda(this.vault, id);
    const ix = await flowdren.methods
      .createTradeProposal({
        action: (p.action ?? "buy") === "buy" ? { buy: {} } : { sell: {} },
        side: p.side === "yes" ? { yes: {} } : { no: {} },
        amount: p.amount,
        minOutput: p.minOutput,
        ttlSeconds: new BN(p.ttl ?? 3600),
        rationale: p.rationale ?? "test",
      } as any)
      .accountsStrict({
        proposer: proposer.publicKey,
        vault: this.vault,
        usdcTokenAccount: this.usdcAccount,
        market,
        proposal,
        systemProgram: SystemProgram.programId,
      })
      .instruction();
    this.env.send([ix], [proposer]);
    return proposal;
  }

  async vote(approver: Keypair, proposal: PublicKey, approve = true) {
    const ix = await (approve ? flowdren.methods.approveTrade() : flowdren.methods.rejectTrade())
      .accountsStrict({
        approver: approver.publicKey,
        vault: this.vault,
        proposal,
        vote: votePda(proposal, approver.publicKey),
        systemProgram: SystemProgram.programId,
      })
      .instruction();
    this.env.send([ix], [approver]);
  }

  async close(kind: "cancel" | "expire", caller: Keypair, proposal: PublicKey) {
    const m = kind === "cancel" ? flowdren.methods.cancelTrade() : flowdren.methods.expireTrade();
    const ix = await m.accountsStrict({ caller: caller.publicKey, vault: this.vault, proposal }).instruction();
    this.env.send([ix], [caller]);
  }

  treasuryAta(mint: PublicKey) {
    return this.env.ata(mint, this.vault);
  }

  async execute(executor: Keypair, proposal: PublicKey, m: MarketAccounts, overrides: Record<string, PublicKey> = {}) {
    const ix = await flowdren.methods
      .executeTrade()
      .accountsStrict({
        executor: executor.publicKey,
        vault: this.vault,
        usdcTokenAccount: this.usdcAccount,
        proposal,
        market: m.market,
        usdcMint: this.usdcMint,
        yesMint: m.yesMint,
        noMint: m.noMint,
        predictVault: m.vault,
        treasuryYes: this.treasuryAta(m.yesMint),
        treasuryNo: this.treasuryAta(m.noMint),
        daoUsdc: this.env.ata(this.usdcMint, PROTOCOL_DAO),
        creatorUsdc: this.env.ata(this.usdcMint, m.authority),
        position: positionPda(this.vault, m.market),
        predictProgram: PREDICT_ID,
        tokenProgram: TOKEN_PROGRAM_ID,
        associatedTokenProgram: ASSOCIATED_TOKEN_PROGRAM_ID,
        systemProgram: SystemProgram.programId,
        ...overrides,
      })
      .instruction();
    return this.env.send([ix], [executor]);
  }

  async settle(caller: Keypair, m: MarketAccounts) {
    const ix = await flowdren.methods
      .settlePosition()
      .accountsStrict({
        caller: caller.publicKey,
        vault: this.vault,
        usdcTokenAccount: this.usdcAccount,
        position: positionPda(this.vault, m.market),
        market: m.market,
        usdcMint: this.usdcMint,
        yesMint: m.yesMint,
        noMint: m.noMint,
        predictVault: m.vault,
        treasuryYes: this.treasuryAta(m.yesMint),
        treasuryNo: this.treasuryAta(m.noMint),
        predictProgram: PREDICT_ID,
        tokenProgram: TOKEN_PROGRAM_ID,
      })
      .instruction();
    return this.env.send([ix], [caller]);
  }

  async reportAccounting() {
    const ix = await flowdren.methods
      .reportAccounting()
      .accountsStrict({ vault: this.vault, usdcTokenAccount: this.usdcAccount })
      .instruction();
    return this.env.send([ix], [this.env.payer]);
  }

  /** Ledger == real balance, reserved <= balance. */
  expectReconciled() {
    const v = this.state();
    const ledger = BigInt(v.totalDeposited.toString()) + BigInt(v.totalDivested.toString()) +
      BigInt(v.totalRedeemed.toString()) - BigInt(v.totalWithdrawn.toString()) - BigInt(v.totalInvested.toString());
    expect(ledger.toString()).to.equal(this.balance().toString(), "ledger balance != token balance");
    expect(BigInt(v.reserved.toString()) <= this.balance()).to.equal(true);
  }
}

const status = (p: any) => Object.keys(p.status)[0];

describe("flowdren: governed PREDICT trading (real PREDICT bytecode)", () => {
  const env = new Env();
  const mintAuth = env.newWallet();
  const authority = env.newWallet();
  const [alice, bob, carol] = [env.newWallet(), env.newWallet(), env.newWallet()];
  const outsider = env.newWallet();
  const creator = env.newWallet();
  let usdc: PublicKey;
  let t: Treasury;
  let market: MarketAccounts;

  before(async () => {
    usdc = env.createMint(mintAuth);
    for (const w of [authority, alice, bob, carol, outsider, creator]) {
      env.mintTo(mintAuth, usdc, env.createAta(env.payer, usdc, w.publicKey), USDC(100_000));
    }
    // PREDICT routes half of every swap fee to the protocol DAO's ATA.
    env.createAta(env.payer, usdc, PROTOCOL_DAO);
    market = await createPredictMarket(env, creator, usdc, { durationSecs: 7200, liquidity: USDC(5_000), name: "Will ETH close above $5k?" });
    t = new Treasury(env, authority, usdc);
  });

  // ── Treasury ────────────────────────────────────────────────────────────

  describe("treasury", () => {
    it("initializes a treasury in single-admin mode", async () => {
      await t.init();
      const v = t.state();
      expect(v.authority.toBase58()).to.equal(authority.publicKey.toBase58());
      expect(v.approvalThreshold).to.equal(0);
      expect(v.reserved.toNumber()).to.equal(0);
    });

    it("accepts deposits from any member wallet", async () => {
      await t.deposit(authority, USDC(1_000));
      await t.deposit(alice, USDC(500));
      expect(t.balance()).to.equal(1_500_000_000n);
      expect(t.state().totalDeposited.toString()).to.equal(USDC(1_500).toString());
      t.expectReconciled();
    });

    it("rejects a deposit from a token account of another mint", async () => {
      const other = env.createMint(mintAuth);
      const acct = env.createAta(env.payer, other, alice.publicKey);
      env.mintTo(mintAuth, other, acct, USDC(10));
      let failed = false;
      try { await t.deposit(alice, USDC(10), acct); } catch (e: any) { failed = /InvalidMint/.test(String(e.message)); }
      expect(failed).to.equal(true);
    });
  });

  // ── Governance ──────────────────────────────────────────────────────────

  describe("governance", () => {
    it("refuses trade proposals until a threshold is configured", async () => {
      let msg = "";
      try { await t.propose(authority, market.market, { side: "yes", amount: USDC(10), minOutput: new BN(1) }); } catch (e: any) { msg = e.message; }
      expect(msg).to.contain("ThresholdNotConfigured");
    });

    it("only the authority can configure approvers", async () => {
      let msg = "";
      try { await t.admin("addApprover", alice.publicKey, alice); } catch (e: any) { msg = e.message; }
      expect(msg).to.match(/AccountNotInitialized|ConstraintSeeds|has_one|ConstraintHasOne/);
      await t.admin("addApprover", alice.publicKey);
      await t.admin("addApprover", bob.publicKey);
      await t.admin("addApprover", carol.publicKey);
      await t.admin("setApprovalThreshold", 2);
      await t.admin("setMaxTradeAmount", USDC(400));
      const v = t.state();
      expect(v.approverCount).to.equal(3);
      expect(v.approvalThreshold).to.equal(2);
    });

    it("rejects proposals from non-members", async () => {
      let msg = "";
      try { await t.propose(outsider, market.market, { side: "yes", amount: USDC(10), minOutput: new BN(1) }); } catch (e: any) { msg = e.message; }
      expect(msg).to.contain("NotAMember");
    });

    it("enforces the per-trade limit and available balance", async () => {
      let msg = "";
      try { await t.propose(alice, market.market, { side: "yes", amount: USDC(401), minOutput: new BN(1) }); } catch (e: any) { msg = e.message; }
      expect(msg).to.contain("ExceedsTradeLimit");
    });

    it("rejects a non-PREDICT account as the market", async () => {
      let msg = "";
      try { await t.propose(alice, usdc, { side: "yes", amount: USDC(10), minOutput: new BN(1) }); } catch (e: any) { msg = e.message; }
      expect(msg).to.contain("InvalidMarket");
    });

    it("rejects a PREDICT market with different collateral", async () => {
      const other = env.createMint(mintAuth);
      env.mintTo(mintAuth, other, env.createAta(env.payer, other, creator.publicKey), USDC(1_000));
      const m2 = await createPredictMarket(env, creator, other, { durationSecs: 3600, liquidity: USDC(100) });
      let msg = "";
      try { await t.propose(alice, m2.market, { side: "yes", amount: USDC(10), minOutput: new BN(1) }); } catch (e: any) { msg = e.message; }
      expect(msg).to.contain("MarketCollateralMismatch");
    });
  });

  // ── Full trade lifecycle ────────────────────────────────────────────────

  describe("approved YES buy, executed by the treasury PDA via CPI", () => {
    let proposal: PublicKey;
    const amount = USDC(100);

    it("creating a buy proposal reserves capital", async () => {
      const before = t.state();
      proposal = await t.propose(alice, market.market, { side: "yes", amount, minOutput: USDC(50), rationale: "ETF flows" });
      const p = env.fetch("tradeProposal", proposal);
      expect(status(p)).to.equal("pending");
      expect(p.requiredApprovals).to.equal(2);
      expect(t.state().reserved.sub(before.reserved).toString()).to.equal(amount.toString());
    });

    it("two proposals cannot reserve the same USDC", async () => {
      // 1500 balance, 100 reserved, max per trade 400: reserve 3 × 400 = 1200 more...
      const extra: PublicKey[] = [];
      for (let i = 0; i < 3; i++) extra.push(await t.propose(bob, market.market, { side: "no", amount: USDC(400), minOutput: new BN(1) }));
      // ...leaves 200 available; a 300 proposal must fail.
      let msg = "";
      try { await t.propose(bob, market.market, { side: "no", amount: USDC(300), minOutput: new BN(1) }); } catch (e: any) { msg = e.message; }
      expect(msg).to.contain("InsufficientBalance");
      for (const p of extra) await t.close("cancel", bob, p);
      expect(t.state().reserved.toString()).to.equal(amount.toString());
    });

    it("cannot execute before approval", async () => {
      let msg = "";
      try { await t.execute(alice, proposal, market); } catch (e: any) { msg = e.message; }
      expect(msg).to.contain("InvalidProposalState");
    });

    it("unauthorized wallets cannot vote", async () => {
      let msg = "";
      try { await t.vote(outsider, proposal); } catch (e: any) { msg = e.message; }
      expect(msg).to.contain("NotAnApprover");
    });

    it("an approver cannot vote twice", async () => {
      await t.vote(alice, proposal);
      let msg = "";
      try { await t.vote(alice, proposal); } catch (e: any) { msg = e.message; }
      expect(msg).to.match(/already in use/);
      expect(env.fetch("tradeProposal", proposal).approvals).to.equal(1);
    });

    it("1-of-2 approvals is still blocked", async () => {
      let msg = "";
      try { await t.execute(alice, proposal, market); } catch (e: any) { msg = e.message; }
      expect(msg).to.contain("InvalidProposalState");
    });

    it("reaching the threshold approves; non-members still cannot execute", async () => {
      await t.vote(bob, proposal);
      expect(status(env.fetch("tradeProposal", proposal))).to.equal("approved");
      let msg = "";
      try { await t.execute(outsider, proposal, market); } catch (e: any) { msg = e.message; }
      expect(msg).to.contain("NotAMember");
    });

    it("rejects a substituted PREDICT program", async () => {
      let msg = "";
      try { await t.execute(alice, proposal, market, { predictProgram: TOKEN_PROGRAM_ID }); } catch (e: any) { msg = e.message; }
      expect(msg).to.match(/ConstraintAddress|0x7dc/);
    });

    it("rejects market accounts that do not belong to the market", async () => {
      let msg = "";
      try { await t.execute(alice, proposal, market, { predictVault: env.ata(usdc, creator.publicKey) }); } catch (e: any) { msg = e.message; }
      expect(msg).to.contain("MarketAccountMismatch");
    });

    it("executes the trade: USDC leaves, YES tokens arrive in a treasury-PDA account", async () => {
      const usdcBefore = t.balance();
      const supplyBefore = env.mintSupply(market.yesMint);
      const logs = (await t.execute(carol, proposal, market)).join("\n"); // any member may execute
      // Proof the trade went through PREDICT itself, called by Flowdren (depth 2):
      expect(logs).to.contain(`Program ${PREDICT_ID.toBase58()} invoke [2]`);
      expect(logs).to.contain("Instruction: Swap");
      expect(logs).to.contain(`Program ${PREDICT_ID.toBase58()} success`);
      console.log(`      execute_trade compute units: ${env.lastComputeUnits}`);

      const yesAcct = t.treasuryAta(market.yesMint);
      const yes = env.tokenBalance(yesAcct);
      expect(env.tokenOwner(yesAcct).toBase58()).to.equal(t.vault.toBase58(), "outcome tokens must be owned by the treasury PDA");
      expect(usdcBefore - t.balance()).to.equal(100_000_000n);
      expect(yes >= 50_000_000n).to.equal(true);
      expect(env.mintSupply(market.yesMint) - supplyBefore).to.equal(yes);

      const p = env.fetch("tradeProposal", proposal);
      expect(status(p)).to.equal("executed");
      expect(p.inputSpent.toString()).to.equal(amount.toString());
      expect(p.outputReceived.toString()).to.equal(yes.toString());

      const pos = env.fetch("marketPosition", positionPda(t.vault, market.market));
      expect(pos.usdcInvested.toString()).to.equal(amount.toString());
      expect(pos.yesBought.toString()).to.equal(yes.toString());
      expect(Object.keys(pos.status)[0]).to.equal("open");

      const v = t.state();
      expect(v.totalInvested.toString()).to.equal(amount.toString());
      expect(v.reserved.toNumber()).to.equal(0);
      t.expectReconciled();
      const reportLogs = await t.reportAccounting();
      expect(reportLogs.join("\n")).to.contain("Program data:"); // AccountingReport event emitted
    });

    it("an executed proposal cannot execute again", async () => {
      let msg = "";
      try { await t.execute(alice, proposal, market); } catch (e: any) { msg = e.message; }
      expect(msg).to.contain("InvalidProposalState");
    });
  });

  describe("failure paths keep funds and reservations intact", () => {
    it("min-output protection: PREDICT rejects, nothing moves, reservation stays", async () => {
      const p = await t.propose(alice, market.market, { side: "yes", amount: USDC(10), minOutput: USDC(1_000) });
      await t.vote(alice, p);
      await t.vote(bob, p);
      const bal = t.balance();
      let msg = "";
      try { await t.execute(alice, p, market); } catch (e: any) { msg = e.message; }
      expect(msg).to.match(/SlippageExceeded/);
      expect(t.balance()).to.equal(bal);
      expect(status(env.fetch("tradeProposal", p))).to.equal("approved");
      expect(t.state().reserved.toString()).to.equal(USDC(10).toString());
      await t.close("cancel", alice, p);
      expect(t.state().reserved.toNumber()).to.equal(0);
    });

    it("rejected proposals release capital and cannot execute", async () => {
      const p = await t.propose(alice, market.market, { side: "no", amount: USDC(50), minOutput: new BN(1) });
      await t.vote(bob, p, false);
      expect(status(env.fetch("tradeProposal", p))).to.equal("pending"); // 2 approvals still possible
      await t.vote(carol, p, false);
      expect(status(env.fetch("tradeProposal", p))).to.equal("rejected");
      expect(t.state().reserved.toNumber()).to.equal(0);
      let msg = "";
      try { await t.execute(alice, p, market); } catch (e: any) { msg = e.message; }
      expect(msg).to.contain("InvalidProposalState");
    });

    it("expired proposals cannot be approved or executed; anyone can release them", async () => {
      const p = await t.propose(alice, market.market, { side: "yes", amount: USDC(20), minOutput: new BN(1), ttl: 60 });
      await t.vote(alice, p);
      await t.vote(bob, p);
      env.advance(61);
      let msg = "";
      try { await t.execute(alice, p, market); } catch (e: any) { msg = e.message; }
      expect(msg).to.contain("ProposalExpired");
      await t.close("expire", outsider, p);
      expect(status(env.fetch("tradeProposal", p))).to.equal("expired");
      expect(t.state().reserved.toNumber()).to.equal(0);
    });

    it("only the proposer or authority may cancel", async () => {
      const p = await t.propose(alice, market.market, { side: "yes", amount: USDC(5), minOutput: new BN(1) });
      let msg = "";
      try { await t.close("cancel", bob, p); } catch (e: any) { msg = e.message; }
      expect(msg).to.contain("Unauthorized");
      await t.close("cancel", authority, p);
    });

    it("changing approvers invalidates in-flight votes", async () => {
      const p = await t.propose(alice, market.market, { side: "yes", amount: USDC(5), minOutput: new BN(1) });
      await t.vote(alice, p);
      const gov = configGov(env, t.vault);
      await gov.pass({ addApprover: [outsider.publicKey] }, [alice, bob]); // governance is on: approvers decide
      let msg = "";
      try { await t.vote(bob, p); } catch (e: any) { msg = e.message; }
      expect(msg).to.contain("StaleConfiguration");
      await gov.pass({ removeApprover: [outsider.publicKey] }, [alice, bob]);
      // Version moved again; the proposal stays stale and must be re-proposed.
      try { await t.vote(bob, p); msg = ""; } catch (e: any) { msg = e.message; }
      expect(msg).to.contain("StaleConfiguration");
      await t.close("cancel", alice, p);
      t.expectReconciled();
    });
  });

  describe("governed sell before resolution", () => {
    it("sells part of the YES position back to PREDICT", async () => {
      const yesAcct = t.treasuryAta(market.yesMint);
      const held = env.tokenBalance(yesAcct);
      const sellAmt = new BN((held / 4n).toString());
      const p = await t.propose(bob, market.market, { action: "sell", side: "yes", amount: sellAmt, minOutput: new BN(1) });
      expect(t.state().reserved.toNumber()).to.equal(0); // sells reserve no USDC
      await t.vote(alice, p);
      await t.vote(carol, p);
      const usdcBefore = t.balance();
      await t.execute(bob, p, market);
      const got = t.balance() - usdcBefore;
      expect(got > 0n).to.equal(true);
      expect(env.tokenBalance(yesAcct)).to.equal(held - BigInt(sellAmt.toString()));
      expect(t.state().totalDivested.toString()).to.equal(got.toString());
      const pos = env.fetch("marketPosition", positionPda(t.vault, market.market));
      expect(pos.usdcReturned.toString()).to.equal(got.toString());
      t.expectReconciled();
    });
  });

  describe("settlement through PREDICT claim_winnings", () => {
    it("cannot settle an unresolved market", async () => {
      let msg = "";
      try { await t.settle(outsider, market); } catch (e: any) { msg = e.message; }
      expect(msg).to.contain("MarketNotResolved");
    });

    it("redeems winning YES tokens 1:1 into the treasury and records realized PnL", async () => {
      // Also open a NO position in a second market that will lose.
      const m2 = await createPredictMarket(env, creator, usdc, { durationSecs: 3600, liquidity: USDC(2_000) });
      const p2 = await t.propose(alice, m2.market, { side: "no", amount: USDC(40), minOutput: new BN(1) });
      await t.vote(alice, p2);
      await t.vote(bob, p2);
      await t.execute(alice, p2, m2);

      env.advance(7200 + 1);
      await resolvePredictMarket(env, creator, market, "yes");
      await resolvePredictMarket(env, creator, m2, "yes");

      const yesHeld = env.tokenBalance(t.treasuryAta(market.yesMint));
      const usdcBefore = t.balance();
      const slogs = (await t.settle(outsider, market)).join("\n"); // permissionless: proceeds can only go to the treasury
      expect(slogs).to.contain(`Program ${PREDICT_ID.toBase58()} invoke [2]`);
      expect(slogs).to.contain("Instruction: ClaimWinnings");
      console.log(`      settle_position compute units: ${env.lastComputeUnits}`);
      expect(t.balance() - usdcBefore).to.equal(yesHeld);
      expect(env.exists(t.treasuryAta(market.yesMint))).to.equal(false); // PREDICT closes emptied accounts

      const pos = env.fetch("marketPosition", positionPda(t.vault, market.market));
      expect(Object.keys(pos.status)[0]).to.equal("settled");
      const pnl = BigInt(pos.usdcReturned.toString()) - BigInt(pos.usdcInvested.toString());
      expect(pos.realizedPnl.toString()).to.equal(pnl.toString());
      expect(t.state().totalRedeemed.toString()).to.equal(yesHeld.toString());

      // Losing NO position: settles for 0, realized loss = full investment.
      await t.settle(outsider, m2);
      const pos2 = env.fetch("marketPosition", positionPda(t.vault, m2.market));
      expect(pos2.realizedPnl.toString()).to.equal(USDC(-40).toString());
      t.expectReconciled();
      await t.reportAccounting();
    });

    it("a position cannot be redeemed twice", async () => {
      let msg = "";
      try { await t.settle(outsider, market); } catch (e: any) { msg = e.message; }
      expect(msg).to.match(/PositionSettled|AccountNotInitialized|3012/);
    });

    it("trading a resolved market is refused", async () => {
      let msg = "";
      try { await t.propose(alice, market.market, { side: "yes", amount: USDC(5), minOutput: new BN(1) }); } catch (e: any) { msg = e.message; }
      expect(msg).to.match(/MarketResolved/);
    });
  });
});
