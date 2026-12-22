import type { Metadata } from "next";
import { connectDB } from "@/lib/mongodb";
import { districtOptions } from "@/lib/districts";
import { CATEGORIES } from "@/lib/directory";
import Member from "@/models/Member";
import MessagesClient from "./MessagesClient";

export const metadata: Metadata = { title: "Messages" };

// The district list comes from the live member records.
export const dynamic = "force-dynamic";

export default async function MessagesPage() {
  await connectDB();
  const districts = districtOptions(await Member.distinct("district"));
  return <MessagesClient categories={CATEGORIES} districts={districts} />;
}
