import type { Metadata } from "next";
import NotificationsInbox from "@/components/account/NotificationsInbox";
import PageHeader from "@/components/account/PageHeader";
import { getPublicContact } from "@/lib/organization";
import { memberInbox, requireMember } from "@/lib/portal";

export const metadata: Metadata = { title: "Notifications" };

export default async function NotificationsPage({ searchParams }: PageProps<"/account/notifications">) {
  const { account, member } = await requireMember();
  const [messages, contact, { m }] = await Promise.all([memberInbox(account, member), getPublicContact(), searchParams]);
  return (
    <>
      <PageHeader eyebrow="My account" title="Notifications" intro="Announcements and messages from the Chamber office." />
      <NotificationsInbox initial={messages} openId={typeof m === "string" ? m : undefined} from={contact.name} />
    </>
  );
}
