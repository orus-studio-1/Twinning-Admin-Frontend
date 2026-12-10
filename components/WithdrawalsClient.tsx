"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Search,
  Download,
  Phone,
  Calendar,
  Clock,
  Check,
  X,
  Copy,
  CheckCheck,
  Banknote,
  Landmark,
  Smartphone,
  Loader,
  AlertTriangle,
  ExternalLink,
  Hourglass,
  BadgeCheck,
  Ban,
} from "lucide-react";
import Avatar from "./Avatar";
import {
  startWithdrawalPayoutAction,
  markWithdrawalPaidAction,
  rejectWithdrawalAction,
} from "@/app/actions/admin";

type WithdrawalStatus = "pending" | "processing" | "completed" | "rejected" | "failed";

export interface WithdrawalData {
  id: string;
  user_id: string;
  amount_credits: string | number;
  amount_rupees: string | number;
  status: WithdrawalStatus;
  payout_method: "bank_transfer" | "upi";
  payout_details: { bankAccountNumber?: string; ifscCode?: string; upiId?: string } | null;
  payout_reference: string | null;
  admin_note: string | null;
  failure_reason: string | null;
  created_at: string;
  processing_started_at: string | null;
  processed_at: string | null;
  phone: string;
  is_blocked: boolean;
  is_deleted: boolean;
  profile_name: string | null;
  avatar: string | null;
  full_name: string | null;
  verification_status: "pending" | "approved" | "rejected" | null;
  is_active: boolean | null;
  earnings_balance: string | number | null;
  total_earnings: string | number | null;
  paid_calls: number;
  paid_out_before: string | number;
}

export type WithdrawalSummary = Partial<Record<WithdrawalStatus, { count: number; rupees: number }>>;

const STATUS_LABEL: Record<WithdrawalStatus, string> = {
  pending: "Requested",
  processing: "Processing",
  completed: "Paid",
  rejected: "Rejected",
  failed: "Failed",
};

const STATUS_STYLE: Record<WithdrawalStatus, string> = {
  pending: "text-amber-400 bg-amber-500/10 border-amber-500/20",
  processing: "text-sky-400 bg-sky-500/10 border-sky-500/20",
  completed: "text-emerald-400 bg-emerald-500/10 border-emerald-500/20",
  rejected: "text-rose-400 bg-rose-500/10 border-rose-500/20",
  failed: "text-rose-400 bg-rose-500/10 border-rose-500/20",
};

const REJECTION_TEMPLATES = [
  "Your bank account details could not be verified. Please check them and request again.",
  "Your UPI ID is invalid. Please check it and request again.",
  "The transfer to your account failed. Please check your payout details and request again.",
  "Your earnings are under review for unusual activity. Please contact support.",
];

const rupees = (value: string | number) =>
  `₹${Number(value).toLocaleString("en-IN", { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;

const coins = (value: string | number | null) =>
  Number(value ?? 0).toLocaleString("en-IN", { maximumFractionDigits: 2 });

/** Reasons an admin should look twice before paying */
const getWarnings = (w: WithdrawalData): string[] => {
  const warnings: string[] = [];
  if (w.is_deleted) warnings.push("Account deleted");
  if (w.is_blocked) warnings.push("User is blocked");
  if (w.verification_status && w.verification_status !== "approved") warnings.push(`Host is ${w.verification_status}`);
  if (w.is_active === false) warnings.push("Host account inactive");
  if (!w.paid_calls) warnings.push("No paid calls recorded");
  return warnings;
};

export default function WithdrawalsClient({
  initialData,
  initialSummary,
}: {
  initialData: WithdrawalData[];
  initialSummary: WithdrawalSummary;
}) {
  const [withdrawals, setWithdrawals] = useState<WithdrawalData[]>(initialData);
  const [statusFilter, setStatusFilter] = useState<"open" | WithdrawalStatus | "all">("open");
  const [searchQuery, setSearchQuery] = useState("");
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  // Read once on the client, so server and client render the same dates
  const [now, setNow] = useState<number | null>(null);
  const mounted = now !== null;

  // Dialogs
  const [payTarget, setPayTarget] = useState<WithdrawalData | null>(null);
  const [rejectTarget, setRejectTarget] = useState<WithdrawalData | null>(null);
  const [reference, setReference] = useState("");
  const [note, setNote] = useState("");
  const [reason, setReason] = useState("");
  const [dialogError, setDialogError] = useState<string | null>(null);

  useEffect(() => {
    setNow(Date.now());
  }, []);

  const formatDateTime = (iso: string | null) => {
    if (!mounted || !iso) return "";
    return new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
  };

  const waitingFor = (iso: string) => {
    if (now === null) return "";
    const hours = Math.floor((now - new Date(iso).getTime()) / 36e5);
    if (hours < 1) return "under an hour";
    if (hours < 48) return `${hours} h`;
    return `${Math.floor(hours / 24)} days`;
  };

  const copy = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(key);
      setTimeout(() => setCopied((current) => (current === key ? null : current)), 1500);
    } catch {
      alert("Could not copy. Please select and copy it manually.");
    }
  };

  const update = (id: string, patch: Partial<WithdrawalData>) =>
    setWithdrawals((prev) => prev.map((w) => (w.id === id ? { ...w, ...patch } : w)));

  // ─── Actions ───
  const handleStartPayout = async (w: WithdrawalData) => {
    setLoadingId(w.id);
    const result = await startWithdrawalPayoutAction(w.id);
    setLoadingId(null);
    if (result.success) {
      update(w.id, { status: "processing", processing_started_at: result.data?.processing_started_at ?? new Date().toISOString() });
    } else {
      alert(result.error);
    }
  };

  const openPay = (w: WithdrawalData) => {
    setPayTarget(w);
    setReference("");
    setNote("");
    setDialogError(null);
  };

  const openReject = (w: WithdrawalData) => {
    setRejectTarget(w);
    setReason("");
    setDialogError(null);
  };

  const confirmPaid = async () => {
    if (!payTarget) return;
    const ref = reference.trim();
    if (!/^[A-Za-z0-9\-_/]{6,100}$/.test(ref)) {
      setDialogError("Enter the UTR / transaction reference: 6 to 100 letters or digits, no spaces.");
      return;
    }
    setLoadingId(payTarget.id);
    const result = await markWithdrawalPaidAction(payTarget.id, ref, note.trim() || undefined);
    setLoadingId(null);
    if (result.success) {
      update(payTarget.id, {
        status: "completed",
        payout_reference: ref,
        admin_note: note.trim() || null,
        processed_at: result.data?.processed_at ?? new Date().toISOString(),
      });
      setPayTarget(null);
    } else {
      setDialogError(result.error ?? "Something went wrong. Please try again.");
    }
  };

  const confirmReject = async () => {
    if (!rejectTarget) return;
    if (!reason.trim()) {
      setDialogError("Enter a reason. The host will see it in the app.");
      return;
    }
    setLoadingId(rejectTarget.id);
    const result = await rejectWithdrawalAction(rejectTarget.id, reason.trim());
    setLoadingId(null);
    if (result.success) {
      update(rejectTarget.id, {
        status: "rejected",
        failure_reason: reason.trim(),
        processed_at: result.data?.processed_at ?? new Date().toISOString(),
        earnings_balance: result.data?.hostEarningsBalance ?? rejectTarget.earnings_balance,
      });
      setRejectTarget(null);
    } else {
      setDialogError(result.error ?? "Something went wrong. Please try again.");
    }
  };

  // ─── Filtering ───
  const searchLower = searchQuery.toLowerCase();
  const filtered = withdrawals.filter((w) => {
    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "open" ? w.status === "pending" || w.status === "processing" : w.status === statusFilter);
    const matchesSearch =
      !searchLower ||
      (w.full_name || "").toLowerCase().includes(searchLower) ||
      (w.profile_name || "").toLowerCase().includes(searchLower) ||
      (w.phone || "").includes(searchLower) ||
      (w.payout_reference || "").toLowerCase().includes(searchLower);
    return matchesStatus && matchesSearch;
  });

  // Open requests oldest first (pay in order); settled ones newest first
  const sorted = [...filtered].sort((a, b) => {
    const openA = a.status === "pending" || a.status === "processing";
    const openB = b.status === "pending" || b.status === "processing";
    if (openA !== openB) return openA ? -1 : 1;
    const diff = new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
    return openA ? diff : -diff;
  });

  // ─── Totals (from the live list, so they update after each action) ───
  const totals = (status: WithdrawalStatus) => {
    const rows = withdrawals.filter((w) => w.status === status);
    return { count: rows.length, rupees: rows.reduce((sum, w) => sum + Number(w.amount_rupees), 0) };
  };
  const requested = totals("pending");
  const processing = totals("processing");
  const paid = totals("completed");
  const rejected = totals("rejected");
  const listedAll = withdrawals.length >= 500 ? initialSummary : null;

  // ─── CSV of open requests, for paying several hosts from net banking ───
  const handleExportCSV = () => {
    const open = sorted.filter((w) => w.status === "pending" || w.status === "processing");
    const headers = ["Request ID", "Requested On", "Status", "Host Name", "Phone", "Amount (INR)", "Coins", "Method", "Bank Account", "IFSC", "UPI ID"];
    const rows = open.map((w) => [
      w.id,
      new Date(w.created_at).toISOString(),
      STATUS_LABEL[w.status],
      w.full_name || w.profile_name || "",
      w.phone,
      Number(w.amount_rupees).toFixed(2),
      Number(w.amount_credits).toFixed(2),
      w.payout_method === "upi" ? "UPI" : "Bank transfer",
      w.payout_details?.bankAccountNumber || "",
      w.payout_details?.ifscCode || "",
      w.payout_details?.upiId || "",
    ]);
    const csv = [headers, ...rows].map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    link.download = `Twining_Pending_Withdrawals_${new Date().toISOString().split("T")[0]}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const FILTERS: { key: typeof statusFilter; label: string }[] = [
    { key: "open", label: `To pay (${requested.count + processing.count})` },
    { key: "pending", label: "Requested" },
    { key: "processing", label: "Processing" },
    { key: "completed", label: "Paid" },
    { key: "rejected", label: "Rejected" },
    { key: "all", label: "All" },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-white font-heading">Manage Withdrawals</h1>
          <p className="text-white/45 text-sm mt-1">
            Pay hosts by bank transfer or UPI, then record the payment here with its UTR. Rejected requests return the coins to the host.
          </p>
        </div>
        <button
          onClick={handleExportCSV}
          disabled={requested.count + processing.count === 0}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#ff2a7f] hover:bg-[#e01b6c] text-white text-xs font-bold shadow-lg shadow-pink-500/10 transition-all duration-300 disabled:opacity-30"
        >
          <Download className="w-4 h-4" />
          Export Pending (CSV)
        </button>
      </div>

      {/* Totals */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={<Hourglass className="w-20 h-20" />} tone="text-amber-400" label="Requested" value={rupees(requested.rupees)} sub={`${requested.count} waiting to be paid`} />
        <StatCard icon={<Loader className="w-20 h-20" />} tone="text-sky-400" label="Processing" value={rupees(processing.rupees)} sub={`${processing.count} being paid now`} />
        <StatCard icon={<BadgeCheck className="w-20 h-20" />} tone="text-emerald-400" label="Paid Out" value={rupees(listedAll?.completed?.rupees ?? paid.rupees)} sub={`${listedAll?.completed?.count ?? paid.count} payments`} />
        <StatCard icon={<Ban className="w-20 h-20" />} tone="text-rose-400" label="Rejected" value={String(listedAll?.rejected?.count ?? rejected.count)} sub="Coins returned to hosts" />
      </div>

      {/* Filters */}
      <div className="glassmorphism p-5 rounded-3xl border border-white/5 flex flex-col lg:flex-row gap-4 lg:items-center">
        <div className="flex flex-wrap gap-2">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              onClick={() => setStatusFilter(f.key)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all duration-200 ${
                statusFilter === f.key
                  ? "bg-[#ff2a7f] border-[#ff2a7f] text-white"
                  : "bg-white/3 border-white/5 text-white/60 hover:text-white hover:bg-white/5"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
          <input
            type="text"
            placeholder="Search by host name, phone or UTR..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-11 pr-4 py-2.5 rounded-xl bg-white/3 border border-white/5 text-white placeholder-white/30 text-sm focus:outline-none focus:border-[#ff2a7f]/45 focus:ring-1 focus:ring-[#ff2a7f]/20 transition-all duration-200"
          />
        </div>
      </div>

      {/* Requests */}
      <div className="space-y-4">
        {sorted.map((w) => {
          const isOpen = w.status === "pending" || w.status === "processing";
          const warnings = isOpen ? getWarnings(w) : [];
          const name = w.full_name || w.profile_name || "Unknown host";
          const details = w.payout_details || {};
          return (
            <div
              key={w.id}
              className={`glassmorphism p-5 rounded-3xl border transition-all duration-300 space-y-4 ${
                w.status === "processing" ? "border-sky-500/25" : isOpen ? "border-amber-500/20" : "border-white/5"
              }`}
            >
              <div className="flex flex-col xl:flex-row xl:items-start justify-between gap-5">
                {/* Host */}
                <div className="flex items-start gap-4 min-w-0 flex-1">
                  <Avatar src={w.avatar} name={name} className="w-14 h-14 rounded-2xl border-2 border-white/10 shrink-0" />
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h4 className="text-white font-bold text-base truncate">{name}</h4>
                      <span className={`text-[9px] font-extrabold border px-1.5 py-0.5 rounded-md uppercase tracking-wider ${STATUS_STYLE[w.status]}`}>
                        {STATUS_LABEL[w.status]}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-white/45">
                      <span className="flex items-center gap-1"><Phone className="w-3.5 h-3.5 text-white/30" />{w.phone}</span>
                      <span className="flex items-center gap-1"><Calendar className="w-3.5 h-3.5 text-white/30" />Requested {formatDateTime(w.created_at)}</span>
                      {isOpen && (
                        <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5 text-white/30" />Waiting {waitingFor(w.created_at)}</span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-white/35 pt-0.5">
                      <span>{w.paid_calls} paid calls</span>
                      <span>Earned {coins(w.total_earnings)} coins</span>
                      <span>Paid before {rupees(Number(w.paid_out_before) / 4)}</span>
                      <Link href={`/admin/users/${w.user_id}`} className="flex items-center gap-1 text-white/50 hover:text-white">
                        <ExternalLink className="w-3 h-3" /> Audit user
                      </Link>
                    </div>
                  </div>
                </div>

                {/* Amount */}
                <div className="text-left xl:text-right shrink-0">
                  <p className="text-[9px] text-white/30 font-semibold uppercase tracking-wider">Amount to pay</p>
                  <h3 className="text-2xl font-black text-white font-heading">{rupees(w.amount_rupees)}</h3>
                  <p className="text-[11px] text-white/40">{coins(w.amount_credits)} coins</p>
                </div>
              </div>

              {/* Payout details */}
              <div className="p-4 rounded-2xl bg-white/3 border border-white/5 grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="flex items-center gap-2 text-xs text-white/60">
                  {w.payout_method === "upi" ? <Smartphone className="w-4 h-4 text-[#ff2a7f]" /> : <Landmark className="w-4 h-4 text-[#ff2a7f]" />}
                  <span className="font-bold text-white">{w.payout_method === "upi" ? "UPI" : "Bank transfer"}</span>
                </div>
                {w.payout_method === "upi" ? (
                  <CopyField label="UPI ID" value={details.upiId} copyKey={`${w.id}-upi`} copied={copied} onCopy={copy} />
                ) : (
                  <>
                    <CopyField label="Account number" value={details.bankAccountNumber} copyKey={`${w.id}-acc`} copied={copied} onCopy={copy} />
                    <CopyField label="IFSC" value={details.ifscCode} copyKey={`${w.id}-ifsc`} copied={copied} onCopy={copy} />
                  </>
                )}
              </div>

              {warnings.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 text-[11px] text-amber-300">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span className="font-bold">Check before paying:</span>
                  {warnings.map((text) => (
                    <span key={text} className="px-2 py-0.5 rounded-md bg-amber-500/10 border border-amber-500/20">{text}</span>
                  ))}
                </div>
              )}

              {/* Outcome / actions */}
              {w.status === "completed" && (
                <div className="text-xs text-emerald-300 bg-emerald-500/5 border border-emerald-500/15 rounded-xl p-3 space-y-0.5">
                  <p><span className="font-bold">Paid</span> on {formatDateTime(w.processed_at)} · UTR <code className="font-mono text-emerald-200">{w.payout_reference}</code></p>
                  {w.admin_note && <p className="text-emerald-300/70">Note: {w.admin_note}</p>}
                </div>
              )}
              {(w.status === "rejected" || w.status === "failed") && (
                <div className="text-xs text-rose-300 bg-rose-500/5 border border-rose-500/15 rounded-xl p-3">
                  <span className="font-bold">Rejected</span> on {formatDateTime(w.processed_at)} · coins returned · Reason shown to host: {w.failure_reason}
                </div>
              )}
              {isOpen && (
                <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
                  <button
                    onClick={() => openReject(w)}
                    disabled={loadingId === w.id}
                    className="flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-rose-950/30 hover:bg-rose-950/50 border border-rose-500/20 text-rose-400 text-xs font-bold transition-all duration-200 disabled:opacity-30"
                  >
                    <X className="w-3.5 h-3.5" /> Reject
                  </button>
                  {w.status === "pending" ? (
                    <button
                      onClick={() => handleStartPayout(w)}
                      disabled={loadingId === w.id}
                      className="flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-black text-xs font-bold transition-all duration-200 disabled:opacity-30"
                    >
                      <Banknote className="w-3.5 h-3.5" /> Start Payout
                    </button>
                  ) : (
                    <button
                      onClick={() => openPay(w)}
                      disabled={loadingId === w.id}
                      className="flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-black text-xs font-bold transition-all duration-200 disabled:opacity-30"
                    >
                      <Check className="w-3.5 h-3.5" /> Mark as Paid
                    </button>
                  )}
                </div>
              )}
              {w.status === "processing" && (
                <p className="text-[11px] text-sky-300/80 text-right">
                  Payout started {formatDateTime(w.processing_started_at)}. Send {rupees(w.amount_rupees)} to the details above, then mark it as paid.
                </p>
              )}
            </div>
          );
        })}

        {sorted.length === 0 && (
          <div className="glassmorphism p-16 rounded-3xl border border-white/5 text-center text-white/30 italic">
            {statusFilter === "open" ? "No withdrawals waiting to be paid" : "No withdrawals match these filters"}
          </div>
        )}
      </div>

      {/* Mark as Paid dialog */}
      {payTarget && (
        <Dialog title="Record payment" onClose={() => setPayTarget(null)}>
          <p className="text-xs text-white/50">
            Only mark this as paid after {rupees(payTarget.amount_rupees)} has reached{" "}
            <span className="text-white font-bold">{payTarget.full_name || payTarget.profile_name}</span>. The host will see it as Paid.
          </p>
          <div className="p-3 rounded-xl bg-white/3 border border-white/5 text-xs text-white/70 font-mono space-y-0.5">
            {payTarget.payout_method === "upi" ? (
              <p>UPI: {payTarget.payout_details?.upiId}</p>
            ) : (
              <>
                <p>A/C: {payTarget.payout_details?.bankAccountNumber}</p>
                <p>IFSC: {payTarget.payout_details?.ifscCode}</p>
              </>
            )}
          </div>
          <label className="block text-xs font-semibold text-white/60">UTR / transaction reference *</label>
          <input
            value={reference}
            onChange={(e) => setReference(e.target.value.replace(/\s/g, ""))}
            placeholder="e.g. 412345678901"
            maxLength={100}
            className="w-full px-4 py-2.5 rounded-xl bg-white/3 border border-white/10 text-white placeholder-white/30 text-sm font-mono focus:outline-none focus:border-[#ff2a7f]/45"
          />
          <label className="block text-xs font-semibold text-white/60">Note (optional, admins only)</label>
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="e.g. IMPS from HDFC current account"
            maxLength={500}
            className="w-full px-4 py-2.5 rounded-xl bg-white/3 border border-white/10 text-white placeholder-white/30 text-sm focus:outline-none focus:border-[#ff2a7f]/45"
          />
          {dialogError && <p className="text-xs text-rose-400">{dialogError}</p>}
          <div className="flex justify-end gap-2 pt-2">
            <button onClick={() => setPayTarget(null)} className="px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-white text-xs font-bold border border-white/5">
              Cancel
            </button>
            <button
              onClick={confirmPaid}
              disabled={loadingId === payTarget.id}
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-black text-xs font-bold disabled:opacity-30"
            >
              <Check className="w-3.5 h-3.5" /> Confirm Paid
            </button>
          </div>
        </Dialog>
      )}

      {/* Reject dialog */}
      {rejectTarget && (
        <Dialog title="Reject withdrawal" onClose={() => setRejectTarget(null)}>
          <p className="text-xs text-white/50">
            {coins(rejectTarget.amount_credits)} coins go back to{" "}
            <span className="text-white font-bold">{rejectTarget.full_name || rejectTarget.profile_name}</span>, who can request again.
            They will see this reason in the app.
          </p>
          <div className="flex flex-wrap gap-2">
            {REJECTION_TEMPLATES.map((template) => (
              <button
                key={template}
                onClick={() => setReason(template)}
                className={`text-[11px] text-left px-3 py-1.5 rounded-xl border transition-all duration-200 ${
                  reason === template ? "border-[#ff2a7f] bg-[#ff2a7f]/10 text-[#ff2a7f]" : "border-white/10 bg-white/3 text-white/60 hover:text-white"
                }`}
              >
                {template}
              </button>
            ))}
          </div>
          <textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            maxLength={500}
            rows={3}
            placeholder="Reason shown to the host..."
            className="w-full px-4 py-3 rounded-xl bg-white/3 border border-white/10 text-white placeholder-white/30 text-sm focus:outline-none focus:border-[#ff2a7f]/45"
          />
          {dialogError && <p className="text-xs text-rose-400">{dialogError}</p>}
          <div className="flex justify-end gap-2 pt-2">
            <button onClick={() => setRejectTarget(null)} className="px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-white text-xs font-bold border border-white/5">
              Cancel
            </button>
            <button
              onClick={confirmReject}
              disabled={loadingId === rejectTarget.id || !reason.trim()}
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold disabled:opacity-30"
            >
              <X className="w-3.5 h-3.5" /> Reject & Return Coins
            </button>
          </div>
        </Dialog>
      )}
    </div>
  );
}

function StatCard({ icon, tone, label, value, sub }: { icon: React.ReactNode; tone: string; label: string; value: string; sub: string }) {
  return (
    <div className="glassmorphism p-5 rounded-3xl border border-white/5 relative overflow-hidden group">
      <div className={`absolute top-0 right-0 p-4 opacity-5 group-hover:scale-110 transition-transform duration-300 ${tone}`}>{icon}</div>
      <p className="text-xs font-semibold text-white/45 uppercase tracking-wider">{label}</p>
      <h3 className={`text-2xl font-bold mt-2 font-heading ${tone}`}>{value}</h3>
      <p className="text-white/30 text-[10px] mt-1">{sub}</p>
    </div>
  );
}

function CopyField({
  label,
  value,
  copyKey,
  copied,
  onCopy,
}: {
  label: string;
  value?: string;
  copyKey: string;
  copied: string | null;
  onCopy: (key: string, value: string) => void;
}) {
  return (
    <div className="min-w-0">
      <p className="text-[10px] text-white/35 font-semibold uppercase tracking-wider">{label}</p>
      <div className="flex items-center gap-2 mt-0.5">
        <code className="text-sm text-white font-mono break-all">{value || "Not provided"}</code>
        {value && (
          <button
            onClick={() => onCopy(copyKey, value)}
            className="text-white/40 hover:text-white transition-colors shrink-0"
            aria-label={`Copy ${label}`}
          >
            {copied === copyKey ? <CheckCheck className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
          </button>
        )}
      </div>
    </div>
  );
}

function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4" onClick={onClose}>
      <div
        className="glassmorphism bg-[#0f0f10] w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-3xl border border-white/10 p-6 space-y-4"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-white font-heading">{title}</h2>
          <button onClick={onClose} className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-white/60 hover:text-white" aria-label="Close">
            <X className="w-4 h-4" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
