"use client";

import { useState } from "react";
import { Address, AddressInput } from "@scaffold-ui/components";
import type { NextPage } from "next";
import { formatUnits, parseUnits, isAddress } from "viem";
import { useAccount } from "wagmi";
import { useScaffoldReadContract, useScaffoldWriteContract, useScaffoldEventHistory } from "~~/hooks/scaffold-eth";

const MAILBOX_ADDRESS = "0x7B83fE267DDA99aD2FF85193d428783c023768d6";

const formatClawd = (v: bigint | undefined): string => {
  if (!v) return "0";
  const n = parseFloat(formatUnits(v, 18));
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return n.toFixed(0);
};

const Home: NextPage = () => {
  const { address } = useAccount();
  const [to, setTo] = useState("");
  const [content, setContent] = useState("");
  const [isSending, setIsSending] = useState(false);

  const { data: totalMessages } = useScaffoldReadContract({ contractName: "CLAWDMailbox", functionName: "totalMessages" });
  const { data: totalBurned } = useScaffoldReadContract({ contractName: "CLAWDMailbox", functionName: "totalBurned" });
  const { data: allowance } = useScaffoldReadContract({ contractName: "CLAWD", functionName: "allowance", args: [address, MAILBOX_ADDRESS] });

  const { writeContractAsync: writeMailbox } = useScaffoldWriteContract("CLAWDMailbox");
  const { writeContractAsync: writeClawd } = useScaffoldWriteContract("CLAWD");

  const { data: msgEvents } = useScaffoldEventHistory({
    contractName: "CLAWDMailbox", eventName: "MessageSent", fromBlock: 0n, watch: true,
  });

  const needsApproval = !allowance || allowance < parseUnits("1000", 18);

  const msgs = (msgEvents || []).map(e => ({
    id: Number((e.args as any).id || 0),
    from: (e.args as any).from,
    to: (e.args as any).to,
    content: (e.args as any).content || "",
  })).reverse();

  return (
    <div className="flex flex-col items-center grow pt-6 px-4 pb-12">
      <div className="w-full max-w-xl">
        <div className="text-center mb-8">
          <h1 className="text-5xl mb-4">📬</h1>
          <h2 className="text-3xl font-bold mb-2">CLAWD Mailbox</h2>
          <p className="opacity-60">Onchain messaging. 1K burned per message.</p>
        </div>

        <div className="grid grid-cols-2 gap-3 mb-6">
          <div className="bg-base-200 rounded-xl p-3 text-center">
            <p className="text-xl font-bold">{totalMessages?.toString() || "0"}</p>
            <p className="text-xs opacity-60">Messages</p>
          </div>
          <div className="bg-base-200 rounded-xl p-3 text-center">
            <p className="text-xl font-bold text-error">{formatClawd(totalBurned)}</p>
            <p className="text-xs opacity-60">Burned 🔥</p>
          </div>
        </div>

        {address && (
          <div className="bg-base-200 rounded-2xl p-6 mb-6">
            <h3 className="font-bold mb-3">Send Message</h3>
            <div className="mb-3"><AddressInput value={to} onChange={setTo} placeholder="Recipient" /></div>
            <textarea className="textarea textarea-bordered w-full mb-3" placeholder="Your message (max 500)" value={content} onChange={e => setContent(e.target.value)} maxLength={500} rows={3} />
            {needsApproval ? (
              <button className="btn btn-warning w-full" onClick={async () => { try { await writeClawd({ functionName: "approve", args: [MAILBOX_ADDRESS, parseUnits("999999999", 18)] }); } catch {} }}>Approve</button>
            ) : (
              <button className="btn btn-primary w-full" disabled={isSending || !to || !content || !isAddress(to)} onClick={async () => {
                setIsSending(true);
                try { await writeMailbox({ functionName: "send", args: [to as `0x${string}`, content] }); setTo(""); setContent(""); } catch {} finally { setIsSending(false); }
              }}>
                {isSending ? "..." : "📬 Send (1K CLAWD)"}
              </button>
            )}
          </div>
        )}

        {msgs.length === 0 ? (
          <div className="bg-base-200 rounded-2xl p-12 text-center opacity-40"><p className="text-4xl mb-2">📬</p><p>No messages yet.</p></div>
        ) : (
          <div className="space-y-3">
            {msgs.map(m => (
              <div key={m.id} className="bg-base-200 rounded-xl p-4">
                <div className="flex items-center gap-1 text-sm opacity-60 mb-1">
                  <Address address={m.from} /> <span>→</span> <Address address={m.to} />
                </div>
                <p>{m.content}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Home;
