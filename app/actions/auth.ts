"use server";

import { createHash, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { ADMIN_SESSION_COOKIE, ADMIN_SESSION_MAX_AGE, createAdminSession } from "@/lib/adminSession";

// Compares two strings in constant time (hashing first makes the lengths equal)
const sameText = (a: string, b: string) =>
  timingSafeEqual(createHash("sha256").update(a).digest(), createHash("sha256").update(b).digest());

export async function loginAdmin(prevState: any, formData: FormData) {
  const usernameInput = formData.get("username")?.toString() ?? "";
  const passwordInput = formData.get("password")?.toString() ?? "";

  // No built-in fallback: the panel stays locked until both are set on the server
  const expectedUsername = process.env.ADMIN_USERNAME;
  const expectedPassword = process.env.ADMIN_PASSWORD;
  if (!expectedUsername || !expectedPassword) {
    return { success: false, error: "Admin login is not set up on the server yet." };
  }

  const usernameOk = sameText(usernameInput, expectedUsername);
  const passwordOk = sameText(passwordInput, expectedPassword);
  const token = usernameOk && passwordOk ? await createAdminSession() : null;

  if (!token) {
    // Slows down password guessing
    await new Promise((resolve) => setTimeout(resolve, 1000));
    return { success: false, error: "Invalid username or password" };
  }

  const cookieStore = await cookies();
  cookieStore.set(ADMIN_SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: ADMIN_SESSION_MAX_AGE,
  });
  return { success: true };
}

export async function logoutAdmin() {
  const cookieStore = await cookies();
  cookieStore.set(ADMIN_SESSION_COOKIE, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0, // Expire immediately
  });
  return { success: true };
}
