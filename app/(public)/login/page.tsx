import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { currentAccount } from "@/lib/portal";
import LoginForm from "./LoginForm";

export const metadata: Metadata = {
  title: "Member login",
  robots: { index: false, follow: false },
};

const REASONS: Record<string, string> = {
  idle: "You were signed out because your account was not used for a while. Please sign in again.",
  expired: "Your sign-in has ended. Please sign in again.",
};

export default async function MemberLoginPage({ searchParams }: PageProps<"/login">) {
  const { reason } = await searchParams;
  // Someone still on the office password sees this page, so Back from "Choose your password" works.
  const account = await currentAccount();
  if (account && !account.mustChangePassword) redirect("/account");
  const notice = typeof reason === "string" && Object.hasOwn(REASONS, reason) ? REASONS[reason] : "";
  return (
    <div className="container-site py-10 sm:py-16">
      <div className="mx-auto max-w-sm">
        <p className="text-gold text-xs font-bold tracking-[0.18em] uppercase">Members</p>
        <h1 className="mt-2 text-2xl sm:text-3xl font-extrabold text-ink">Member login</h1>
        <p className="mt-2 text-sm text-muted">
          Sign in with your membership number and the password the Chamber office gave you. You will choose your own password the first time.
        </p>
        {notice && <p role="status" className="mt-4 rounded-lg border border-gold/40 bg-gold/10 px-3.5 py-3 text-sm font-semibold text-ink">{notice}</p>}
        <LoginForm />
      </div>
    </div>
  );
}
