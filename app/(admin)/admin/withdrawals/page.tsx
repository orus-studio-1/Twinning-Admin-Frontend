import React from "react";
import WithdrawalsClient, { WithdrawalData, WithdrawalSummary } from "@/components/WithdrawalsClient";

export const revalidate = 0; // Disable static caching

export default async function AdminWithdrawalsPage() {
  const backendUrl = process.env.BACKEND_API_URL || "http://localhost:9000";
  const apiKey = process.env.ADMIN_API_KEY || "";

  let withdrawals: WithdrawalData[] | null = null;
  let summary: WithdrawalSummary = {};
  let errorMsg = null;

  try {
    const res = await fetch(`${backendUrl}/admin/withdrawals`, {
      headers: {
        "x-admin-key": apiKey,
      },
      next: { revalidate: 0 },
    });

    if (res.ok) {
      const json = await res.json();
      if (json.success) {
        withdrawals = json.data.withdrawals;
        summary = json.data.summary;
      } else {
        errorMsg = json.message || "Failed to load withdrawal requests.";
      }
    } else {
      errorMsg = `Server returned status ${res.status}`;
    }
  } catch (error) {
    errorMsg = error instanceof Error ? error.message : "Failed to connect to backend database.";
  }

  // No demo data here: sample payout rows could be mistaken for real ones and paid
  if (!withdrawals) {
    return (
      <div className="p-5 rounded-2xl bg-rose-500/10 border border-rose-500/25 text-rose-300 text-sm space-y-1">
        <span className="font-bold block">⚠️ Could not load withdrawal requests</span>
        <p className="text-xs text-rose-300/85 leading-relaxed">
          The panel could not reach the backend at <code className="bg-black/40 px-1 rounded font-mono">{backendUrl}</code>.
          Do not pay any host until this page loads. Error: {errorMsg}
        </p>
      </div>
    );
  }

  return <WithdrawalsClient initialData={withdrawals} initialSummary={summary} />;
}
