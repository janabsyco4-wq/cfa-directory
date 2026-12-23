// The membership application, as on the Chamber's printed form (v3). Shared by the online form
// and the admin pages.

export type ApplyCategory = "Corporate" | "Executive" | "Associate" | "Overseas" | "Women" | "Student" | "Honorary Member";

export interface CategoryInfo {
  id: ApplyCategory;
  fee: number;
  currency: "PKR" | "USD";
  who: string;
  /** Corporate fills the whole form; everyone else gives the basic details. */
  full: boolean;
  /** A picture the applicant must upload to show they qualify (free categories have no payment to check). */
  proof?: { label: string; hint: string };
}

export const APPLY_CATEGORIES: CategoryInfo[] = [
  { id: "Corporate", fee: 30000, currency: "PKR", who: "Companies, agribusinesses, manufacturers, exporters, importers, food processors", full: true },
  { id: "Executive", fee: 5000, currency: "PKR", who: "Progressive farmers, entrepreneurs, professionals, consultants", full: false },
  { id: "Associate", fee: 2000, currency: "PKR", who: "Supporters, startups and SMEs (non-voting)", full: false },
  { id: "Overseas", fee: 100, currency: "USD", who: "Overseas Pakistanis and international businesses", full: false },
  { id: "Women", fee: 3000, currency: "PKR", who: "Women farmers, entrepreneurs, researchers, professionals", full: false },
  { id: "Student", fee: 0, currency: "PKR", who: "Students of agriculture, food & veterinary sciences", full: false,
    proof: { label: "Student card or enrolment letter", hint: "A clear photo of your student card, or a letter from your institution." } },
  { id: "Honorary Member", fee: 0, currency: "PKR", who: "Persons of distinction recognised by the Chamber", full: false,
    proof: { label: "Proof for honorary membership", hint: "A photo of the Chamber's nomination or invitation letter, or of an award or appointment letter." } },
];

export const categoryInfo = (id: string) => APPLY_CATEGORIES.find((c) => c.id === id);

export function feeText(c: Pick<CategoryInfo, "fee" | "currency">) {
  if (!c.fee) return "Free";
  return c.currency === "USD" ? `US$ ${c.fee}` : `Rs. ${c.fee.toLocaleString("en-PK")}`;
}

export const BANK = {
  bank: "Faysal Bank Ltd.",
  bankCode: "060",
  branchCode: "3600",
  title: "Chamber of Food and Agriculture",
  account: "3600301000004720",
  iban: "PK43 FAYS 3600 3010 0000 4720",
};

export const NATURES = [
  "Sole Proprietor", "Firm", "SMC Private Limited", "Private Limited Company",
  "Public Limited Company", "NPO", "State Owned Corporation",
] as const;

export const SECTORS = [
  "Agriculture and agribusiness", "Food processing and manufacturing",
  "Banking and financial services", "Information technology",
  "Construction and real estate", "Energy and power",
  "Pharmaceuticals and healthcare", "Import and export",
  "Transportation and logistics", "Retail and wholesale trade",
] as const;

export const PAYMENT_MODES = ["Online transfer", "Cash deposit", "Cheque"] as const;

/** Papers a Corporate applicant uploads (section 5 of the printed form). */
export const CORPORATE_DOCUMENTS = [
  { id: "letter", label: "Request letter on the firm's letterhead, signed & stamped", required: true },
  { id: "cnic", label: "CNIC copy of representative and all partners / directors", required: true },
  { id: "ntn", label: "NTN certificate", required: true },
  { id: "incorporation", label: "Partnership deed, or certificate of incorporation with Memorandum & Articles", required: false },
  { id: "salesTax", label: "Sales tax registration certificate (if registered)", required: false },
  { id: "business", label: "Proof of business: utility bill, rent agreement or land record (fard)", required: true },
  { id: "police", label: "Police character certificate", required: true },
] as const;

export type ApplicationStatus = "new" | "approved" | "rejected";
export const STATUS_LABEL: Record<ApplicationStatus, string> = { new: "New", approved: "Approved", rejected: "Rejected" };

export const CNIC_RE = /^\d{5}-\d{7}-\d$/;

/** Files uploaded through this site's own Cloudinary signature, in the given folder. */
export function isOurUpload(url: unknown, folder: "cfa-members" | "cfa-applications", cloud = process.env.CLOUDINARY_CLOUD_NAME) {
  if (typeof url !== "string" || !cloud) return false;
  if (!url.startsWith(`https://res.cloudinary.com/${cloud}/image/upload/`)) return false;
  return new RegExp(`/${folder}/[a-z]+_[0-9a-f-]+\\.[a-z0-9]+$`, "i").test(url);
}
