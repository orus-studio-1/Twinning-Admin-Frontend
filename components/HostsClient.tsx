"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { 
  Search, 
  UserCheck, 
  UserX, 
  Download, 
  MapPin, 
  Phone, 
  DollarSign, 
  Calendar, 
  ArrowUpDown, 
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  ShieldAlert,
  Users,
  Percent,
  Check,
  X,
  CreditCard,
  Eye,
  EyeOff,
  FileSearch,
  Clock,
  Landmark,
  Smartphone,
  User
} from "lucide-react";
import Avatar from "./Avatar";
import { verifyHostAction, toggleBlockUserAction, approvePayoutChangeAction, rejectPayoutChangeAction } from "@/app/actions/admin";

type HostReviewStatus = "pending" | "approved" | "rejected";

// Older backends only had is_verified; treat that as approved/pending
const getReviewStatus = (host: HostClientData): HostReviewStatus =>
  host.verification_status ?? (host.is_verified ? "approved" : "pending");

const CREDITS_PER_RUPEE = 4;

const REJECTION_TEMPLATES = [
  "The name on your application does not match your Aadhaar details.",
  "Your Aadhaar number could not be verified.",
  "Your bank account or UPI details could not be verified.",
  "Your profile does not meet our host guidelines.",
];

export interface HostClientData {
  id: string; // user_id
  phone: string;
  created_at: string;
  is_blocked: boolean;
  name: string | null;
  avatar: string | null;
  gender: string | null;
  location: string | null;
  language: string | null;
  balance: string | number | null;
  // Host employee specific details
  host_id: string;
  full_name: string;
  date_of_birth: string;
  aadhar_number: string;
  bank_account_number: string | null;
  ifsc_code: string | null;
  upi_id: string | null;
  bio: string | null;
  earning_rate_percent: string | number;
  is_verified: boolean;
  is_active: boolean;
  total_earnings: string | number | null;
  // Review workflow
  verification_status?: HostReviewStatus;
  rejection_reason?: string | null;
  reviewed_at?: string | null;
  earnings_balance?: string | number | null;
  // A payout details change the host asked for, waiting for review
  payout_change_id?: string | null;
  new_bank_account_number?: string | null;
  new_ifsc_code?: string | null;
  new_upi_id?: string | null;
  payout_change_requested_at?: string | null;
  applied_at?: string | null;
  age?: number | null;
}

interface HostsClientProps {
  initialData: HostClientData[];
}

export default function HostsClient({ initialData }: HostsClientProps) {
  const [hosts, setHosts] = useState<HostClientData[]>(initialData);
  const [searchQuery, setSearchQuery] = useState("");
  const [verificationFilter, setVerificationFilter] = useState("all");
  const [locationFilter, setLocationFilter] = useState("all");
  const [sortBy, setSortBy] = useState("newest");
  const [isActionLoading, setIsActionLoading] = useState<Record<string, boolean>>({});
  const [mounted, setMounted] = useState(false);

  // Pagination States
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(100);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Reset page when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, verificationFilter, locationFilter, sortBy]);

  // Extract unique locations for filtering
  const locations = Array.from(
    new Set(
      initialData
        .map((h) => h.location)
        .filter((loc): loc is string => !!loc)
    )
  ).sort();

  // Application review panel
  const [reviewHostId, setReviewHostId] = useState<string | null>(null);
  const [showAadhaar, setShowAadhaar] = useState(false);
  const [isRejecting, setIsRejecting] = useState(false);
  const [rejectionReason, setRejectionReason] = useState("");
  const reviewHost = hosts.find((h) => h.host_id === reviewHostId) ?? null;

  const openReview = (hostId: string, startRejecting = false) => {
    setReviewHostId(hostId);
    setShowAadhaar(false);
    setIsRejecting(startRejecting);
    setRejectionReason("");
    setIsRejectingPayout(false);
    setPayoutRejectReason("");
  };

  const closeReview = () => setReviewHostId(null);

  // Payout details change review
  const [isRejectingPayout, setIsRejectingPayout] = useState(false);
  const [payoutRejectReason, setPayoutRejectReason] = useState("");

  const handlePayoutChange = async (host: HostClientData, approve: boolean) => {
    if (!host.payout_change_id) return;
    setIsActionLoading((prev) => ({ ...prev, [host.host_id]: true }));
    try {
      const result = approve
        ? await approvePayoutChangeAction(host.payout_change_id, host.id)
        : await rejectPayoutChangeAction(host.payout_change_id, payoutRejectReason.trim(), host.id);
      if (!result.success) {
        alert(result.error || "Failed to update the payout change");
        return;
      }
      setHosts((prev) =>
        prev.map((h) =>
          h.host_id === host.host_id
            ? {
                ...h,
                ...(approve
                  ? {
                      bank_account_number: h.new_bank_account_number ?? h.bank_account_number,
                      ifsc_code: h.new_ifsc_code ?? h.ifsc_code,
                      upi_id: h.new_upi_id ?? h.upi_id,
                    }
                  : {}),
                payout_change_id: null,
                new_bank_account_number: null,
                new_ifsc_code: null,
                new_upi_id: null,
                payout_change_requested_at: null,
              }
            : h
        )
      );
      setIsRejectingPayout(false);
      setPayoutRejectReason("");
    } finally {
      setIsActionLoading((prev) => ({ ...prev, [host.host_id]: false }));
    }
  };

  // Approve or reject a host application
  const handleVerifyHost = async (hostId: string, userId: string, verify: boolean, reason?: string) => {
    setIsActionLoading((prev) => ({ ...prev, [hostId]: true }));
    try {
      const result = await verifyHostAction(hostId, verify, userId, reason);
      if (result.success) {
        setHosts((prev) =>
          prev.map((h) =>
            h.host_id === hostId
              ? {
                  ...h,
                  is_verified: verify,
                  verification_status: verify ? "approved" : "rejected",
                  rejection_reason: verify ? null : reason || null,
                  reviewed_at: new Date().toISOString(),
                }
              : h
          )
        );
        closeReview();
      } else {
        alert(result.error || "Failed to update host verification status");
      }
    } catch (err) {
      console.error("Verification action failed:", err);
      alert("An unexpected error occurred");
    } finally {
      setIsActionLoading((prev) => ({ ...prev, [hostId]: false }));
    }
  };

  // Handle block/unblock host (from user model)
  const handleToggleBlock = async (userId: string, currentBlockStatus: boolean) => {
    setIsActionLoading((prev) => ({ ...prev, [userId]: true }));
    try {
      const result = await toggleBlockUserAction(userId, !currentBlockStatus);
      if (result.success) {
        setHosts((prev) =>
          prev.map((h) => (h.id === userId ? { ...h, is_blocked: !currentBlockStatus } : h))
        );
      } else {
        alert(result.error || "Failed to update block status");
      }
    } catch (err) {
      console.error("Block action failed:", err);
      alert("An unexpected error occurred");
    } finally {
      setIsActionLoading((prev) => ({ ...prev, [userId]: false }));
    }
  };

  // Filter and Sort Logic
  const filteredHosts = hosts.filter((host) => {
    const nameStr = host.full_name || host.name || "";
    const phoneStr = host.phone || "";
    const aadharStr = host.aadhar_number || "";
    const searchLower = searchQuery.toLowerCase();

    const matchesSearch =
      nameStr.toLowerCase().includes(searchLower) ||
      phoneStr.includes(searchLower) ||
      aadharStr.includes(searchLower) ||
      host.id.includes(searchLower);

    const matchesVerification =
      verificationFilter === "all" ||
      (verificationFilter === "payout_change" ? !!host.payout_change_id : getReviewStatus(host) === verificationFilter);

    const matchesLocation =
      locationFilter === "all" || host.location === locationFilter;

    return matchesSearch && matchesVerification && matchesLocation;
  });

  // Sorting
  const sortedHosts = [...filteredHosts].sort((a, b) => {
    if (sortBy === "newest") {
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    }
    if (sortBy === "earnings_desc") {
      return parseFloat(String(b.total_earnings || 0)) - parseFloat(String(a.total_earnings || 0));
    }
    if (sortBy === "earning_rate_desc") {
      return parseFloat(String(b.earning_rate_percent || 0)) - parseFloat(String(a.earning_rate_percent || 0));
    }
    if (sortBy === "pending_first") {
      const order: Record<HostReviewStatus, number> = { pending: 0, rejected: 1, approved: 2 };
      return order[getReviewStatus(a)] - order[getReviewStatus(b)];
    }
    if (sortBy === "name_asc") {
      return (a.full_name || "").localeCompare(b.full_name || "");
    }
    return 0;
  });

  // Metrics
  const totalHostsCount = hosts.length;
  const verifiedHostsCount = hosts.filter((h) => getReviewStatus(h) === "approved").length;
  const pendingVerificationCount = hosts.filter((h) => getReviewStatus(h) === "pending").length;
  // total_earnings is stored in credits; shown here in rupees
  const totalHostEarnings =
    hosts.reduce((acc, h) => acc + parseFloat(String(h.total_earnings || 0)), 0) / CREDITS_PER_RUPEE;

  // Pagination Math
  const totalItems = sortedHosts.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage) || 1;
  const paginatedHosts = sortedHosts.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  // Export CSV
  const handleExportCSV = () => {
    const headers = [
      "Host ID", "Phone", "Full Name", "Aadhar", "UPI ID", 
      "Bank Account", "IFSC", "Earning Rate %", "Total Earnings", 
      "Verification Status", "Block Status", "Register Date"
    ];
    const rows = sortedHosts.map((h) => [
      h.host_id,
      h.phone,
      h.full_name,
      h.aadhar_number,
      h.upi_id || "N/A",
      h.bank_account_number || "N/A",
      h.ifsc_code || "N/A",
      h.earning_rate_percent,
      h.total_earnings || "0.00",
      { pending: "Pending", approved: "Approved", rejected: "Rejected" }[getReviewStatus(h)],
      h.is_blocked ? "Blocked" : "Active",
      new Date(h.created_at).toLocaleDateString("en-US")
    ]);

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.map((val) => `"${val}"`).join(","))].join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Twining_Hosts_Export_${new Date().toISOString().split("T")[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Safe formatting helpers
  const formatDate = (isoStr: string) => {
    if (!mounted) return "";
    return new Date(isoStr).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const formatAadhar = (aadhar: string) => {
    if (!aadhar) return "N/A";
    if (aadhar.length === 12) {
      return `•••• •••• ${aadhar.slice(-4)}`;
    }
    return aadhar;
  };

  return (
    <div className="space-y-6">
      {/* Page Title Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-white font-heading">
            Manage Hosts
          </h1>
          <p className="text-white/45 text-sm mt-1">
            Audit performer credentials, payouts, verify profiles, and configure payout commission parameters
          </p>
        </div>

        <button
          onClick={handleExportCSV}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#ff2a7f] hover:bg-[#e01b6c] text-white text-xs font-bold shadow-lg shadow-pink-500/10 transition-all duration-300 transform hover:-translate-y-0.5 active:translate-y-0"
        >
          <Download className="w-4 h-4" />
          Export Hosts Directory
        </button>
      </div>

      {/* Host Overview Statistics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glassmorphism p-5 rounded-3xl border border-white/5 relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:scale-110 transition-transform duration-300 text-[#ff2a7f]">
            <Users className="w-20 h-20" />
          </div>
          <p className="text-xs font-semibold text-white/45 uppercase tracking-wider">Total Hosts</p>
          <h3 className="text-2xl font-bold text-white mt-2 font-heading">{totalHostsCount}</h3>
          <p className="text-white/30 text-[10px] mt-1">Registered host profiles</p>
        </div>

        <div className="glassmorphism p-5 rounded-3xl border border-white/5 relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:scale-110 transition-transform duration-300 text-emerald-400">
            <ShieldCheck className="w-20 h-20" />
          </div>
          <p className="text-xs font-semibold text-white/45 uppercase tracking-wider">Verified Hosts</p>
          <h3 className="text-2xl font-bold text-emerald-400 mt-2 font-heading">{verifiedHostsCount}</h3>
          <p className="text-emerald-400/30 text-[10px] mt-1">Audit complete and verified profiles</p>
        </div>

        <div className="glassmorphism p-5 rounded-3xl border border-white/5 relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:scale-110 transition-transform duration-300 text-amber-400">
            <ShieldAlert className="w-20 h-20" />
          </div>
          <p className="text-xs font-semibold text-white/45 uppercase tracking-wider">Pending Verifications</p>
          <h3 className="text-2xl font-bold text-amber-400 mt-2 font-heading">{pendingVerificationCount}</h3>
          <p className="text-amber-400/30 text-[10px] mt-1">Hosts awaiting credential approvals</p>
        </div>

        <div className="glassmorphism p-5 rounded-3xl border border-white/5 relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:scale-110 transition-transform duration-300 text-indigo-400">
            <DollarSign className="w-20 h-20" />
          </div>
          <p className="text-xs font-semibold text-white/45 uppercase tracking-wider">Accumulated Host Earnings</p>
          <h3 className="text-2xl font-bold text-indigo-400 mt-2 font-heading">
            ₹{totalHostEarnings.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </h3>
          <p className="text-indigo-400/30 text-[10px] mt-1">Platform-wide total hosts payout capital</p>
        </div>
      </div>

      {/* Filters and Controls */}
      <div className="glassmorphism p-6 rounded-3xl border border-white/5 space-y-4">
        <div className="flex flex-col lg:flex-row gap-4">
          {/* Search bar */}
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
            <input
              type="text"
              placeholder="Search hosts by name, phone, Aadhar, or UUID..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-11 pr-4 py-2.5 rounded-xl bg-white/3 border border-white/5 text-white placeholder-white/30 text-sm focus:outline-none focus:border-[#ff2a7f]/45 focus:ring-1 focus:ring-[#ff2a7f]/20 transition-all duration-200"
            />
          </div>

          {/* Filters Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {/* Verification status */}
            <select
              value={verificationFilter}
              onChange={(e) => setVerificationFilter(e.target.value)}
              className="bg-white/5 border border-white/5 rounded-xl px-3 py-2 text-white/80 text-xs focus:outline-none focus:border-[#ff2a7f]/45 cursor-pointer hover:bg-white/10 transition-all duration-200"
            >
              <option value="all" className="bg-[#0f0f10]">All Application Status</option>
              <option value="pending" className="bg-[#0f0f10]">Pending Review</option>
              <option value="approved" className="bg-[#0f0f10]">Approved</option>
              <option value="rejected" className="bg-[#0f0f10]">Rejected</option>
              <option value="payout_change" className="bg-[#0f0f10]">Payout Change Pending</option>
            </select>

            {/* Location */}
            <select
              value={locationFilter}
              onChange={(e) => setLocationFilter(e.target.value)}
              className="bg-white/5 border border-white/5 rounded-xl px-3 py-2 text-white/80 text-xs focus:outline-none focus:border-[#ff2a7f]/45 cursor-pointer hover:bg-white/10 transition-all duration-200"
            >
              <option value="all" className="bg-[#0f0f10]">All Locations</option>
              {locations.map((loc) => (
                <option key={loc} value={loc} className="bg-[#0f0f10]">
                  {loc}
                </option>
              ))}
            </select>

            {/* Sorting */}
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="bg-white/5 border border-[#ff2a7f]/20 rounded-xl px-3 py-2 text-[#ff2a7f] text-xs font-bold focus:outline-none focus:border-[#ff2a7f]/45 cursor-pointer hover:bg-white/10 transition-all duration-200"
            >
              <option value="newest" className="bg-[#0f0f10]">Sort: Newest Profile</option>
              <option value="earnings_desc" className="bg-[#0f0f10]">Sort: Highest Earnings</option>
              <option value="earning_rate_desc" className="bg-[#0f0f10]">Sort: Highest Earning Rate</option>
              <option value="pending_first" className="bg-[#0f0f10]">Sort: Verification Pending First</option>
              <option value="name_asc" className="bg-[#0f0f10]">Sort: Name A-Z</option>
            </select>
          </div>
        </div>

        {/* Clear filters trigger */}
        {(searchQuery || verificationFilter !== "all" || locationFilter !== "all") && (
          <div className="flex justify-end pt-1">
            <button
              onClick={() => {
                setSearchQuery("");
                setVerificationFilter("all");
                setLocationFilter("all");
              }}
              className="text-xs text-[#ff2a7f] hover:underline font-semibold"
            >
              Reset Search & Filters
            </button>
          </div>
        )}
      </div>

      {/* Host Cards Display */}
      <div className="space-y-4">
        {paginatedHosts.map((host) => {
          const totalEarnings = parseFloat(String(host.total_earnings || 0)) / CREDITS_PER_RUPEE;
          const reviewStatus = getReviewStatus(host);
          const isApproved = reviewStatus === "approved";
          const isToday =
            mounted &&
            new Date(host.created_at).toDateString() === new Date().toDateString();

          return (
            <div
              key={host.id}
              className={`glassmorphism p-5 rounded-3xl border transition-all duration-300 flex flex-col xl:flex-row xl:items-center justify-between gap-5 relative group ${
                isToday
                  ? "border-[#ff2a7f]/30 bg-[#ff2a7f]/[0.02] hover:bg-[#ff2a7f]/[0.04]"
                  : "border-white/5 hover:border-white/10 hover:bg-white/[0.01]"
              } ${reviewStatus === "pending" ? "border-amber-500/20 bg-amber-500/[0.005]" : ""} ${host.is_blocked ? "opacity-70" : ""}`}
            >
              {/* Profile Details Area */}
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 flex-1">
                <div className="relative">
                  <Avatar
                    src={host.avatar}
                    name={host.full_name || host.name || host.phone}
                    className={`w-16 h-16 rounded-2xl border-2 shadow-inner transition-transform duration-300 group-hover:scale-105 ${
                      reviewStatus === "pending"
                        ? "border-amber-500/50"
                        : reviewStatus === "rejected"
                        ? "border-rose-500/50"
                        : "border-[#ff2a7f]"
                    }`}
                  />
                  {reviewStatus === "pending" && (
                    <div className="absolute -top-1 -right-1 bg-amber-500 rounded-full p-0.5 border border-black" title="Awaiting Review">
                      <ShieldAlert className="w-3.5 h-3.5 text-black" />
                    </div>
                  )}
                  {reviewStatus === "rejected" && (
                    <div className="absolute -top-1 -right-1 bg-rose-500 rounded-full p-0.5 border border-black" title="Application Rejected">
                      <X className="w-3.5 h-3.5 text-white" />
                    </div>
                  )}
                  {isApproved && (
                    <div className="absolute -top-1 -right-1 bg-[#ff2a7f] rounded-full p-0.5 border border-black" title="Verified Host">
                      <ShieldCheck className="w-3.5 h-3.5 text-white" />
                    </div>
                  )}
                </div>

                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="text-white font-bold text-base truncate">
                      {host.full_name || host.name || "Anonymous Host"}
                    </h4>
                    {host.bio && (
                      <span className="text-[10px] text-[#ff2a7f] italic bg-[#ff2a7f]/5 px-2 py-0.5 rounded-full max-w-[120px] truncate">
                        "{host.bio}"
                      </span>
                    )}
                    {host.is_blocked && (
                      <span className="text-[9px] font-extrabold text-rose-400 bg-rose-950/40 border border-rose-500/20 px-1.5 py-0.5 rounded-md uppercase tracking-wider">
                        Blocked User
                      </span>
                    )}
                    <StatusPill status={reviewStatus} />
                    {host.payout_change_id && (
                      <span className="text-[9px] font-extrabold border px-1.5 py-0.5 rounded-md uppercase tracking-wider text-sky-400 bg-sky-500/10 border-sky-500/20">
                        Payout Change Pending
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-white/45">
                    <span className="flex items-center gap-1">
                      <Phone className="w-3.5 h-3.5 text-white/30" />
                      {host.phone}
                    </span>
                    {host.location && (
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-white/30" />
                        {host.location}
                      </span>
                    )}
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-white/30" />
                      Registered {formatDate(host.created_at)}
                    </span>
                  </div>

                  {/* Credentials / Bank Accounts details snippet */}
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[10px] text-white/30 font-semibold pt-1">
                    <span>Aadhar: {formatAadhar(host.aadhar_number)}</span>
                    {host.upi_id && <span>UPI: <code className="text-[#ff2a7f]/60">{host.upi_id}</code></span>}
                    {host.bank_account_number && <span>Bank A/C: ••••{host.bank_account_number.slice(-4)}</span>}
                  </div>
                </div>
              </div>

              {/* Earnings, Earning Rate & Actions */}
              <div className="flex flex-wrap sm:flex-nowrap items-center justify-between xl:justify-end gap-6 border-t xl:border-t-0 pt-4 xl:pt-0 border-white/5">
                
                {/* Commission Rate */}
                <div className="space-y-0.5">
                  <p className="text-[9px] text-white/30 font-semibold uppercase tracking-wider flex items-center gap-0.5">
                    <Percent className="w-2.5 h-2.5 text-white/30" /> Earning Share
                  </p>
                  <h5 className="text-xs font-bold text-white/80">
                    {parseFloat(String(host.earning_rate_percent))}%
                  </h5>
                </div>

                {/* Total Payout Accumulation */}
                <div className="space-y-0.5">
                  <p className="text-[9px] text-white/30 font-semibold uppercase tracking-wider">Total Earnings</p>
                  <h4 className="text-base font-bold text-indigo-400 font-heading">
                    ₹{totalEarnings.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                  </h4>
                </div>

                {/* Verification & Block Action Buttons */}
                <div className="flex items-center gap-2">
                  
                  {/* Detailed profile audit link */}
                  <Link
                    href={`/admin/users/${host.id}`}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-white text-xs font-bold border border-white/5 transition-all duration-200"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Audit</span>
                  </Link>

                  {/* Application review */}
                  {reviewStatus === "pending" ? (
                    <button
                      onClick={() => openReview(host.host_id)}
                      disabled={isActionLoading[host.host_id]}
                      className="flex items-center gap-1 px-3 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-black text-xs font-bold transition-all duration-200 disabled:opacity-30"
                    >
                      <FileSearch className="w-3.5 h-3.5" />
                      <span>Review Application</span>
                    </button>
                  ) : (
                    <button
                      onClick={() => openReview(host.host_id)}
                      disabled={isActionLoading[host.host_id]}
                      className="flex items-center gap-1 px-3 py-2 rounded-xl bg-white/3 border border-white/5 hover:bg-white/5 text-white/70 text-xs font-bold transition-all duration-200 disabled:opacity-30"
                      title="View application"
                    >
                      <FileSearch className="w-3.5 h-3.5" />
                      <span>Details</span>
                    </button>
                  )}

                  {/* Block / Unblock Toggle */}
                  <button
                    onClick={() => handleToggleBlock(host.id, host.is_blocked)}
                    disabled={isActionLoading[host.id]}
                    className={`flex items-center justify-center p-2 rounded-xl border transition-all duration-200 ${
                      host.is_blocked
                        ? "bg-emerald-950/20 hover:bg-emerald-950/40 border-emerald-500/20 text-emerald-400"
                        : "bg-rose-950/20 hover:bg-rose-950/40 border-rose-500/20 text-rose-500"
                    } disabled:opacity-30`}
                    title={host.is_blocked ? "Unblock Host User" : "Block Host User"}
                  >
                    {host.is_blocked ? (
                      <UserCheck className="w-4 h-4" />
                    ) : (
                      <UserX className="w-4 h-4" />
                    )}
                  </button>

                </div>
              </div>
            </div>
          );
        })}

        {sortedHosts.length === 0 && (
          <div className="glassmorphism p-16 rounded-3xl border border-white/5 text-center text-white/30 italic">
            No hosts match your filtering criteria
          </div>
        )}
      </div>

      {/* Pagination Controls */}
      {totalItems > 0 && (
        <div className="flex flex-col sm:flex-row justify-between items-center gap-4 pt-6 border-t border-white/5 text-xs text-white/45 font-semibold">
          <div className="flex items-center gap-3">
            <span>Show</span>
            <select
              value={itemsPerPage}
              onChange={(e) => {
                setItemsPerPage(Number(e.target.value));
                setCurrentPage(1);
              }}
              className="bg-white/5 border border-white/5 rounded-lg px-2.5 py-1 text-white focus:outline-none cursor-pointer"
            >
              <option value={50} className="bg-[#0f0f10]">50 rows</option>
              <option value={100} className="bg-[#0f0f10]">100 rows</option>
              <option value={200} className="bg-[#0f0f10]">200 rows</option>
            </select>
            <span>
              Showing {Math.min(totalItems, (currentPage - 1) * itemsPerPage + 1)} to{" "}
              {Math.min(totalItems, currentPage * itemsPerPage)} of {totalItems} entries
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              aria-label="Previous page"
              onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
              disabled={currentPage === 1}
              className="px-3 py-2 rounded-xl bg-white/3 border border-white/5 hover:bg-white/5 text-white disabled:opacity-30 disabled:hover:bg-white/3 transition-all duration-200"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-1">
              {Array.from({ length: totalPages }, (_, i) => i + 1)
                .filter((p) => p === 1 || p === totalPages || Math.abs(p - currentPage) <= 1)
                .map((p, index, array) => {
                  const showEllipsis = index > 0 && p - array[index - 1] > 1;
                  return (
                    <React.Fragment key={p}>
                      {showEllipsis && <span className="px-1.5 opacity-30">...</span>}
                      <button
                        onClick={() => setCurrentPage(p)}
                        className={`px-3 py-1.5 rounded-lg text-xs transition-all duration-200 ${
                          currentPage === p
                            ? "bg-[#ff2a7f] text-white"
                            : "bg-white/3 text-white/60 hover:bg-white/5"
                        }`}
                      >
                        {p}
                      </button>
                    </React.Fragment>
                  );
                })}
            </div>

            <button
              onClick={() => setCurrentPage((prev) => Math.min(totalPages, prev + 1))}
              disabled={currentPage === totalPages}
              className="px-3 py-2 rounded-xl bg-white/3 border border-white/5 hover:bg-white/5 text-white disabled:opacity-30 disabled:hover:bg-white/3 transition-all duration-200"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Application Review Panel */}
      {reviewHost && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
          onClick={closeReview}
        >
          <div
            className="glassmorphism bg-[#0f0f10] w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl border border-white/10 p-6 space-y-6"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="host-review-title"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-4 min-w-0">
                <Avatar
                  src={reviewHost.avatar}
                  name={reviewHost.full_name || reviewHost.name || reviewHost.phone}
                  className="w-14 h-14 rounded-2xl border-2 border-white/10"
                />
                <div className="min-w-0">
                  <h2 id="host-review-title" className="text-lg font-bold text-white font-heading truncate">
                    {reviewHost.full_name}
                  </h2>
                  <div className="flex flex-wrap items-center gap-2 mt-1">
                    <StatusPill status={getReviewStatus(reviewHost)} />
                    <span className="text-[11px] text-white/40 flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      Applied {formatDate(reviewHost.applied_at || reviewHost.created_at)}
                    </span>
                  </div>
                </div>
              </div>
              <button
                onClick={closeReview}
                className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-white/60 hover:text-white transition-all duration-200"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {getReviewStatus(reviewHost) === "rejected" && reviewHost.rejection_reason && (
              <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-xs text-rose-300">
                <span className="font-bold block mb-1">Reason shared with applicant</span>
                {reviewHost.rejection_reason}
              </div>
            )}

            {/* Identity */}
            <section className="space-y-3">
              <h3 className="text-xs font-semibold text-white/45 uppercase tracking-wider flex items-center gap-1.5">
                <User className="w-3.5 h-3.5" /> Identity
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <DetailRow label="Legal name" value={reviewHost.full_name} />
                <DetailRow
                  label="Date of birth"
                  value={`${formatDate(reviewHost.date_of_birth)}${ageFrom(reviewHost.date_of_birth) !== null ? ` (${ageFrom(reviewHost.date_of_birth)} yrs)` : ""}`}
                />
                <DetailRow
                  label="Aadhaar number"
                  value={showAadhaar ? reviewHost.aadhar_number?.replace(/(\d{4})(?=\d)/g, "$1 ") : formatAadhar(reviewHost.aadhar_number)}
                  action={
                    <button
                      onClick={() => setShowAadhaar((v) => !v)}
                      className="text-white/40 hover:text-white transition-colors"
                      aria-label={showAadhaar ? "Hide Aadhaar number" : "Show Aadhaar number"}
                    >
                      {showAadhaar ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  }
                />
                <DetailRow label="Phone" value={reviewHost.phone} />
                <DetailRow label="Profile name" value={reviewHost.name || "—"} />
                <DetailRow
                  label="Profile age · gender"
                  value={`${reviewHost.age ?? "—"} · ${reviewHost.gender ?? "—"}`}
                />
              </div>
              {reviewHost.bio && (
                <p className="text-xs text-white/60 bg-white/3 border border-white/5 rounded-xl p-3 italic">
                  &ldquo;{reviewHost.bio}&rdquo;
                </p>
              )}
            </section>

            {/* Payout */}
            <section className="space-y-3">
              <h3 className="text-xs font-semibold text-white/45 uppercase tracking-wider flex items-center gap-1.5">
                <CreditCard className="w-3.5 h-3.5" /> Payout details
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <DetailRow
                  label="Bank account"
                  value={reviewHost.bank_account_number || "Not provided"}
                  icon={<Landmark className="w-3.5 h-3.5 text-white/30" />}
                />
                <DetailRow label="IFSC" value={reviewHost.ifsc_code || "Not provided"} />
                <DetailRow
                  label="UPI ID"
                  value={reviewHost.upi_id || "Not provided"}
                  icon={<Smartphone className="w-3.5 h-3.5 text-white/30" />}
                />
                <DetailRow
                  label="Earnings to withdraw"
                  value={`${parseFloat(String(reviewHost.earnings_balance || 0)).toLocaleString("en-IN")} coins`}
                />
              </div>
            </section>

            {/* Payout details change asked for by the host */}
            {reviewHost.payout_change_id && (
              <section className="space-y-3 p-4 rounded-2xl bg-sky-500/5 border border-sky-500/20">
                <h3 className="text-xs font-semibold text-sky-300 uppercase tracking-wider">
                  Requested payout change · {formatDate(reviewHost.payout_change_requested_at || reviewHost.created_at)}
                </h3>
                <div className="grid grid-cols-1 gap-2 text-sm">
                  {reviewHost.new_bank_account_number && (
                    <ChangeRow
                      label="Bank account"
                      from={`${reviewHost.bank_account_number || "None"} · ${reviewHost.ifsc_code || "-"}`}
                      to={`${reviewHost.new_bank_account_number} · ${reviewHost.new_ifsc_code}`}
                    />
                  )}
                  {reviewHost.new_upi_id && (
                    <ChangeRow label="UPI ID" from={reviewHost.upi_id || "None"} to={reviewHost.new_upi_id} />
                  )}
                </div>
                <p className="text-[11px] text-white/45">
                  Until approved, withdrawals are paid to the current details. Check the new account belongs to {reviewHost.full_name}.
                </p>
                {isRejectingPayout ? (
                  <div className="space-y-2">
                    <textarea
                      value={payoutRejectReason}
                      onChange={(e) => setPayoutRejectReason(e.target.value)}
                      maxLength={500}
                      rows={2}
                      placeholder="Reason shown to the host, e.g. the account holder name does not match"
                      className="w-full px-4 py-3 rounded-xl bg-white/3 border border-white/10 text-white placeholder-white/30 text-sm focus:outline-none focus:border-[#ff2a7f]/45"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        onClick={() => setIsRejectingPayout(false)}
                        className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-white text-xs font-bold border border-white/5"
                      >
                        Back
                      </button>
                      <button
                        onClick={() => handlePayoutChange(reviewHost, false)}
                        disabled={!payoutRejectReason.trim() || isActionLoading[reviewHost.host_id]}
                        className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold disabled:opacity-30"
                      >
                        <X className="w-3.5 h-3.5" /> Reject Change
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex justify-end gap-2">
                    <button
                      onClick={() => setIsRejectingPayout(true)}
                      disabled={isActionLoading[reviewHost.host_id]}
                      className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-950/30 hover:bg-rose-950/50 border border-rose-500/20 text-rose-400 text-xs font-bold disabled:opacity-30"
                    >
                      <X className="w-3.5 h-3.5" /> Reject Change
                    </button>
                    <button
                      onClick={() => handlePayoutChange(reviewHost, true)}
                      disabled={isActionLoading[reviewHost.host_id]}
                      className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-black text-xs font-bold disabled:opacity-30"
                    >
                      <Check className="w-3.5 h-3.5" /> Approve Change
                    </button>
                  </div>
                )}
              </section>
            )}

            {/* Decision */}
            {isRejecting ? (
              <section className="space-y-3 pt-2 border-t border-white/5">
                <h3 className="text-sm font-bold text-white">Reason for rejection</h3>
                <p className="text-[11px] text-white/45">
                  The applicant will see this message in the app and can correct their details and apply again.
                </p>
                <div className="flex flex-wrap gap-2">
                  {REJECTION_TEMPLATES.map((template) => (
                    <button
                      key={template}
                      onClick={() => setRejectionReason(template)}
                      className={`text-[11px] px-3 py-1.5 rounded-full border transition-all duration-200 ${
                        rejectionReason === template
                          ? "border-[#ff2a7f] bg-[#ff2a7f]/10 text-[#ff2a7f]"
                          : "border-white/10 bg-white/3 text-white/60 hover:text-white"
                      }`}
                    >
                      {template}
                    </button>
                  ))}
                </div>
                <textarea
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  maxLength={500}
                  rows={3}
                  placeholder="Explain what the applicant needs to fix..."
                  className="w-full px-4 py-3 rounded-xl bg-white/3 border border-white/10 text-white placeholder-white/30 text-sm focus:outline-none focus:border-[#ff2a7f]/45 focus:ring-1 focus:ring-[#ff2a7f]/20 transition-all duration-200"
                />
                <div className="flex justify-end gap-2">
                  <button
                    onClick={() => setIsRejecting(false)}
                    className="px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-white text-xs font-bold border border-white/5 transition-all duration-200"
                  >
                    Back
                  </button>
                  <button
                    onClick={() => handleVerifyHost(reviewHost.host_id, reviewHost.id, false, rejectionReason.trim())}
                    disabled={!rejectionReason.trim() || isActionLoading[reviewHost.host_id]}
                    className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition-all duration-200 disabled:opacity-30"
                  >
                    <X className="w-3.5 h-3.5" />
                    Confirm Rejection
                  </button>
                </div>
              </section>
            ) : (
              <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-4 border-t border-white/5">
                {getReviewStatus(reviewHost) !== "rejected" && (
                  <button
                    onClick={() => setIsRejecting(true)}
                    disabled={isActionLoading[reviewHost.host_id]}
                    className="flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-rose-950/30 hover:bg-rose-950/50 border border-rose-500/20 text-rose-400 text-xs font-bold transition-all duration-200 disabled:opacity-30"
                  >
                    <X className="w-3.5 h-3.5" />
                    {getReviewStatus(reviewHost) === "approved" ? "Revoke Approval" : "Reject"}
                  </button>
                )}
                {getReviewStatus(reviewHost) !== "approved" && (
                  <button
                    onClick={() => handleVerifyHost(reviewHost.host_id, reviewHost.id, true)}
                    disabled={isActionLoading[reviewHost.host_id]}
                    className="flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-black text-xs font-bold transition-all duration-200 disabled:opacity-30"
                  >
                    <Check className="w-3.5 h-3.5" />
                    Approve Host
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function ChangeRow({ label, from, to }: { label: string; from: string; to: string }) {
  return (
    <div className="p-3 rounded-xl bg-white/3 border border-white/5">
      <p className="text-[10px] text-white/35 font-semibold uppercase tracking-wider">{label}</p>
      <p className="text-xs text-white/45 mt-1 line-through break-all">{from}</p>
      <p className="text-sm text-white font-medium break-all">{to}</p>
    </div>
  );
}

function StatusPill({ status }: { status: HostReviewStatus }) {
  const styles: Record<HostReviewStatus, string> = {
    pending: "text-amber-400 bg-amber-500/10 border-amber-500/20",
    approved: "text-emerald-400 bg-emerald-500/10 border-emerald-500/20",
    rejected: "text-rose-400 bg-rose-500/10 border-rose-500/20",
  };
  const labels: Record<HostReviewStatus, string> = {
    pending: "Pending Review",
    approved: "Approved",
    rejected: "Rejected",
  };
  return (
    <span className={`text-[9px] font-extrabold border px-1.5 py-0.5 rounded-md uppercase tracking-wider ${styles[status]}`}>
      {labels[status]}
    </span>
  );
}

function DetailRow({
  label,
  value,
  icon,
  action,
}: {
  label: string;
  value: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className="p-3 rounded-xl bg-white/3 border border-white/5 min-w-0">
      <p className="text-[10px] text-white/35 font-semibold uppercase tracking-wider">{label}</p>
      <div className="flex items-center justify-between gap-2 mt-1">
        <span className="flex items-center gap-1.5 text-sm text-white/90 font-medium break-all">
          {icon}
          {value}
        </span>
        {action}
      </div>
    </div>
  );
}

function ageFrom(dateOfBirth: string): number | null {
  const dob = new Date(dateOfBirth);
  if (Number.isNaN(dob.getTime())) return null;
  const now = new Date();
  let age = now.getFullYear() - dob.getFullYear();
  const beforeBirthday =
    now.getMonth() < dob.getMonth() || (now.getMonth() === dob.getMonth() && now.getDate() < dob.getDate());
  if (beforeBirthday) age--;
  return age;
}
