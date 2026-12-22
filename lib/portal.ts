// Sign-in for the public portal (members now; business owners and customers later). A cookie
// of its own, separate from the admin session. Server-only.

import { randomInt } from "node:crypto";
import bcrypt from "bcryptjs";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getIronSession } from "iron-session";
import { connectDB } from "@/lib/mongodb";
import { tidyDistrict } from "@/lib/districts";
import Account, { type IAccount } from "@/models/Account";
import Message, { type IMessage } from "@/models/Message";
import Member from "@/models/Member";
import type { QueryFilter, Types } from "mongoose";

export const PORTAL_PASSWORD_RULE = "Use at least 8 characters, with at least one letter and one number.";
export const MAX_FAILED = 5;
export const LOCK_MS = 15 * 60 * 1000;
const SESSION_DAYS = 30;

interface PortalSession {
  accountId?: string;
  sessionVersion?: number;
  loginAt?: number;
}

const portalSessionOptions = {
  password: process.env.SESSION_SECRET as string,
  cookieName: "cfa_portal_session",
  cookieOptions: {
    secure: process.env.NODE_ENV === "production",
    httpOnly: true,
    sameSite: "lax" as const,
    path: "/",
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  },
};

async function portalSession() {
  return getIronSession<PortalSession>(await cookies(), portalSessionOptions);
}

export function portalPasswordProblem(pw: string): string | null {
  return pw.length < 8 || pw.length > 128 || !/[A-Za-z]/.test(pw) || !/\d/.test(pw) ? PORTAL_PASSWORD_RULE : null;
}

export const hashPortalPassword = (pw: string) => bcrypt.hash(pw, 12);

/**
 * "EMCN 0092 CFAP 1052", "emcn-0092-cfap-1052" and "EMCN 0092 CFAP O559" (letter O typed for
 * zero) all become "EMCN0092CFAP1052". No member-number prefix contains the letter O.
 */
export function memberLoginKey(membershipNo: string) {
  return membershipNo.toUpperCase().replace(/[^A-Z0-9]/g, "").replace(/O/g, "0");
}

/** A password that is easy to read out over the phone: no 0/O, 1/l/I. */
export function generatePassword() {
  const letters = "abcdefghjkmnpqrstuvwxyz", digits = "23456789";
  const pick = (s: string) => s[randomInt(s.length)];
  let out = "";
  for (let i = 0; i < 6; i++) out += pick(letters);
  for (let i = 0; i < 4; i++) out += pick(digits);
  return out;
}

/** Turns what was typed into the stored login: a member number, or an email in lower case. */
export function loginKey(typed: string) {
  const t = typed.trim();
  return t.includes("@") ? t.toLowerCase() : memberLoginKey(t);
}

export async function startPortalSession(account: IAccount) {
  const s = await portalSession();
  s.accountId = String(account._id);
  s.sessionVersion = account.sessionVersion;
  s.loginAt = Date.now();
  await s.save();
}

export async function endPortalSession() {
  (await portalSession()).destroy();
}

/** The signed-in portal account, or null (signed out, disabled, or signed out everywhere). */
export const currentAccount = cache(async function currentAccount() {
  const s = await portalSession();
  if (!s.accountId) return null;
  await connectDB();
  const account = await Account.findById(s.accountId);
  if (!account || account.disabled || account.sessionVersion !== (s.sessionVersion ?? 0)) return null;
  return account;
});

const MEMBER_FIELDS =
  "membershipNo firstName lastName fatherName photo photoFrame membershipCategory designation department businessName businessType district address phone whatsapp email cnic joinedDate expiryDate status";

/**
 * The signed-in member and their record, for pages under /account. Signed-out visitors go to
 * the login page, and a member still on the office password is sent to choose their own.
 */
export const requireMember = cache(async function requireMember() {
  const account = await currentAccount();
  if (!account || account.kind !== "member" || !account.member) redirect("/login");
  if (account.mustChangePassword) redirect("/account/password");
  await connectDB();
  const member = await Member.findById(account.member).select(MEMBER_FIELDS).lean();
  if (!member) redirect("/login");
  return { account, member };
});

export function lockedText(until: Date) {
  const mins = Math.max(1, Math.ceil((until.getTime() - Date.now()) / 60000));
  return `Too many wrong passwords. Try again in ${mins} minute${mins === 1 ? "" : "s"}.`;
}

export async function recordPortalFailure(account: IAccount) {
  account.failedLogins = (account.failedLogins ?? 0) + 1;
  if (account.failedLogins >= MAX_FAILED) {
    account.lockUntil = new Date(Date.now() + LOCK_MS);
    account.failedLogins = 0;
  }
  await account.save();
}

/** Messages a member receives: to everyone, their category, their district, or them alone. */
export function memberMessageFilter(m: { _id: Types.ObjectId; membershipCategory?: string; district?: string }): QueryFilter<IMessage> {
  return {
    $or: [
      { audience: "all" },
      { audience: "category", value: m.membershipCategory ?? "" },
      { audience: "district", value: tidyDistrict(m.district ?? "") },
      { audience: "member", member: m._id },
    ],
  };
}

export async function memberInbox(account: IAccount, m: { _id: Types.ObjectId; membershipCategory?: string; district?: string }) {
  await connectDB();
  const list = await Message.find(memberMessageFilter(m)).sort({ createdAt: -1 }).limit(100).lean();
  const read = new Set(account.readMessages.map(String));
  return list.map((x) => ({
    id: String(x._id),
    title: x.title,
    body: x.body,
    sentAt: x.createdAt.toISOString(),
    read: read.has(String(x._id)),
  }));
}
