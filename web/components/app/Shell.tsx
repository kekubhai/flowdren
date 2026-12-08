"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { PublicKey } from "@solana/web3.js";
import { useWallet } from "@solana/wallet-adapter-react";
import { WalletMultiButton } from "@solana/wallet-adapter-react-ui";
import { CLUSTER, FLOWDREN_PROGRAM_ID } from "../../lib/config";
import { short } from "../../lib/format";
import { useTreasury } from "./treasury";
import { TxTray } from "./tx";
import { Addr } from "./ui";
import { BrandLogo } from "../BrandLogo";

const NAV = [
  ["01", "Overview", "/app"],
  ["02", "Treasury", "/app/treasury"],
  ["03", "Prediction Markets", "/app/markets"],
  ["04", "Trade Proposals", "/app/proposals"],
  ["05", "Approvals", "/app/approvals"],
  ["06", "Portfolio", "/app/portfolio"],
  ["07", "Activity", "/app/activity"],
  ["08", "Settings", "/app/settings"],
] as const;

function TreasurySelector() {
  const { vault, setVault, memberVaults, notFound, snapshot } = useTreasury();
  const [text, setText] = useState("");
  useEffect(() => setText(vault?.toBase58() ?? ""), [vault]);
  const apply = () => {
    try {
      setVault(text.trim() ? new PublicKey(text.trim()) : null);
    } catch {
      alert("Not a valid address");
    }
  };
  return (
    <div className="selector">
      <label htmlFor="vault-input">Treasury</label>
      <div className="selector-row">
        <input
          id="vault-input"
          className="mono"
          value={text}
          placeholder="Vault address"
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && apply()}
        />
        <button onClick={apply}>Load</button>
      </div>
      {memberVaults.length > 0 && (
        <div className="selector-list">
          {memberVaults.map((v) => (
            <button key={v.toBase58()} className={vault?.equals(v) ? "on" : ""} onClick={() => setVault(v)}>
              {short(v)}
            </button>
          ))}
        </div>
      )}
      {vault && notFound && <small className="warn">No Flowdren treasury at this address on {CLUSTER}.</small>}
      {snapshot && <small>Authority <Addr k={snapshot.state.authority} /></small>}
    </div>
  );
}

export default function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const { networkOk, role } = useTreasury();
  const { publicKey } = useWallet();
  return (
    <div className="shell">
      <aside className="side">
        <div className="brand-wrap">
          <BrandLogo href="/" subtitle="APP" compact />
        </div>
        <nav aria-label="Treasury navigation">
          {NAV.map(([idx, label, href]) => (
            <Link key={href} href={href} className={path === href ? "on" : ""}>
              <span className="nav-idx">{idx}.</span>
              <span>{label}</span>
            </Link>
          ))}
        </nav>
        <TreasurySelector />
        <div className="side-foot">
          <span>Program</span>
          <Addr k={FLOWDREN_PROGRAM_ID} />
        </div>
      </aside>
      <div className="main">
        <header className="top">
          <span className={`net ${networkOk === false ? "bad" : ""}`}>
            <i /> {CLUSTER === "mainnet-beta" ? "MAINNET" : CLUSTER === "devnet" ? "DEVNET" : "LOCALNET"}
            {networkOk === false && " · RPC MISMATCH"}
          </span>
          {publicKey && (
            <span className="role">
              {role.authority ? "Authority" : role.approver ? "Approver" : role.member ? "Member" : "Not a member"}
            </span>
          )}
          <WalletMultiButton />
        </header>
        {CLUSTER !== "mainnet-beta" && (
          <p className="netnote">
            {CLUSTER === "devnet" ? "Devnet" : "Local"} test network: tokens have no value. Make sure your wallet is set to the same network.
          </p>
        )}
        <main className="content">{children}</main>
      </div>
      <TxTray />
    </div>
  );
}
