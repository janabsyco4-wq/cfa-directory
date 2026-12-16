import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isValidObjectId } from "mongoose";
import { connectDB } from "@/lib/mongodb";
import Member from "@/models/Member";
import CardPrint from "@/components/CardPrint";

export const metadata: Metadata = {
  title: "Print membership card",
  robots: { index: false, follow: false },
};

// /print/card/:id — both sides of a member's card, ready to print at ATM-card size. The card
// images come from /api/cards/:id, which decides who may get them.
export default async function PrintCardPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isValidObjectId(id)) notFound();
  await connectDB();
  const m = await Member.findById(id).select("membershipNo firstName lastName").lean();
  if (!m) notFound();
  const name = `${m.firstName ?? ""} ${m.lastName ?? ""}`.replace(/\s+/g, " ").trim();
  return <CardPrint memberId={id} label={`${name} · ${m.membershipNo}`} />;
}
