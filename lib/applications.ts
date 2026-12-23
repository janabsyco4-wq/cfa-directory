// Checks a membership application sent from the website and turns it into a clean record.

import {
  CNIC_RE, CORPORATE_DOCUMENTS, NATURES, PAYMENT_MODES, SECTORS, categoryInfo, isOurUpload,
} from "@/lib/membership";

type Body = Record<string, unknown>;

const text = (v: unknown, max = 200) => (typeof v === "string" ? v.trim().replace(/\s+/g, " ").slice(0, max) : "");
const obj = (v: unknown): Body => (v && typeof v === "object" && !Array.isArray(v) ? (v as Body) : {});

export function digitsOnly(v: string) { return v.replace(/\D/g, ""); }

function formatCnic(v: string) {
  const d = digitsOnly(v);
  return d.length === 13 ? `${d.slice(0, 5)}-${d.slice(5, 12)}-${d.slice(12)}` : v;
}

/** Returns the record to save, or the first problem in words the applicant understands. */
export function parseApplication(raw: unknown): { error: string } | { data: Record<string, unknown> } {
  const b = obj(raw);
  const cat = categoryInfo(text(b.category));
  if (!cat) return { error: "Choose a membership category." };

  const d: Record<string, unknown> = { category: cat.id };
  const need = (key: string, label: string, max = 200) => {
    const v = text(b[key], max);
    if (!v) throw new Error(`${label} is required.`);
    return v;
  };

  try {
    d.fullName = need("fullName", "Full name", 120);
    d.fatherName = need("fatherName", "Father's / husband's name", 120);
    const cnic = formatCnic(text(b.cnic, 30));
    if (cat.id === "Overseas") {
      if (!cnic) throw new Error("CNIC, NICOP or passport number is required.");
    } else if (!CNIC_RE.test(cnic)) {
      throw new Error("Enter the CNIC as 13 digits, like 35202-1234567-1.");
    }
    d.cnic = cnic;
    d.ntn = text(b.ntn, 40);
    d.dateOfBirth = text(b.dateOfBirth, 10);
    if (d.dateOfBirth && !/^\d{4}-\d{2}-\d{2}$/.test(d.dateOfBirth as string)) throw new Error("Date of birth is not valid.");
    d.gender = cat.id === "Women" ? "Female" : text(b.gender, 10);
    if (d.gender !== "Male" && d.gender !== "Female") throw new Error("Choose male or female.");
    d.qualification = text(b.qualification, 120);
    d.phone = need("phone", "Phone / WhatsApp", 30);
    if (digitsOnly(d.phone as string).length < 10) throw new Error("Enter a full phone number.");
    d.whatsapp = text(b.whatsapp, 30);
    d.email = text(b.email, 120).toLowerCase();
    if (d.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email as string)) throw new Error("The email address is not valid.");
    d.address = need("address", "Address", 300);
    d.district = need("district", "City / district", 80);
    d.country = cat.id === "Overseas" ? need("country", "Country you live in", 80) : "";
    if (!isOurUpload(b.photo, "cfa-members")) throw new Error("Upload your passport-size photo.");
    d.photo = b.photo;

    if (cat.id === "Student") {
      d.institution = need("institution", "Name of your institution", 160);
      d.program = need("program", "Degree / programme", 120);
    } else if (!cat.full) {
      d.organization = need("organization", "Organization / business name", 160);
      d.designation = text(b.designation, 120);
    }

    if (cat.proof) {
      if (!isOurUpload(b.proof, "cfa-applications")) throw new Error(`Upload: ${cat.proof.label}.`);
      d.proof = b.proof;
    }

    if (cat.full) {
      d.firmName = need("firmName", "Name of firm / company", 160);
      d.organization = d.firmName;
      d.designation = need("designation", "Your designation in the firm", 120);
      const nature = text(b.nature, 60);
      if (!(NATURES as readonly string[]).includes(nature)) throw new Error("Choose the nature of business.");
      d.nature = nature;
      const sectors = Array.isArray(b.sectors) ? b.sectors.filter((s): s is string => (SECTORS as readonly string[]).includes(s as string)) : [];
      if (!sectors.length) throw new Error("Tick at least one business sector.");
      d.sectors = [...new Set(sectors)];
      d.businessAddress = need("businessAddress", "Business address", 300);
      d.businessDistrict = need("businessDistrict", "Business city / district", 80);
      d.landAcres = text(b.landAcres, 20);
      d.officePhone = text(b.officePhone, 30);
      d.businessNtn = need("businessNtn", "Business NTN", 40);
      for (const who of ["proposer", "seconder"] as const) {
        const p = obj(b[who]);
        const label = who === "proposer" ? "Proposer" : "Seconder";
        const person = { name: text(p.name, 120), membershipNo: text(p.membershipNo, 40), firmPhone: text(p.firmPhone, 160) };
        if (!person.name || !person.membershipNo) throw new Error(`${label}'s name and membership number are required.`);
        d[who] = person;
      }
      const docs = Array.isArray(b.documents) ? b.documents.map(obj) : [];
      const clean = [];
      for (const def of CORPORATE_DOCUMENTS) {
        const files = docs.filter((x) => x.kind === def.id && isOurUpload(x.url, "cfa-applications")).slice(0, 5);
        if (def.required && !files.length) throw new Error(`Upload: ${def.label}.`);
        clean.push(...files.map((x) => ({ kind: def.id, url: x.url as string, name: text(x.name, 120) })));
      }
      d.documents = clean;
    }

    if (cat.fee > 0) {
      const p = obj(b.payment);
      const mode = text(p.mode, 30);
      if (!(PAYMENT_MODES as readonly string[]).includes(mode)) throw new Error("Choose how you paid the fee.");
      const reference = text(p.reference, 60);
      if (!reference) throw new Error("Enter the transaction ID or cheque number.");
      const date = text(p.date, 10);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error("Enter the date of payment.");
      const amount = text(p.amount, 20);
      if (!amount) throw new Error("Enter the amount you paid.");
      if (!isOurUpload(p.screenshot, "cfa-applications")) throw new Error("Upload the payment screenshot or deposit slip.");
      d.payment = { amount, currency: cat.currency, mode, reference, date, screenshot: p.screenshot };
    }

    if (b.declaration !== true) throw new Error("Please tick the declaration to confirm your details are true.");
    return { data: d };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Please check the form." };
  }
}

/** "APP-2026-0007": the year and a running number. */
export function applicationNumber(year: number, n: number) {
  return `APP-${year}-${String(n).padStart(4, "0")}`;
}
