import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { currentAccount } from "@/lib/portal";
import LoginForm from "./LoginForm";

export const metadata: Metadata = {
  title: "Member login",
  robots: { index: false, follow: false },
};

export default async function MemberLoginPage() {
  if (await currentAccount()) redirect("/account");
  return (
    <div className="container-site py-10 sm:py-16">
      <div className="mx-auto max-w-sm">
        <p className="text-gold text-xs font-bold tracking-[0.18em] uppercase">Members</p>
        <h1 className="mt-2 text-2xl sm:text-3xl font-extrabold text-ink">Member login</h1>
        <p className="mt-2 text-sm text-muted">
          Sign in with your membership number and the password the Chamber office gave you. You will choose your own password the first time.
        </p>
        <LoginForm />
      </div>
    </div>
  );
}
