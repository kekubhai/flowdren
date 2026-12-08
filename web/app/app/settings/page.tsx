"use client";
import { useEffect, useState } from "react";
import { BN } from "@coral-xyz/anchor";
import { PublicKey } from "@solana/web3.js";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { useTreasury } from "../../../components/app/treasury";
import { useTx } from "../../../components/app/tx";
import { RequireTreasury } from "../../../components/app/common";
import { Addr, Badge, PageHead, Panel, Progress } from "../../../components/app/ui";
import {
  ConfigChange,
  ConfigProposal,
  Vote,
  isGoverned,
  isUnilateral,
  ixApplyDirect,
  ixCloseConfig,
  ixCreateConfigProposal,
  ixExecuteConfig,
  ixVoteConfig,
  loadVotes,
} from "../../../lib/flowdren";
import { parseUsdc, relative, short, usdc, variant, when } from "../../../lib/format";

export default function SettingsPage() {
  return (
    <>
      <PageHead
        title="Settings"
        sub="Governance configuration, enforced by the Flowdren program. Once governance is on, the authority can only tighten it alone; loosening it needs the approvers."
      />
      <RequireTreasury>
        <Config />
      </RequireTreasury>
    </>
  );
}

const MAX_U64 = new BN("18446744073709551615");
const PROPOSAL_TTL = 3 * 24 * 3600;

function limit(v: BN) {
  return v.eq(MAX_U64) ? "no limit" : `${usdc(v)} USDC`;
}

function describeChange(c: ConfigChange): string {
  if ("addApprover" in c) return `Add approver ${short(c.addApprover[0])}`;
  if ("removeApprover" in c) return `Remove approver ${short(c.removeApprover[0])}`;
  if ("setApprovalThreshold" in c) return `Set approval threshold to ${c.setApprovalThreshold[0]}`;
  if ("setPayoutThreshold" in c) return `Set authority's unilateral budget to ${limit(c.setPayoutThreshold[0])}`;
  return `Set per-trade limit to ${limit(c.setMaxTradeAmount[0])}`;
}

function Config() {
  const { publicKey } = useWallet();
  const { vault, snapshot: s, program, role, refresh } = useTreasury();
  const { send, busy } = useTx();
  const [newApprover, setNewApprover] = useState("");
  const [threshold, setThreshold] = useState("");
  const [maxTrade, setMaxTrade] = useState("");
  const [payout, setPayout] = useState("");
  if (!s || !vault) return null;
  const st = s.state;
  const governed = isGoverned(st);
  const approvers = st.approvers.slice(0, st.approverCount);

  /** Direct when the program allows it for this wallet; otherwise a config proposal. */
  const path = (change: ConfigChange): "apply" | "propose" | null => {
    if (role.authority && isUnilateral(st, change)) return "apply";
    if (governed && role.member) return "propose";
    return null;
  };
  const submit = async (change: ConfigChange) => {
    if (!publicKey) return false;
    const how = path(change);
    if (!how) return false;
    const ix =
      how === "apply"
        ? await ixApplyDirect(program, publicKey, change)
        : await ixCreateConfigProposal(program, publicKey, vault, st.proposalCount, change, PROPOSAL_TTL);
    const ok = await send(how === "apply" ? describeChange(change) : `Propose: ${describeChange(change)}`, [ix]);
    if (ok) await refresh();
    return !!ok;
  };
  const label = (change: ConfigChange | null) => (change && path(change) === "propose" ? "Propose" : "Apply");
  const parseKey = (t: string) => {
    try {
      return new PublicKey(t.trim());
    } catch {
      return null;
    }
  };

  const addKey = parseKey(newApprover);
  const addChange: ConfigChange | null = addKey ? { addApprover: { 0: addKey } } : null;
  const thChange: ConfigChange | null = /^\d+$/.test(threshold) ? { setApprovalThreshold: { 0: Number(threshold) } } : null;
  const mtAmt = parseUsdc(maxTrade);
  const mtChange: ConfigChange | null = mtAmt ? { setMaxTradeAmount: { 0: mtAmt } } : null;
  const poAmt = parseUsdc(payout);
  const poChange: ConfigChange | null = poAmt ? { setPayoutThreshold: { 0: poAmt } } : null;
  const canEdit = role.authority || (governed && role.member);

  return (
    <>
      <Panel title="Governance">
        <table className="ledger">
          <tbody>
            <tr>
              <td>Mode</td>
              <td className="num">
                {governed ? (
                  <Badge kind="ok">governed · loosening needs {st.approvalThreshold} approvals</Badge>
                ) : (
                  <Badge kind="warn">bootstrap · authority acts alone</Badge>
                )}
              </td>
            </tr>
            <tr><td>Authority</td><td className="num"><Addr k={st.authority} /></td></tr>
            <tr><td>Approval threshold</td><td className="num">{st.approvalThreshold} of {st.approverCount}</td></tr>
            <tr><td>Per-trade limit</td><td className="num">{limit(st.maxTradeAmount)}</td></tr>
            <tr><td>Authority unilateral budget (remaining)</td><td className="num">{usdc(st.payoutThreshold)} USDC</td></tr>
            <tr><td>Configuration version</td><td className="num">v{st.configVersion}</td></tr>
          </tbody>
        </table>
        {!governed && (
          <p className="warn small">
            Bootstrap mode: until an approval threshold is set, the authority controls the treasury alone. Add approvers and set a threshold to turn governance on.
          </p>
        )}
        <h3>Approvers</h3>
        <ul className="rows">
          {approvers.map((a) => {
            const change: ConfigChange = { removeApprover: { 0: a } };
            return (
              <li key={a.toBase58()}>
                <Addr k={a} label={a.toBase58()} />
                {path(change) && (
                  <button className="link" disabled={busy} onClick={() => submit(change)}>
                    {path(change) === "propose" ? "Propose removal" : "Remove"}
                  </button>
                )}
              </li>
            );
          })}
          {!approvers.length && <li className="muted">No approvers: trading is disabled until approvers and a threshold are set.</li>}
        </ul>
        <p className="muted small">
          Changing approvers or the threshold bumps the configuration version. Votes on open proposals made under the old configuration stop counting.
          The unilateral budget is spent as the authority pays out or streams alone; it does not refill.
        </p>
      </Panel>

      {canEdit ? (
        <Panel title={governed ? "Change configuration" : "Authority actions"}>
          <div className="form">
            <label>
              Add approver
              <input className="mono" value={newApprover} onChange={(e) => setNewApprover(e.target.value)} placeholder="Wallet address" />
            </label>
            <button disabled={busy || !addChange || !path(addChange)} onClick={() => addChange && submit(addChange).then((ok) => ok && setNewApprover(""))}>
              {label(addChange)}
            </button>
            <label>
              Approval threshold
              <input inputMode="numeric" value={threshold} onChange={(e) => setThreshold(e.target.value)} placeholder={`1–${st.approverCount}`} />
            </label>
            <button disabled={busy || !thChange || !path(thChange)} onClick={() => thChange && submit(thChange)}>{label(thChange)}</button>
            <label>
              Per-trade limit (USDC)
              <input inputMode="decimal" value={maxTrade} onChange={(e) => setMaxTrade(e.target.value)} />
            </label>
            <button disabled={busy || !mtChange || !path(mtChange)} onClick={() => mtChange && submit(mtChange)}>{label(mtChange)}</button>
            <label>
              Authority unilateral budget (USDC)
              <input inputMode="decimal" value={payout} onChange={(e) => setPayout(e.target.value)} />
            </label>
            <button disabled={busy || !poChange || !path(poChange)} onClick={() => poChange && submit(poChange)}>{label(poChange)}</button>
          </div>
          <p className="muted small">
            {governed
              ? "Raising the threshold or lowering a limit applies immediately for the authority. Anything that loosens control becomes a proposal the approvers vote on."
              : "In bootstrap mode the authority applies every change directly. For real funds, make the authority itself a multisig."}
          </p>
        </Panel>
      ) : (
        <p className="muted">{publicKey ? "The connected wallet is not a member of this treasury." : "Connect a member wallet to change settings."}</p>
      )}

      <Panel title="Config proposals">
        {s.configProposals.length ? (
          s.configProposals.map((p) => <ConfigCard key={p.publicKey.toBase58()} p={p} />)
        ) : (
          <p className="muted">No config proposals yet.</p>
        )}
      </Panel>
    </>
  );
}

function ConfigCard({ p }: { p: ConfigProposal }) {
  const { connection } = useConnection();
  const { publicKey } = useWallet();
  const { vault, snapshot: s, program, role, refresh } = useTreasury();
  const { send, busy } = useTx();
  const [votes, setVotes] = useState<Vote[] | null>(null);
  const a = p.account;
  useEffect(() => {
    loadVotes(connection, p.publicKey).then(setVotes).catch(() => setVotes([]));
  }, [connection, p.publicKey, a.approvals, a.rejections]);
  if (!s || !vault) return null;

  const status = variant(a.status);
  const open = status === "pending" || status === "approved";
  const expired = open && a.expiresAt.toNumber() <= Date.now() / 1000;
  const stale = open && a.configVersion !== s.state.configVersion;
  const myVote = votes?.find((v) => publicKey && v.account.approver.equals(publicKey));
  const run = async (label: string, ix: Promise<any>) => {
    if (await send(label, [await ix])) await refresh();
  };
  const id = a.proposalId.toString();

  return (
    <article className="proposal">
      <header>
        <div>
          <span className="pid">#{id}</span>
          <strong>{describeChange(a.change as ConfigChange)}</strong>
        </div>
        <Badge kind={expired ? "muted" : status === "executed" ? "ok" : status === "rejected" || status === "cancelled" ? "muted" : "info"}>
          {expired ? "expired" : status}
        </Badge>
      </header>
      <dl>
        <div><dt>Approvals</dt><dd><Progress value={a.approvals} max={a.requiredApprovals} /> {a.rejections > 0 && <small>· {a.rejections} reject</small>}</dd></div>
        <div><dt>{open ? "Expires" : "Created"}</dt><dd title={when((open ? a.expiresAt : a.createdAt).toNumber())}>{relative((open ? a.expiresAt : a.createdAt).toNumber())}</dd></div>
        <div><dt>Proposer</dt><dd><Addr k={a.proposer} /></dd></div>
      </dl>
      {stale && <p className="warn small">The configuration changed after this proposal was created, so its votes no longer count. Close it and propose again.</p>}
      {votes && votes.length > 0 && (
        <p className="votes small">
          {votes.map((v) => (
            <span key={v.publicKey.toBase58()} className={v.account.approve ? "yes" : "no"}>
              {v.account.approve ? "✓" : "✗"} <Addr k={v.account.approver} />
            </span>
          ))}
        </p>
      )}
      <div className="actions">
        {publicKey && role.approver && status === "pending" && !expired && !stale && !myVote && (
          <>
            <button className="primary" disabled={busy} onClick={() => run(`Approve config #${id}`, ixVoteConfig(program, publicKey, vault, p.publicKey, true))}>Approve</button>
            <button disabled={busy} onClick={() => run(`Reject config #${id}`, ixVoteConfig(program, publicKey, vault, p.publicKey, false))}>Reject</button>
          </>
        )}
        {myVote && <small className="muted">You voted {myVote.account.approve ? "to approve" : "to reject"}.</small>}
        {publicKey && role.member && status === "approved" && !expired && !stale && (
          <button className="primary" disabled={busy} onClick={() => run(`Apply config #${id}`, ixExecuteConfig(program, publicKey, vault, p.publicKey))}>Apply change</button>
        )}
        {publicKey && open && (expired || a.proposer.equals(publicKey) || role.authority) && (
          <button className="link" disabled={busy} onClick={() => run(`Close config #${id}`, ixCloseConfig(program, publicKey, vault, p.publicKey))}>
            {expired ? "Mark expired" : "Cancel"}
          </button>
        )}
      </div>
    </article>
  );
}
