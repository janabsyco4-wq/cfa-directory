import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { currentAccount } from "@/lib/portal";
import PasswordForm from "./PasswordForm";
import { BackToLogin, SignOutEverywhere } from "./SignOutButtons";

export const metadata: Metadata = {
  title: "Change password",
  robots: { index: false, follow: false },
};

export default async function ChangePasswordPage() {
  const account = await currentAccount();
  if (!account) redirect("/login");
  return (
    <div className={account.mustChangePassword ? "container-site py-10 sm:py-16" : ""}>
      {!account.mustChangePassword && (
        <Link href="/account/profile" className="-ml-2 mb-2 inline-flex items-center gap-2 rounded-lg px-2 min-h-11 text-sm font-semibold text-forest hover:text-forest-deep">
          <ArrowLeft size={17} aria-hidden /> Back to my profile
        </Link>
      )}
      <div className={account.mustChangePassword ? "mx-auto max-w-sm" : "max-w-md rounded-2xl border border-line bg-white p-5 sm:p-7"}>
        {account.mustChangePassword && <BackToLogin />}
        <p className="text-gold text-xs font-bold tracking-[0.18em] uppercase">My account</p>
        <h1 className="mt-2 text-2xl sm:text-3xl font-extrabold text-ink">{account.mustChangePassword ? "Choose your password" : "Change password"}</h1>
        <p className="mt-2 text-sm text-muted">
          {account.mustChangePassword
            ? "You signed in with the password the Chamber office gave you. Choose your own password now; only you will know it."
            : "Other phones and computers signed in to your account will be signed out."}
        </p>
        <PasswordForm login={account.login} first={account.mustChangePassword} />
      </div>
      {!account.mustChangePassword && <SignOutEverywhere />}
    </div>
  );
}
