"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type ChangeEvent, type ReactNode } from "react";
import {
  ArrowLeft, ArrowRight, Building2, Camera, Check, CheckCircle2, Copy, FileText, GraduationCap,
  Landmark, Loader2, Paperclip, Pencil, Send, Trash2, Upload, UserRound,
} from "lucide-react";
import {
  APPLY_CATEGORIES, BANK, CORPORATE_DOCUMENTS, NATURES, PAYMENT_MODES, SECTORS, categoryInfo, feeText,
  type ApplyCategory,
} from "@/lib/membership";
import { uploadImage } from "@/lib/uploadImage";

type Person = { name: string; membershipNo: string; firmPhone: string };
type Doc = { kind: string; url: string; name: string };
type Form = {
  category: ApplyCategory | "";
  fullName: string; fatherName: string; cnic: string; ntn: string; dateOfBirth: string; gender: "" | "Male" | "Female";
  qualification: string; phone: string; whatsapp: string; email: string; address: string; district: string; country: string; photo: string; proof: string;
  organization: string; designation: string; institution: string; program: string;
  firmName: string; nature: string; sectors: string[]; businessAddress: string; businessDistrict: string;
  landAcres: string; officePhone: string; businessNtn: string; proposer: Person; seconder: Person; documents: Doc[];
  payment: { amount: string; mode: string; reference: string; date: string; screenshot: string };
  declaration: boolean;
};
type Step = "category" | "details" | "business" | "payment" | "review";

const EMPTY: Form = {
  category: "", fullName: "", fatherName: "", cnic: "", ntn: "", dateOfBirth: "", gender: "", qualification: "",
  phone: "", whatsapp: "", email: "", address: "", district: "", country: "", photo: "", proof: "",
  organization: "", designation: "", institution: "", program: "",
  firmName: "", nature: "", sectors: [], businessAddress: "", businessDistrict: "", landAcres: "", officePhone: "", businessNtn: "",
  proposer: { name: "", membershipNo: "", firmPhone: "" }, seconder: { name: "", membershipNo: "", firmPhone: "" }, documents: [],
  payment: { amount: "", mode: "", reference: "", date: "", screenshot: "" },
  declaration: false,
};

const DRAFT_KEY = "cfa-join-draft-v1";
const STEP_TITLE: Record<Step, string> = { category: "Category", details: "Your details", business: "Business", payment: "Payment", review: "Review" };

const input = "w-full min-h-12 rounded-lg border border-line bg-white px-3.5 text-base text-ink placeholder:text-muted/60 focus:outline-none focus:ring-2 focus:ring-forest/25 focus:border-forest";

function cnicMask(v: string) {
  const d = v.replace(/\D/g, "").slice(0, 13);
  return d.length > 12 ? `${d.slice(0, 5)}-${d.slice(5, 12)}-${d.slice(12)}` : d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d;
}

function Field({ label, required, hint, children, className = "" }: { label: string; required?: boolean; hint?: string; children: ReactNode; className?: string }) {
  return (
    <label className={`block ${className}`}>
      <span className="block text-sm font-semibold text-ink mb-1.5">{label}{required && <span className="text-red-600"> *</span>}</span>
      {children}
      {hint && <span className="block mt-1 text-xs text-muted">{hint}</span>}
    </label>
  );
}

function Section({ icon: Icon, title, intro, children }: { icon: typeof UserRound; title: string; intro?: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-line bg-white p-5 sm:p-7">
      <h2 className="flex items-center gap-2.5 text-lg font-extrabold text-ink">
        <span className="inline-flex w-9 h-9 items-center justify-center rounded-full bg-forest text-white"><Icon size={18} aria-hidden /></span>
        {title}
      </h2>
      {intro && <p className="mt-1.5 text-sm text-muted">{intro}</p>}
      <div className="mt-5">{children}</div>
    </section>
  );
}

const isPdf = (url: string) => /\.pdf($|\?)/i.test(url);

/** One file: uploads straight away and shows what was sent. */
function Uploader({ value, name, onChange, kind, accept, label, required, square }: {
  value: string; name?: string; onChange: (url: string, name: string) => void; kind: "photo" | "application";
  accept: string; label: string; required?: boolean; square?: boolean;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function pick(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setError("");
    if (file.size > 10 * 1024 * 1024) return setError("This file is too big. Choose one under 10 MB.");
    setBusy(true);
    try {
      onChange(await uploadImage(file, kind, "/api/join/upload"), file.name);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <input ref={ref} type="file" accept={accept} className="hidden" onChange={pick} />
      {value ? (
        <div className="flex items-center gap-3 rounded-lg border border-emerald-300 bg-emerald-50/60 p-2.5">
          {isPdf(value) ? (
            <span className="w-14 h-14 shrink-0 inline-flex items-center justify-center rounded-md bg-white ring-1 ring-line text-forest"><FileText size={22} aria-hidden /></span>
          ) : (
            <span className={`relative shrink-0 overflow-hidden rounded-md bg-white ring-1 ring-line ${square ? "w-14 h-[70px]" : "w-14 h-14"}`}>
              <Image src={value} alt="" fill sizes="56px" className="object-cover" />
            </span>
          )}
          <span className="min-w-0 flex-1">
            <span className="flex items-center gap-1 text-sm font-semibold text-emerald-800"><Check size={15} aria-hidden /> Uploaded</span>
            <span className="block text-xs text-muted truncate">{name || label}</span>
          </span>
          <button type="button" onClick={() => ref.current?.click()} disabled={busy} className="btn btn-outline !min-h-10 !px-3 text-sm">
            {busy ? <Loader2 size={15} className="animate-spin" aria-hidden /> : "Change"}
          </button>
        </div>
      ) : (
        <button type="button" onClick={() => ref.current?.click()} disabled={busy}
          className="w-full flex items-center justify-center gap-2 min-h-14 rounded-lg border-2 border-dashed border-line bg-canvas px-4 text-sm font-semibold text-forest hover:border-forest/50 transition">
          {busy ? <Loader2 size={17} className="animate-spin" aria-hidden /> : <Upload size={17} aria-hidden />}
          {busy ? "Uploading..." : <span>{label}{required && <span className="text-red-600"> *</span>}</span>}
        </button>
      )}
      {error && <p role="alert" className="mt-1.5 text-xs font-semibold text-red-700">{error}</p>}
    </div>
  );
}

function CopyRow({ label, value }: { label: string; value: string }) {
  const [done, setDone] = useState(false);
  return (
    <div className="flex items-center gap-3 py-2.5 border-b border-white/10 last:border-0">
      <span className="w-24 sm:w-28 shrink-0 text-[11px] font-semibold uppercase tracking-[0.12em] text-white/60">{label}</span>
      <span className="flex-1 min-w-0 font-bold text-white break-words">{value}</span>
      <button type="button" aria-label={`Copy ${label}`} onClick={() => navigator.clipboard.writeText(value.replace(/\s/g, label === "Account title" || label === "Bank" ? " " : "")).then(() => { setDone(true); setTimeout(() => setDone(false), 1500); })}
        className="shrink-0 inline-flex items-center gap-1 rounded-md px-2 min-h-9 text-xs font-semibold text-gold hover:bg-white/10">
        {done ? <Check size={14} aria-hidden /> : <Copy size={14} aria-hidden />} {done ? "Copied" : "Copy"}
      </button>
    </div>
  );
}

export default function JoinForm({ districts }: { districts: string[] }) {
  const [form, setForm] = useState<Form>(EMPTY);
  const [step, setStep] = useState<Step>("category");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState<string>("");
  const [hp, setHp] = useState("");
  const top = useRef<HTMLDivElement>(null);
  // Saving starts only after the saved draft has been read, so an empty form never overwrites it.
  const [ready, setReady] = useState(false);

  // Keep what was typed if the page is closed or reloaded.
  useEffect(() => {
    let saved: { form?: Partial<Form>; step?: Step } | null = null;
    try { saved = JSON.parse(localStorage.getItem(DRAFT_KEY) ?? "null"); } catch { /* no draft */ }
    /* eslint-disable react-hooks/set-state-in-effect -- restoring the saved draft once, after the first render */
    if (saved?.form) setForm({ ...EMPTY, ...saved.form, declaration: false });
    if (saved?.form && saved.step) setStep(saved.step);
    setReady(true);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);
  useEffect(() => {
    if (ready && !done) localStorage.setItem(DRAFT_KEY, JSON.stringify({ form, step }));
  }, [form, step, done, ready]);

  const cat = categoryInfo(form.category);
  const steps = useMemo<Step[]>(() => {
    const s: Step[] = ["category", "details"];
    if (cat?.full) s.push("business");
    if (cat && cat.fee > 0) s.push("payment");
    s.push("review");
    return s;
  }, [cat]);
  const index = Math.max(0, steps.indexOf(step));

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm((f) => ({ ...f, [k]: v }));
  const setPay = (k: keyof Form["payment"], v: string) => setForm((f) => ({ ...f, payment: { ...f.payment, [k]: v } }));
  const setPerson = (who: "proposer" | "seconder", k: keyof Person, v: string) => setForm((f) => ({ ...f, [who]: { ...f[who], [k]: v } }));

  function chooseCategory(id: ApplyCategory) {
    const c = categoryInfo(id)!;
    setForm((f) => ({
      ...f, category: id,
      gender: id === "Women" ? "Female" : f.gender,
      payment: { ...f.payment, amount: c.fee ? String(c.fee) : "" },
    }));
  }

  function problem(s: Step): string {
    const f = form;
    if (s === "category") return f.category ? "" : "Choose a membership category.";
    if (s === "details") {
      if (!f.photo) return "Upload your passport-size photo.";
      if (!f.fullName.trim()) return "Enter your full name.";
      if (!f.fatherName.trim()) return "Enter your father's or husband's name.";
      if (f.category === "Overseas" ? !f.cnic.trim() : !/^\d{5}-\d{7}-\d$/.test(f.cnic)) return "Enter your CNIC as 13 digits.";
      if (!f.gender) return "Choose male or female.";
      if (f.phone.replace(/\D/g, "").length < 10) return "Enter your full phone number.";
      if (f.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email)) return "The email address is not valid.";
      if (!f.address.trim()) return "Enter your address.";
      if (!f.district.trim()) return "Enter your city or district.";
      if (f.category === "Overseas" && !f.country.trim()) return "Enter the country you live in.";
      if (f.category === "Student" && (!f.institution.trim() || !f.program.trim())) return "Enter your institution and degree.";
      if (!cat?.full && f.category !== "Student" && !f.organization.trim()) return "Enter your organization or business name.";
      if (cat?.proof && !f.proof) return `Upload: ${cat.proof.label}.`;
      return "";
    }
    if (s === "business") {
      if (!f.firmName.trim()) return "Enter the name of the firm or company.";
      if (!f.designation.trim()) return "Enter your designation in the firm.";
      if (!f.nature) return "Choose the nature of business.";
      if (!f.sectors.length) return "Tick at least one business sector.";
      if (!f.businessAddress.trim() || !f.businessDistrict.trim()) return "Enter the business address and city.";
      if (!f.businessNtn.trim()) return "Enter the business NTN.";
      for (const who of ["proposer", "seconder"] as const) if (!f[who].name.trim() || !f[who].membershipNo.trim()) return `Enter the ${who}'s name and membership number.`;
      const missing = CORPORATE_DOCUMENTS.find((d) => d.required && !f.documents.some((x) => x.kind === d.id));
      return missing ? `Upload: ${missing.label}.` : "";
    }
    if (s === "payment") {
      const p = f.payment;
      if (!p.mode) return "Choose how you paid.";
      if (!p.amount.trim()) return "Enter the amount you paid.";
      if (!p.reference.trim()) return "Enter the transaction ID or cheque number.";
      if (!p.date) return "Enter the date of payment.";
      if (!p.screenshot) return "Upload the payment screenshot or deposit slip.";
    }
    return "";
  }

  function go(to: Step) {
    setError("");
    setStep(to);
    top.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  function next() {
    const p = problem(step);
    if (p) return setError(p);
    go(steps[index + 1]);
  }

  async function submit() {
    for (const s of steps) { const p = problem(s); if (p) { go(s); setError(p); return; } }
    if (!form.declaration) return setError("Tick the declaration to confirm your details are true.");
    setSending(true); setError("");
    try {
      const res = await fetch("/api/join", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...form, website: hp }) });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error ?? "Your application could not be sent. Please try again.");
      localStorage.removeItem(DRAFT_KEY);
      setDone(json.appNo);
      top.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not reach the server. Check your internet and try again.");
    } finally {
      setSending(false);
    }
  }

  if (done) {
    return (
      <div ref={top} className="scroll-mt-24 rounded-2xl border border-line bg-white p-6 sm:p-10 text-center">
        <CheckCircle2 size={56} className="mx-auto text-emerald-600" aria-hidden />
        <h2 className="mt-4 text-2xl sm:text-3xl font-extrabold text-ink">Application sent</h2>
        <p className="mt-2 text-muted">Thank you, {form.fullName.split(" ")[0]}. Your application number is</p>
        <p className="mt-2 inline-block rounded-lg bg-canvas px-4 py-2 font-mono text-xl font-bold text-forest ring-1 ring-line">{done}</p>
        <ol className="mt-6 mx-auto max-w-md text-left space-y-3 text-sm text-ink">
          {[
            "The Chamber office checks your details" + (cat && cat.fee > 0 ? " and your payment." : "."),
            "When it is approved, you get your membership number and a login for this website.",
            "Your membership card and certificate are then ready to download.",
          ].map((t, i) => (
            <li key={i} className="flex gap-3"><span className="w-6 h-6 shrink-0 rounded-full bg-gold text-forest-deep text-xs font-bold inline-flex items-center justify-center">{i + 1}</span>{t}</li>
          ))}
        </ol>
        <p className="mt-6 text-xs text-muted">Keep the application number. If you have a question, call the Chamber office and tell them this number.</p>
        <Link href="/" className="btn btn-primary mt-6">Back to home</Link>
      </div>
    );
  }

  return (
    <div ref={top} className="scroll-mt-24">
      {/* Progress */}
      <ol className="mb-5 sm:mb-7 flex items-center gap-1.5 sm:gap-2" aria-label="Steps">
        {steps.map((s, i) => {
          const state = i < index ? "done" : i === index ? "now" : "next";
          return (
            <li key={s} className="flex-1 min-w-0">
              <button type="button" disabled={i > index} onClick={() => go(s)} aria-current={state === "now" ? "step" : undefined} className="w-full text-left disabled:cursor-default">
                <span className={`block h-1.5 rounded-full ${state === "next" ? "bg-line" : "bg-forest"}`} />
                <span className={`mt-1.5 hidden sm:block text-xs font-semibold truncate ${state === "now" ? "text-forest" : "text-muted"}`}>{i + 1}. {STEP_TITLE[s]}</span>
              </button>
            </li>
          );
        })}
      </ol>
      <p className="sm:hidden -mt-3 mb-4 text-xs font-semibold text-muted">Step {index + 1} of {steps.length}: <span className="text-forest">{STEP_TITLE[step]}</span></p>

      <div className="space-y-5">
        {step === "category" && (
          <Section icon={UserRound} title="Choose your membership">
            <div role="radiogroup" className="grid sm:grid-cols-2 gap-3">
              {APPLY_CATEGORIES.map((c) => {
                const on = form.category === c.id;
                return (
                  <button key={c.id} type="button" role="radio" aria-checked={on} onClick={() => chooseCategory(c.id)}
                    className={`text-left rounded-xl border-2 p-4 transition ${on ? "border-forest bg-forest/5" : "border-line hover:border-forest/40"}`}>
                    <span className="flex items-start gap-3">
                      <span className={`mt-0.5 w-5 h-5 shrink-0 rounded-full border-2 inline-flex items-center justify-center ${on ? "border-forest bg-forest" : "border-line"}`}>
                        {on && <Check size={12} className="text-white" aria-hidden />}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-baseline justify-between gap-2">
                          <span className="font-extrabold text-ink">{c.id}</span>
                          <span className="text-sm font-bold text-gold whitespace-nowrap">{feeText(c)}</span>
                        </span>
                        <span className="block mt-0.5 text-[13px] text-muted">{c.who}</span>
                        <span className="block mt-1.5 text-[11px] font-semibold uppercase tracking-wider text-forest/80">{c.full ? "Full form · documents" : "Basic details"}</span>
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </Section>
        )}

        {step === "details" && (
          <>
            <Section icon={UserRound} title="Personal information" intro={cat?.full ? "Of the person who will represent the company." : undefined}>
              <div className="grid sm:grid-cols-[150px_1fr] gap-5">
                <div>
                  <span className="block text-sm font-semibold text-ink mb-1.5">Photo <span className="text-red-600">*</span></span>
                  {form.photo ? (
                    <div className="relative w-[150px] aspect-[4/5] rounded-lg overflow-hidden ring-1 ring-line bg-canvas">
                      <Image src={form.photo} alt="Your photo" fill sizes="150px" className="object-cover" />
                    </div>
                  ) : (
                    <div className="w-[150px] aspect-[4/5] rounded-lg border-2 border-dashed border-line bg-canvas flex flex-col items-center justify-center text-muted">
                      <Camera size={26} aria-hidden /><span className="mt-1 text-xs">Passport size</span>
                    </div>
                  )}
                  <div className="mt-2 w-[150px]">
                    <PhotoButton value={form.photo} onChange={(u) => set("photo", u)} />
                  </div>
                  <p className="mt-1.5 w-[150px] text-[11px] text-muted">Clear, recent photo of your face. It goes on your card.</p>
                </div>
                <div className="grid sm:grid-cols-2 gap-4 content-start">
                  <Field label="Full name" required className="sm:col-span-2"><input className={input} value={form.fullName} onChange={(e) => set("fullName", e.target.value)} autoComplete="name" /></Field>
                  <Field label={form.gender === "Female" ? "Father's / husband's name" : "Father's name"} required className="sm:col-span-2"><input className={input} value={form.fatherName} onChange={(e) => set("fatherName", e.target.value)} /></Field>
                  <Field label={form.category === "Overseas" ? "CNIC / NICOP / passport no." : "CNIC number"} required>
                    <input className={input} value={form.cnic} inputMode={form.category === "Overseas" ? "text" : "numeric"} placeholder="35202-1234567-1"
                      onChange={(e) => set("cnic", form.category === "Overseas" ? e.target.value : cnicMask(e.target.value))} />
                  </Field>
                  <Field label="Date of birth"><input type="date" className={input} value={form.dateOfBirth} onChange={(e) => set("dateOfBirth", e.target.value)} /></Field>
                  <div>
                    <span className="block text-sm font-semibold text-ink mb-1.5">Gender <span className="text-red-600">*</span></span>
                    <div className="grid grid-cols-2 gap-2">
                      {(["Male", "Female"] as const).map((g) => (
                        <button key={g} type="button" disabled={form.category === "Women"} onClick={() => set("gender", g)} aria-pressed={form.gender === g}
                          className={`min-h-12 rounded-lg border-2 text-sm font-semibold transition disabled:opacity-60 ${form.gender === g ? "border-forest bg-forest/5 text-forest" : "border-line text-ink"}`}>{g}</button>
                      ))}
                    </div>
                  </div>
                  <Field label="Qualification"><input className={input} value={form.qualification} onChange={(e) => set("qualification", e.target.value)} placeholder="e.g. B.Sc. (Hons) Agriculture" /></Field>
                  <Field label="Phone / WhatsApp" required><input className={input} type="tel" inputMode="tel" value={form.phone} onChange={(e) => set("phone", e.target.value)} placeholder="0300 1234567" autoComplete="tel" /></Field>
                  <Field label="Email"><input className={input} type="email" value={form.email} onChange={(e) => set("email", e.target.value)} autoComplete="email" /></Field>
                  <Field label="NTN" hint="If you have one."><input className={input} value={form.ntn} onChange={(e) => set("ntn", e.target.value)} /></Field>
                  <Field label="City / district" required>
                    <input className={input} list="join-districts" value={form.district} onChange={(e) => set("district", e.target.value)} />
                  </Field>
                  {form.category === "Overseas" && (
                    <Field label="Country you live in" required><input className={input} value={form.country} onChange={(e) => set("country", e.target.value)} autoComplete="country-name" /></Field>
                  )}
                  <Field label="Residential address" required className="sm:col-span-2"><input className={input} value={form.address} onChange={(e) => set("address", e.target.value)} autoComplete="street-address" /></Field>
                </div>
              </div>
            </Section>

            {form.category === "Student" ? (
              <Section icon={GraduationCap} title="Institution">
                <div className="grid sm:grid-cols-2 gap-4">
                  <Field label="Name of institution" required className="sm:col-span-2"><input className={input} value={form.institution} onChange={(e) => set("institution", e.target.value)} placeholder="e.g. University of Agriculture, Faisalabad" /></Field>
                  <Field label="Degree / programme" required><input className={input} value={form.program} onChange={(e) => set("program", e.target.value)} placeholder="e.g. B.Sc. (Hons) Agronomy" /></Field>
                </div>
              </Section>
            ) : !cat?.full ? (
              <Section icon={Building2} title="Organization">
                <div className="grid sm:grid-cols-2 gap-4">
                  <Field label="Organization / business / farm name" required className="sm:col-span-2"><input className={input} value={form.organization} onChange={(e) => set("organization", e.target.value)} /></Field>
                  <Field label="Your designation"><input className={input} value={form.designation} onChange={(e) => set("designation", e.target.value)} placeholder="e.g. Owner, CEO, Manager" /></Field>
                </div>
              </Section>
            ) : null}

            {cat?.proof && (
              <Section icon={Paperclip} title="Proof" intro={cat.proof.hint}>
                <span className="block text-sm font-semibold text-ink mb-1.5">{cat.proof.label} <span className="text-red-600">*</span></span>
                <Uploader value={form.proof} kind="application" accept="image/*,application/pdf" label="Upload picture" onChange={(u) => set("proof", u)} />
              </Section>
            )}
          </>
        )}

        {step === "business" && (
          <>
            <Section icon={Building2} title="Business & agriculture" intro="Firm, company or farm.">
              <div className="grid sm:grid-cols-2 gap-4">
                <Field label="Name of firm / company / farm" required className="sm:col-span-2"><input className={input} value={form.firmName} onChange={(e) => set("firmName", e.target.value)} /></Field>
                <Field label="Your designation in the firm" required><input className={input} value={form.designation} onChange={(e) => set("designation", e.target.value)} placeholder="e.g. CEO, Director" /></Field>
                <Field label="Business NTN" required><input className={input} value={form.businessNtn} onChange={(e) => set("businessNtn", e.target.value)} /></Field>
                <Field label="Nature of business" required className="sm:col-span-2">
                  <select className={input} value={form.nature} onChange={(e) => set("nature", e.target.value)}>
                    <option value="">Choose one</option>
                    {NATURES.map((n) => <option key={n}>{n}</option>)}
                  </select>
                </Field>
                <fieldset className="sm:col-span-2">
                  <legend className="text-sm font-semibold text-ink mb-1.5">Business sectors <span className="text-red-600">*</span> <span className="font-normal text-muted">(tick all that apply)</span></legend>
                  <div className="grid sm:grid-cols-2 gap-2">
                    {SECTORS.map((s) => {
                      const on = form.sectors.includes(s);
                      return (
                        <label key={s} className={`flex items-center gap-2.5 min-h-11 rounded-lg border px-3 text-sm cursor-pointer ${on ? "border-forest bg-forest/5" : "border-line"}`}>
                          <input type="checkbox" checked={on} className="w-4 h-4 accent-forest"
                            onChange={() => set("sectors", on ? form.sectors.filter((x) => x !== s) : [...form.sectors, s])} />
                          {s}
                        </label>
                      );
                    })}
                  </div>
                </fieldset>
                <Field label="Business / farm address" required className="sm:col-span-2"><input className={input} value={form.businessAddress} onChange={(e) => set("businessAddress", e.target.value)} /></Field>
                <Field label="Business city / district" required><input className={input} list="join-districts" value={form.businessDistrict} onChange={(e) => set("businessDistrict", e.target.value)} /></Field>
                <Field label="Land holding (acres)"><input className={input} inputMode="decimal" value={form.landAcres} onChange={(e) => set("landAcres", e.target.value)} /></Field>
                <Field label="Office phone"><input className={input} type="tel" value={form.officePhone} onChange={(e) => set("officePhone", e.target.value)} /></Field>
              </div>
            </Section>

            <Section icon={UserRound} title="Proposed & seconded by" intro="Two existing members of the Chamber who recommend you.">
              <div className="grid md:grid-cols-2 gap-5">
                {(["proposer", "seconder"] as const).map((who) => (
                  <div key={who} className="rounded-xl bg-canvas p-4 ring-1 ring-line space-y-3">
                    <p className="font-bold text-ink capitalize">{who}</p>
                    <Field label="Name" required><input className={input} value={form[who].name} onChange={(e) => setPerson(who, "name", e.target.value)} /></Field>
                    <Field label="Membership number" required><input className={input} value={form[who].membershipNo} onChange={(e) => setPerson(who, "membershipNo", e.target.value)} placeholder="EMCN 0092 CFAP 1052" /></Field>
                    <Field label="Firm & phone / WhatsApp"><input className={input} value={form[who].firmPhone} onChange={(e) => setPerson(who, "firmPhone", e.target.value)} /></Field>
                  </div>
                ))}
              </div>
            </Section>

            <Section icon={Paperclip} title="Documents" intro="Photos or PDF scans. A clear phone photo is fine.">
              <ul className="space-y-4">
                {CORPORATE_DOCUMENTS.map((d) => {
                  const files = form.documents.filter((x) => x.kind === d.id);
                  return (
                    <li key={d.id}>
                      <p className="text-sm font-semibold text-ink mb-1.5">{d.label}{d.required && <span className="text-red-600"> *</span>}</p>
                      <div className="space-y-2">
                        {files.map((f) => (
                          <div key={f.url} className="flex items-center gap-2 rounded-lg border border-emerald-300 bg-emerald-50/60 px-3 min-h-11 text-sm">
                            <Check size={15} className="text-emerald-700 shrink-0" aria-hidden />
                            <span className="flex-1 truncate">{f.name || "File"}</span>
                            <button type="button" aria-label={`Remove ${f.name}`} onClick={() => set("documents", form.documents.filter((x) => x.url !== f.url))}
                              className="p-2 rounded-md text-muted hover:text-red-700 hover:bg-red-50"><Trash2 size={15} aria-hidden /></button>
                          </div>
                        ))}
                        {files.length < 5 && (
                          <Uploader value="" kind="application" accept="image/*,application/pdf" label={files.length ? "Add another page" : "Upload"}
                            onChange={(url, name) => set("documents", [...form.documents, { kind: d.id, url, name }])} />
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </Section>
          </>
        )}

        {step === "payment" && cat && (
          <Section icon={Landmark} title="Membership fee" intro={`Pay ${feeText(cat)} into the Chamber's bank account, then fill in the details below and upload the screenshot or deposit slip.`}>
            <div className="grid grid-cols-[minmax(0,1fr)] lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-5">
              <div className="min-w-0 rounded-xl bg-forest p-4 sm:p-5">
                <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-gold">Pay to</p>
                <div className="mt-2">
                  <CopyRow label="Bank" value={BANK.bank} />
                  <CopyRow label="Account title" value={BANK.title} />
                  <CopyRow label="Account no." value={BANK.account} />
                  <CopyRow label="IBAN" value={BANK.iban} />
                  <CopyRow label="Branch code" value={BANK.branchCode} />
                </div>
                <p className="mt-3 rounded-lg bg-white/10 px-3 py-2 text-sm text-white">Fee for {cat.id}: <b className="text-gold">{feeText(cat)}</b></p>
              </div>
              <div className="grid sm:grid-cols-2 gap-4 content-start">
                <div className="sm:col-span-2">
                  <span className="block text-sm font-semibold text-ink mb-1.5">How did you pay? <span className="text-red-600">*</span></span>
                  <div className="grid grid-cols-3 gap-2">
                    {PAYMENT_MODES.map((m) => (
                      <button key={m} type="button" onClick={() => setPay("mode", m)} aria-pressed={form.payment.mode === m}
                        className={`min-h-12 rounded-lg border-2 px-2 text-[13px] font-semibold leading-tight transition ${form.payment.mode === m ? "border-forest bg-forest/5 text-forest" : "border-line text-ink"}`}>{m}</button>
                    ))}
                  </div>
                </div>
                <Field label={`Amount paid (${cat.currency === "USD" ? "US$" : "Rs."})`} required><input className={input} inputMode="numeric" value={form.payment.amount} onChange={(e) => setPay("amount", e.target.value)} /></Field>
                <Field label="Date of payment" required><input type="date" className={input} value={form.payment.date} onChange={(e) => setPay("date", e.target.value)} /></Field>
                <Field label={form.payment.mode === "Cheque" ? "Cheque number" : "Transaction ID / reference"} required className="sm:col-span-2">
                  <input className={input} value={form.payment.reference} onChange={(e) => setPay("reference", e.target.value)} />
                </Field>
                <div className="sm:col-span-2">
                  <span className="block text-sm font-semibold text-ink mb-1.5">Payment screenshot or deposit slip <span className="text-red-600">*</span></span>
                  <Uploader value={form.payment.screenshot} kind="application" accept="image/*,application/pdf" label="Upload screenshot" onChange={(u) => setPay("screenshot", u)} />
                </div>
              </div>
            </div>
          </Section>
        )}

        {step === "review" && cat && (
          <Review form={form} steps={steps} onEdit={go}
            declaration={form.declaration} onDeclaration={(v) => set("declaration", v)} />
        )}
      </div>

      <datalist id="join-districts">{districts.map((d) => <option key={d} value={d} />)}</datalist>
      <input type="text" name="website" value={hp} onChange={(e) => setHp(e.target.value)} tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />

      {error && <p role="alert" className="mt-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-800">{error}</p>}

      <div className="mt-5 flex items-center gap-3">
        {index > 0 && (
          <button type="button" onClick={() => go(steps[index - 1])} className="btn btn-outline !min-h-12">
            <ArrowLeft size={17} aria-hidden /> Back
          </button>
        )}
        {step === "review" ? (
          <button type="button" onClick={submit} disabled={sending} className="btn btn-primary !min-h-12 ml-auto flex-1 sm:flex-none justify-center">
            {sending ? <Loader2 size={17} className="animate-spin" aria-hidden /> : <Send size={17} aria-hidden />} {sending ? "Sending..." : "Send application"}
          </button>
        ) : (
          <button type="button" onClick={next} className="btn btn-primary !min-h-12 ml-auto flex-1 sm:flex-none justify-center">
            Next <ArrowRight size={17} aria-hidden />
          </button>
        )}
      </div>
    </div>
  );
}

function PhotoButton({ value, onChange }: { value: string; onChange: (url: string) => void }) {
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function pick(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setError("");
    if (!file.type.startsWith("image/")) return setError("Choose a picture.");
    if (file.size > 10 * 1024 * 1024) return setError("Choose a picture under 10 MB.");
    setBusy(true);
    try { onChange(await uploadImage(file, "photo", "/api/join/upload")); }
    catch (err) { setError(err instanceof Error ? err.message : "Upload failed."); }
    finally { setBusy(false); }
  }
  return (
    <>
      <input ref={ref} type="file" accept="image/*" className="hidden" onChange={pick} />
      <button type="button" onClick={() => ref.current?.click()} disabled={busy} className="btn btn-outline w-full justify-center !min-h-11 text-sm">
        {busy ? <Loader2 size={15} className="animate-spin" aria-hidden /> : <Camera size={15} aria-hidden />} {busy ? "Uploading..." : value ? "Change photo" : "Upload photo"}
      </button>
      {error && <p role="alert" className="mt-1 text-xs font-semibold text-red-700">{error}</p>}
    </>
  );
}

function Review({ form, steps, onEdit, declaration, onDeclaration }: {
  form: Form; steps: Step[]; onEdit: (s: Step) => void; declaration: boolean; onDeclaration: (v: boolean) => void;
}) {
  const cat = categoryInfo(form.category)!;
  const block = (title: string, s: Step, rows: [string, string | undefined][]) => (
    <section className="rounded-2xl border border-line bg-white p-5 sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-extrabold text-ink">{title}</h2>
        <button type="button" onClick={() => onEdit(s)} className="inline-flex items-center gap-1 text-sm font-semibold text-forest hover:underline"><Pencil size={14} aria-hidden /> Edit</button>
      </div>
      <dl className="mt-3 divide-y divide-line">
        {rows.filter(([, v]) => v).map(([k, v]) => (
          <div key={k} className="py-2 grid sm:grid-cols-[220px_1fr] gap-x-4">
            <dt className="text-sm text-muted">{k}</dt><dd className="text-[15px] font-semibold text-ink break-words">{v}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
  return (
    <>
      {block("Membership", "category", [["Category", cat.id], ["Fee", feeText(cat)]])}
      {block("Your details", "details", [
        ["Full name", form.fullName], ["Father's / husband's name", form.fatherName], ["CNIC", form.cnic], ["Date of birth", form.dateOfBirth],
        ["Gender", form.gender], ["Qualification", form.qualification], ["Phone / WhatsApp", form.phone], ["Email", form.email], ["NTN", form.ntn],
        ["Address", form.address], ["City / district", form.district], ["Country", form.country],
        ["Institution", form.institution], ["Degree / programme", form.program],
        ["Organization", cat.full ? undefined : form.organization], ["Designation", cat.full ? undefined : form.designation],
        ["Photo", form.photo ? "Uploaded" : ""], ["Proof", cat.proof && form.proof ? "Uploaded" : ""],
      ])}
      {steps.includes("business") && block("Business", "business", [
        ["Firm / company", form.firmName], ["Your designation", form.designation], ["Nature of business", form.nature], ["Sectors", form.sectors.join(", ")],
        ["Business address", `${form.businessAddress}${form.businessDistrict ? `, ${form.businessDistrict}` : ""}`], ["Land holding", form.landAcres && `${form.landAcres} acres`],
        ["Office phone", form.officePhone], ["Business NTN", form.businessNtn],
        ["Proposer", form.proposer.name && `${form.proposer.name} (${form.proposer.membershipNo})`], ["Seconder", form.seconder.name && `${form.seconder.name} (${form.seconder.membershipNo})`],
        ["Documents", `${form.documents.length} file${form.documents.length === 1 ? "" : "s"} uploaded`],
      ])}
      {steps.includes("payment") && block("Payment", "payment", [
        ["Paid by", form.payment.mode], ["Amount", form.payment.amount && `${cat.currency === "USD" ? "US$" : "Rs."} ${form.payment.amount}`],
        ["Reference", form.payment.reference], ["Date", form.payment.date], ["Screenshot", form.payment.screenshot ? "Uploaded" : ""],
      ])}
      <section className="rounded-2xl border border-line bg-canvas p-5 sm:p-6">
        <h2 className="font-extrabold text-ink">Declaration</h2>
        <label className="mt-3 flex items-start gap-3 cursor-pointer">
          <input type="checkbox" checked={declaration} onChange={(e) => onDeclaration(e.target.checked)} className="mt-1 w-5 h-5 shrink-0 accent-forest" />
          <span className="text-sm text-ink leading-relaxed">
            I declare that the information given in this form and its attachments is true and complete, and that I have not been convicted of any
            criminal offence. I undertake to abide by the Memorandum and Articles of Association, rules and bye-laws of the Chamber of Food &amp;
            Agriculture Pakistan, and to pay the membership fee and other dues as prescribed. I accept that the Chamber may refuse or cancel
            membership if any information is found to be false.
          </span>
        </label>
      </section>
    </>
  );
}
