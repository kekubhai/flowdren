/**
 * Treasury, streams, approvers and one-time payouts (the original Flowdren
 * suite, ported to LiteSVM so time is deterministic), plus regression tests
 * for the payroll and treasury regressions found in earlier reviews.
 */
import { expect } from "chai";
import {
  BN,
  Env,
  Keypair,
  PublicKey,
  SystemProgram,
  SYSVAR_RENT_PUBKEY,
  TOKEN_PROGRAM_ID,
  USDC,
  configGov,
  flowdren,
  payoutPda,
  streamPda,
  vaultPda,
  vaultUsdcPda,
} from "./helpers";

function setup(env: Env) {
  const mintAuth = env.newWallet();
  const usdc = env.createMint(mintAuth);
  const fund = (w: Keypair, amount = USDC(10_000)) => {
    const ata = env.createAta(env.payer, usdc, w.publicKey);
    if (amount.gtn(0)) env.mintTo(mintAuth, usdc, ata, amount);
    return ata;
  };
  return { usdc, fund };
}

async function initVault(env: Env, authority: Keypair, usdc: PublicKey) {
  const vault = vaultPda(authority.publicKey);
  const usdcAccount = vaultUsdcPda(vault);
  env.send(
    [
      await flowdren.methods
        .initializeVault()
        .accountsStrict({
          authority: authority.publicKey,
          usdcMint: usdc,
          vault,
          usdcTokenAccount: usdcAccount,
          tokenProgram: TOKEN_PROGRAM_ID,
          systemProgram: SystemProgram.programId,
          rent: SYSVAR_RENT_PUBKEY,
        })
        .instruction(),
    ],
    [authority]
  );
  const deposit = async (amount: BN, depositor = authority) =>
    env.send(
      [
        await flowdren.methods
          .deposit(amount)
          .accountsStrict({
            depositor: depositor.publicKey,
            vault,
            depositorUsdcTokenAccount: env.ata(usdc, depositor.publicKey),
            usdcTokenAccount: usdcAccount,
            tokenProgram: TOKEN_PROGRAM_ID,
          })
          .instruction(),
      ],
      [depositor]
    );
  const admin = async (method: string, arg: any) =>
    env.send(
      [await (flowdren.methods as any)[method](arg).accountsStrict({ authority: authority.publicKey, vault }).instruction()],
      [authority]
    );
  const createStream = async (recipient: PublicKey, rate: BN, start: number, end: number) =>
    env.send(
      [
        await flowdren.methods
          .createStream(rate, new BN(start), new BN(end))
          .accountsStrict({
            authority: authority.publicKey,
            recipient,
            vault,
            stream: streamPda(vault, recipient),
            usdcTokenAccount: usdcAccount,
            systemProgram: SystemProgram.programId,
          })
          .instruction(),
      ],
      [authority]
    );
  const withdraw = async (recipient: Keypair) =>
    env.send(
      [
        await flowdren.methods
          .withdrawFromStream()
          .accountsStrict({
            recipient: recipient.publicKey,
            stream: streamPda(vault, recipient.publicKey),
            vault,
            recipientUsdcTokenAccount: env.ata(usdc, recipient.publicKey),
            usdcTokenAccount: usdcAccount,
            tokenProgram: TOKEN_PROGRAM_ID,
          })
          .instruction(),
      ],
      [recipient]
    );
  const pause = async (recipient: PublicKey, paused: boolean) =>
    env.send(
      [
        await flowdren.methods
          .pauseStream(paused)
          .accountsStrict({ authority: authority.publicKey, stream: streamPda(vault, recipient), vault, recipient })
          .instruction(),
      ],
      [authority]
    );
  const cancel = async (recipient: PublicKey) =>
    env.send(
      [
        await flowdren.methods
          .cancelStream()
          .accountsStrict({
            authority: authority.publicKey,
            stream: streamPda(vault, recipient),
            vault,
            recipient,
            recipientUsdcTokenAccount: env.ata(usdc, recipient),
            usdcTokenAccount: usdcAccount,
            tokenProgram: TOKEN_PROGRAM_ID,
          })
          .instruction(),
      ],
      [authority]
    );
  const payout = async (id: number, recipient: PublicKey, amount: BN, executeAfter = 0) =>
    env.send(
      [
        await flowdren.methods
          .createOneTimePayout(new BN(id), amount, new BN(executeAfter))
          .accountsStrict({
            authority: authority.publicKey,
            recipient,
            vault,
            pendingPayout: payoutPda(vault, id),
            usdcTokenAccount: usdcAccount,
            recipientUsdcTokenAccount: env.ata(usdc, recipient),
            tokenProgram: TOKEN_PROGRAM_ID,
            systemProgram: SystemProgram.programId,
          })
          .instruction(),
      ],
      [authority]
    );
  const payoutAccounts = (id: number, recipient: PublicKey) => ({
    vault,
    pendingPayout: payoutPda(vault, id),
    recipient,
    recipientUsdcTokenAccount: env.ata(usdc, recipient),
    usdcTokenAccount: usdcAccount,
    tokenProgram: TOKEN_PROGRAM_ID,
  });
  const approve = async (approver: Keypair, id: number, recipient: PublicKey) =>
    env.send(
      [await flowdren.methods.approvePayout().accountsStrict({ approver: approver.publicKey, ...payoutAccounts(id, recipient) }).instruction()],
      [approver]
    );
  const execute = async (executor: Keypair, id: number, recipient: PublicKey) =>
    env.send(
      [await flowdren.methods.executePendingPayout().accountsStrict({ approver: executor.publicKey, ...payoutAccounts(id, recipient) }).instruction()],
      [executor]
    );
  const cancelPayout = async (id: number) =>
    env.send(
      [
        await flowdren.methods
          .cancelPendingPayout()
          .accountsStrict({ authority: authority.publicKey, vault, pendingPayout: payoutPda(vault, id) })
          .instruction(),
      ],
      [authority]
    );
  const state = () => env.fetch("vault", vault);
  const balance = () => env.tokenBalance(usdcAccount);
  return { vault, usdcAccount, deposit, admin, createStream, withdraw, pause, cancel, payout, approve, execute, cancelPayout, state, balance };
}

const err = async (fn: () => Promise<unknown>) => {
  try {
    await fn();
  } catch (e: any) {
    return String(e.message);
  }
  return "";
};

describe("flowdren: treasury, streams and payouts", () => {
  const env = new Env();
  const { usdc, fund } = setup(env);
  const authority = env.newWallet();
  const recipient = env.newWallet();
  let v: Awaited<ReturnType<typeof initVault>>;

  before(async () => {
    fund(authority, USDC(2_000));
    fund(recipient, new BN(0));
    v = await initVault(env, authority, usdc);
  });

  it("initializes a company vault", () => {
    const s = v.state();
    expect(s.authority.toBase58()).to.equal(authority.publicKey.toBase58());
    expect(s.usdcMint.toBase58()).to.equal(usdc.toBase58());
    expect(s.totalDeposited.toNumber()).to.equal(0);
  });

  it("deposits USDC into the vault token account", async () => {
    await v.deposit(USDC(1_000));
    expect(v.balance()).to.equal(1_000_000_000n);
    expect(v.state().totalDeposited.toString()).to.equal(USDC(1_000).toString());
  });

  describe("streams", () => {
    const rate = new BN(1_000_000); // 1 USDC/s
    let start: number;

    it("creates a bounded stream and reserves its full budget", async () => {
      start = env.now() + 10;
      await v.createStream(recipient.publicKey, rate, start, start + 100);
      expect(v.state().reserved.toString()).to.equal(USDC(100).toString());
    });

    it("rejects withdrawal before the stream starts", async () => {
      expect(await err(() => v.withdraw(recipient))).to.contain("StreamNotStarted");
    });

    it("withdraws mid-stream", async () => {
      env.setTime(start + 30);
      await v.withdraw(recipient);
      expect(env.tokenBalance(env.ata(usdc, recipient.publicKey))).to.equal(30_000_000n);
      expect(v.state().reserved.toString()).to.equal(USDC(70).toString());
    });

    it("pause freezes withdrawals; unpause restores them", async () => {
      await v.pause(recipient.publicKey, true);
      env.setTime(start + 40);
      expect(await err(() => v.withdraw(recipient))).to.contain("StreamPaused");
      await v.pause(recipient.publicKey, false);
      await v.withdraw(recipient);
      expect(env.tokenBalance(env.ata(usdc, recipient.publicKey))).to.equal(40_000_000n);
    });

    it("cancel pays vested-but-unwithdrawn funds and releases the rest", async () => {
      env.setTime(start + 55);
      await v.pause(recipient.publicKey, true); // even while paused, earned funds are owed
      await v.cancel(recipient.publicKey);
      expect(env.tokenBalance(env.ata(usdc, recipient.publicKey))).to.equal(55_000_000n);
      expect(v.state().reserved.toNumber()).to.equal(0);
      expect(env.exists(streamPda(v.vault, recipient.publicKey))).to.equal(false);
    });

    it("withdrawal after the end caps at the total", async () => {
      const r2 = env.newWallet();
      fund(r2, new BN(0));
      const s = env.now() + 1;
      await v.createStream(r2.publicKey, rate, s, s + 20);
      env.setTime(s + 500);
      await v.withdraw(r2);
      expect(env.tokenBalance(env.ata(usdc, r2.publicKey))).to.equal(20_000_000n);
      expect(await err(() => v.withdraw(r2))).to.contain("NothingToWithdraw");
    });

    it("cannot reserve more than the real unreserved balance", async () => {
      // Pay out most of the treasury immediately, then try to over-reserve.
      const bal = Number(v.balance()) / 1e6;
      await v.payout(1, recipient.publicKey, USDC(bal - 40));
      const r3 = env.newWallet();
      const s = env.now() + 1;
      expect(await err(() => v.createStream(r3.publicKey, new BN(1_000_000), s, s + 100))).to.contain("InsufficientBalance");
    });
  });

  describe("approver management", () => {
    // Funded: once governance is active, approvers sign config votes.
    const [a1, a2, a3] = [env.newWallet(), env.newWallet(), env.newWallet()];

    it("adds approvers to the vault", async () => {
      await v.admin("addApprover", a1.publicKey);
      await v.admin("addApprover", a2.publicKey);
      expect(v.state().approverCount).to.equal(2);
    });

    it("rejects duplicate approver registration", async () => {
      expect(await err(() => v.admin("addApprover", a1.publicKey))).to.contain("AlreadyAnApprover");
    });

    it("sets approval threshold", async () => {
      const before = v.state().configVersion;
      await v.admin("setApprovalThreshold", 2);
      expect(v.state().approvalThreshold).to.equal(2);
      expect(v.state().configVersion).to.equal(before + 1);
    });

    it("rejects threshold higher than approver count", async () => {
      expect(await err(() => v.admin("setApprovalThreshold", 3))).to.contain("ThresholdTooHigh");
    });

    it("cannot remove an approver if the threshold would become unreachable", async () => {
      const gov = configGov(env, v.vault);
      // 2-of-2: removing a2 would leave the threshold unreachable, so the proposal is refused up front.
      expect(await err(() => gov.propose(a1, { removeApprover: [a2.publicKey] }))).to.contain("ThresholdTooHigh");
      await gov.pass({ addApprover: [a3.publicKey] }, [a1, a2]);
      await gov.pass({ removeApprover: [a3.publicKey] }, [a1, a2]);
      expect(v.state().approverCount).to.equal(2);
    });
  });

  describe("one-time payouts (approval-gated)", () => {
    const a1 = env.newWallet();
    const a2 = env.newWallet();
    const stranger = env.newWallet();
    const payee = env.newWallet();
    let g: Awaited<ReturnType<typeof initVault>>;
    const auth2 = env.newWallet();

    before(async () => {
      fund(auth2, USDC(1_000));
      fund(payee, new BN(0));
      g = await initVault(env, auth2, usdc);
      await g.deposit(USDC(500), auth2);
      await g.admin("addApprover", a1.publicKey);
      await g.admin("addApprover", a2.publicKey);
      // Bootstrap mode: the authority configures alone, then switches governance on.
      await g.admin("setPayoutThreshold", USDC(50));
      await g.admin("setApprovalThreshold", 2);
    });

    it("payout below payout_threshold executes immediately", async () => {
      await g.payout(10, payee.publicKey, USDC(20));
      expect(env.tokenBalance(env.ata(usdc, payee.publicKey))).to.equal(20_000_000n);
    });

    it("streams above the unilateral limit are refused once governance is on", async () => {
      const s = env.now() + 5;
      expect(await err(() => g.createStream(payee.publicKey, new BN(1_000_000), s, s + 100))).to.contain("ExceedsUnilateralLimit");
    });

    it("payout above payout_threshold reserves funds and waits for approvals", async () => {
      await g.payout(11, payee.publicKey, USDC(200));
      expect(env.tokenBalance(env.ata(usdc, payee.publicKey))).to.equal(20_000_000n);
      expect(g.state().reserved.toString()).to.equal(USDC(200).toString());
    });

    it("execute_pending_payout fails with insufficient approvals", async () => {
      await g.approve(a1, 11, payee.publicKey);
      expect(await err(() => g.execute(stranger, 11, payee.publicKey))).to.contain("InsufficientApprovals");
    });

    it("approve_payout rejects duplicate approval from same approver", async () => {
      expect(await err(() => g.approve(a1, 11, payee.publicKey))).to.contain("AlreadyApproved");
    });

    it("approve_payout rejects a signer who is not a registered approver", async () => {
      expect(await err(() => g.approve(stranger, 11, payee.publicKey))).to.contain("NotAnApprover");
    });

    it("final approval executes and releases the reservation", async () => {
      await g.approve(a2, 11, payee.publicKey);
      expect(env.tokenBalance(env.ata(usdc, payee.publicKey))).to.equal(220_000_000n);
      expect(g.state().reserved.toNumber()).to.equal(0);
      expect(await err(() => g.execute(stranger, 11, payee.publicKey))).to.contain("PayoutAlreadyExecuted");
    });

    it("future execute_after: approvals are kept, execution waits", async () => {
      const at = env.now() + 1000;
      await g.payout(12, payee.publicKey, USDC(100), at);
      await g.approve(a1, 12, payee.publicKey);
      await g.approve(a2, 12, payee.publicKey); // reaches threshold, must NOT roll back
      expect(env.fetch("pendingPayout", payoutPda(g.vault, 12)).approvedMask).to.equal(3);
      expect(await err(() => g.execute(stranger, 12, payee.publicKey))).to.contain("PayoutNotReady");
      env.setTime(at);
      await g.execute(stranger, 12, payee.publicKey);
      expect(env.fetch("pendingPayout", payoutPda(g.vault, 12)).executed).to.equal(true);
    });

    it("small payout with a future date is time-locked, not paid early", async () => {
      const at = env.now() + 500;
      const before = env.tokenBalance(env.ata(usdc, payee.publicKey));
      await g.payout(13, payee.publicKey, USDC(10), at);
      expect(env.tokenBalance(env.ata(usdc, payee.publicKey))).to.equal(before);
      expect(await err(() => g.execute(stranger, 13, payee.publicKey))).to.contain("PayoutNotReady");
      env.setTime(at);
      await g.execute(stranger, 13, payee.publicKey);
      expect(env.tokenBalance(env.ata(usdc, payee.publicKey)) - before).to.equal(10_000_000n);
    });

    it("config changes invalidate pending approvals; authority can cancel to release funds", async () => {
      await g.payout(14, payee.publicKey, USDC(100));
      await g.approve(a1, 14, payee.publicKey);
      // Lowering the threshold loosens governance, so it passes through a config proposal.
      await configGov(env, g.vault).pass({ setApprovalThreshold: [1] }, [a1, a2]);
      expect(await err(() => g.approve(a2, 14, payee.publicKey))).to.contain("StaleConfiguration");
      await g.cancelPayout(14);
      expect(g.state().reserved.toNumber()).to.equal(0);
    });

    it("ledger reconciles with the real token balance", () => {
      const s = g.state();
      const ledger = BigInt(s.totalDeposited.toString()) - BigInt(s.totalWithdrawn.toString());
      expect(ledger).to.equal(g.balance());
    });
  });

  describe("the authority cannot bypass governance (audit F-01)", () => {
    const owner = env.newWallet();
    const [a1, a2, a3] = [env.newWallet(), env.newWallet(), env.newWallet()];
    const outsider = env.newWallet();
    const payee = env.newWallet();
    let h: Awaited<ReturnType<typeof initVault>>;
    let gov: ReturnType<typeof configGov>;
    const MAX = new BN("18446744073709551615");

    before(async () => {
      fund(owner, USDC(2_000));
      fund(payee, new BN(0));
      h = await initVault(env, owner, usdc);
      await h.deposit(USDC(1_000), owner);
      gov = configGov(env, h.vault);
      // Bootstrap: the authority configures alone, then turns governance on (2 of 3).
      await h.admin("addApprover", a1.publicKey);
      await h.admin("addApprover", a2.publicKey);
      await h.admin("addApprover", a3.publicKey);
      await h.admin("setPayoutThreshold", USDC(50));
      await h.admin("setApprovalThreshold", 2);
    });

    it("the audit exploit fails: raising its own budget is refused and nothing is paid", async () => {
      expect(await err(() => h.admin("setPayoutThreshold", MAX))).to.contain("GovernanceRequired");
      const before = h.balance();
      await h.payout(100, owner.publicKey, USDC(1_000)); // above budget: reserved, waits for approvals
      expect(h.balance()).to.equal(before);
      expect(h.state().reserved.toString()).to.equal(USDC(1_000).toString());
      await h.cancelPayout(100);
    });

    it("loosening changes are refused on the direct path", async () => {
      expect(await err(() => h.admin("setApprovalThreshold", 1))).to.contain("GovernanceRequired");
      expect(await err(() => h.admin("setApprovalThreshold", 0))).to.contain("GovernanceRequired");
      expect(await err(() => h.admin("addApprover", owner.publicKey))).to.contain("GovernanceRequired");
      expect(await err(() => h.admin("removeApprover", a3.publicKey))).to.contain("GovernanceRequired");
      await h.admin("setMaxTradeAmount", USDC(500)); // lowering the cap: allowed alone
      expect(await err(() => h.admin("setMaxTradeAmount", USDC(501)))).to.contain("GovernanceRequired");
      expect(h.state().approvalThreshold).to.equal(2);
      expect(h.state().approverCount).to.equal(3);
    });

    it("tightening stays unilateral", async () => {
      await h.admin("setMaxTradeAmount", USDC(500));
      await h.admin("setApprovalThreshold", 3);
      expect(h.state().approvalThreshold).to.equal(3);
      await gov.pass({ setApprovalThreshold: [2] }, [a1, a2, a3]); // going back down needs all three now
      expect(h.state().approvalThreshold).to.equal(2);
    });

    it("the unilateral budget is spent, not reused", async () => {
      const paid = () => env.tokenBalance(env.ata(usdc, payee.publicKey));
      await h.payout(101, payee.publicKey, USDC(30));
      expect(paid()).to.equal(30_000_000n);
      expect(h.state().payoutThreshold.toString()).to.equal(USDC(20).toString());
      await h.payout(102, payee.publicKey, USDC(30)); // would fit the old per-payout cap; exceeds the remaining budget
      expect(paid()).to.equal(30_000_000n);
      expect(h.state().reserved.toString()).to.equal(USDC(30).toString());
      await h.cancelPayout(102);
      await h.admin("setPayoutThreshold", USDC(5)); // lowering is allowed alone
      expect(h.state().payoutThreshold.toString()).to.equal(USDC(5).toString());
    });

    it("an approved config proposal applies the change", async () => {
      const p = await gov.propose(a1, { setPayoutThreshold: [USDC(80)] });
      await gov.vote(a1, p);
      expect(await err(() => gov.execute(a1, p))).to.contain("InvalidProposalState"); // 1 of 2
      await gov.vote(a2, p);
      await gov.execute(a2, p);
      expect(gov.status(p)).to.equal("executed");
      expect(h.state().payoutThreshold.toString()).to.equal(USDC(80).toString());
      expect(await err(() => gov.execute(a2, p))).to.contain("InvalidProposalState");
    });

    it("config votes: outsiders, double votes and non-members are refused", async () => {
      const p = await gov.propose(a1, { setMaxTradeAmount: [USDC(900)] });
      expect(await err(() => gov.vote(outsider, p))).to.contain("NotAnApprover");
      await gov.vote(a1, p);
      expect(await err(() => gov.vote(a1, p))).to.match(/already in use|0x0/);
      expect(await err(() => gov.propose(outsider, { setMaxTradeAmount: [USDC(1)] }))).to.contain("NotAMember");
      await gov.close(a1, p);
      expect(gov.status(p)).to.equal("cancelled");
    });

    it("rejections that make the threshold unreachable reject the proposal", async () => {
      const p = await gov.propose(a1, { removeApprover: [a3.publicKey] });
      await gov.vote(a2, p, false);
      await gov.vote(a3, p, false);
      expect(gov.status(p)).to.equal("rejected");
      expect(await err(() => gov.execute(a1, p))).to.contain("InvalidProposalState");
    });

    it("another config change makes an in-flight config proposal stale", async () => {
      const p = await gov.propose(a1, { setMaxTradeAmount: [USDC(700)] });
      await gov.vote(a1, p);
      await h.admin("setApprovalThreshold", 3); // tightening bumps config_version
      expect(await err(() => gov.vote(a2, p))).to.contain("StaleConfiguration");
      await gov.pass({ setApprovalThreshold: [2] }, [a1, a2, a3]);
    });

    it("expired config proposals cannot execute; anyone may close them", async () => {
      const p = await gov.propose(a1, { setMaxTradeAmount: [USDC(600)] }, 60);
      await gov.vote(a1, p);
      await gov.vote(a2, p);
      expect(await err(() => gov.close(outsider, p))).to.contain("Unauthorized"); // not yet expired
      env.advance(61);
      expect(await err(() => gov.execute(a1, p))).to.contain("ProposalExpired");
      await gov.close(outsider, p);
      expect(gov.status(p)).to.equal("expired");
    });

    it("proposals are refused in bootstrap mode, where the authority configures directly", async () => {
      const solo = env.newWallet();
      fund(solo, USDC(10));
      const s2 = await initVault(env, solo, usdc);
      expect(await err(() => configGov(env, s2.vault).propose(solo, { setMaxTradeAmount: [USDC(1)] }))).to.contain("ThresholdNotConfigured");
    });
  });
});
