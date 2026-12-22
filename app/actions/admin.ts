"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { ADMIN_SESSION_COOKIE, isValidAdminSession } from "@/lib/adminSession";

// Helper to make secure fetch requests to the backend.
// Server Actions can be called directly, not only from admin pages, so each
// call checks the signed session itself instead of relying on Proxy.
async function fetchBackendAdmin(path: string, options: RequestInit = {}) {
  const cookieStore = await cookies();
  if (!(await isValidAdminSession(cookieStore.get(ADMIN_SESSION_COOKIE)?.value))) {
    throw new Error("Your admin session has expired. Please sign in again.");
  }

  const backendUrl = process.env.BACKEND_API_URL || "http://localhost:9000";
  const apiKey = process.env.ADMIN_API_KEY || "";

  const response = await fetch(`${backendUrl}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      "x-admin-key": apiKey,
      ...options.headers,
    },
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || "Backend request failed");
  }

  return response.json();
}

// Block or unblock a user
export async function toggleBlockUserAction(userId: string, block: boolean) {
  try {
    await fetchBackendAdmin(`/admin/users/${userId}/block`, {
      method: "POST",
      body: JSON.stringify({ block }),
    });

    // Revalidate the admin dashboard and list pages to fetch fresh data
    revalidatePath("/admin");
    revalidatePath("/admin/users");
    revalidatePath("/admin/hosts");
    revalidatePath(`/admin/users/${userId}`);
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message || "Failed to block/unblock user" };
  }
}

// Approve or reject a host application. The reason is shown to the applicant when rejected.
export async function verifyHostAction(hostId: string, verify: boolean, userId?: string, reason?: string) {
  try {
    await fetchBackendAdmin(`/admin/hosts/${hostId}/verify`, {
      method: "POST",
      body: JSON.stringify({ verify, reason }),
    });

    // Revalidate the admin dashboard and host pages to fetch fresh data
    revalidatePath("/admin");
    revalidatePath("/admin/users");
    revalidatePath("/admin/hosts");
    if (userId) {
      revalidatePath(`/admin/users/${userId}`);
    }
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message || "Failed to verify host" };
  }
}

// ─── Host payout details changes (asked for in the app, reviewed in Manage Hosts) ───
async function payoutChangeAction(changeId: string, step: "approve" | "reject", userId?: string, body: Record<string, unknown> = {}) {
  try {
    const json = await fetchBackendAdmin(`/admin/payout-changes/${changeId}/${step}`, {
      method: "POST",
      body: JSON.stringify(body),
    });
    revalidatePath("/admin/hosts");
    if (userId) revalidatePath(`/admin/users/${userId}`);
    return { success: true, data: json.data };
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : "Failed to update the payout change" };
  }
}

export async function approvePayoutChangeAction(changeId: string, userId?: string) {
  return payoutChangeAction(changeId, "approve", userId);
}

export async function rejectPayoutChangeAction(changeId: string, reason: string, userId?: string) {
  return payoutChangeAction(changeId, "reject", userId, { reason });
}

// ─── Host withdrawals: admins pay outside the app, then record it here ───
async function withdrawalAction(id: string, step: "processing" | "paid" | "reject", body: Record<string, unknown> = {}) {
  try {
    const json = await fetchBackendAdmin(`/admin/withdrawals/${id}/${step}`, {
      method: "POST",
      body: JSON.stringify(body),
    });
    revalidatePath("/admin");
    revalidatePath("/admin/withdrawals");
    return { success: true, data: json.data };
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : "Failed to update the withdrawal" };
  }
}

// Lock a request while an admin pays it, so nobody else pays it too
export async function startWithdrawalPayoutAction(id: string) {
  return withdrawalAction(id, "processing");
}

// Record a payment made outside the app, with its UTR / transaction reference
export async function markWithdrawalPaidAction(id: string, reference: string, note?: string) {
  return withdrawalAction(id, "paid", { reference, note });
}

// Reject a request; the host sees the reason and gets the coins back
export async function rejectWithdrawalAction(id: string, reason: string) {
  return withdrawalAction(id, "reject", { reason });
}

// Restore a soft-deleted user account
export async function restoreUserAction(userId: string) {
  try {
    await fetchBackendAdmin(`/admin/users/${userId}/restore`, {
      method: "POST",
    });

    // Revalidate the admin dashboard and deleted accounts pages to fetch fresh data
    revalidatePath("/admin");
    revalidatePath("/admin/deleted-account");
    revalidatePath("/admin/users");
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message || "Failed to restore user" };
  }
}

