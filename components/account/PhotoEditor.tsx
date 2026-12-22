"use client";

import { useRef, useState, type ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import { Camera, Check, Loader2, Move, X } from "lucide-react";
import PhotoFramer from "@/components/admin/PhotoFramer";
import MemberPhoto from "@/components/MemberPhoto";
import { DEFAULT_FRAME, type PhotoFrame } from "@/lib/photoFrame";
import { uploadImage } from "@/lib/uploadImage";

const MAX_MB = 10;

/** The member changes their own photo: pick a picture, place it in the frame, save. */
export default function PhotoEditor({ photo, frame, name }: { photo?: string; frame?: PhotoFrame; name: string }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [editing, setEditing] = useState<{ src: string; uploaded: boolean } | null>(null);
  const [draft, setDraft] = useState<PhotoFrame>(frame ?? DEFAULT_FRAME);
  const [busy, setBusy] = useState<"" | "upload" | "save">("");
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  async function pick(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setError(""); setSaved(false);
    if (!file.type.startsWith("image/")) return setError("Please choose a picture (JPG or PNG).");
    if (file.size > MAX_MB * 1024 * 1024) return setError(`The picture is too big. Choose one under ${MAX_MB} MB.`);
    setBusy("upload");
    try {
      const url = await uploadImage(file, "photo", "/api/account/upload");
      setEditing({ src: url, uploaded: true });
      setDraft(DEFAULT_FRAME);
    } catch (err) {
      setError(err instanceof Error ? err.message : "The picture could not be uploaded. Please try again.");
    } finally {
      setBusy("");
    }
  }

  async function save() {
    if (!editing) return;
    setBusy("save"); setError("");
    try {
      const res = await fetch("/api/account/photo", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editing.uploaded ? { photo: editing.src, photoFrame: draft } : { photoFrame: draft }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error ?? "The picture could not be saved. Please try again.");
      setEditing(null); setSaved(true);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "The picture could not be saved. Please try again.");
    } finally {
      setBusy("");
    }
  }

  return (
    <div className="mt-4">
      <input ref={input} type="file" accept="image/*" className="hidden" onChange={pick} />
      {editing ? (
        <div className="space-y-4">
          <PhotoFramer src={editing.src} frame={draft} onChange={setDraft} theme="light"
            note="Place your face in the middle. Your card and directory page update as soon as you save." />
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={() => { setEditing(null); setError(""); }} disabled={!!busy} className="btn btn-outline justify-center !min-h-11">
              <X size={16} aria-hidden /> Cancel
            </button>
            <button type="button" onClick={save} disabled={!!busy} className="btn btn-primary justify-center !min-h-11">
              {busy === "save" ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <Check size={16} aria-hidden />} Save photo
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="mx-auto w-full max-w-[220px] rounded-xl bg-white p-2 ring-1 ring-line shadow-[0_18px_40px_-24px_rgba(16,59,43,0.55)]">
            <div className="relative aspect-[4/5] overflow-hidden rounded-lg bg-canvas">
              <MemberPhoto src={photo} frame={frame} alt={name} sizes="220px" />
            </div>
          </div>
          <div className="mt-4 grid gap-2">
            <button type="button" onClick={() => input.current?.click()} disabled={!!busy} className="btn btn-primary justify-center !min-h-11">
              {busy === "upload" ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <Camera size={16} aria-hidden />}
              {busy === "upload" ? "Uploading..." : photo ? "Change photo" : "Add photo"}
            </button>
            {photo && (
              <button type="button" onClick={() => { setEditing({ src: photo, uploaded: false }); setDraft(frame ?? DEFAULT_FRAME); setSaved(false); }}
                disabled={!!busy} className="btn btn-outline justify-center !min-h-11">
                <Move size={16} aria-hidden /> Adjust position
              </button>
            )}
          </div>
          <p className="mt-3 text-xs text-muted">Use a clear, recent photo of your face, like a passport photo.</p>
        </>
      )}
      {error && <p role="alert" className="mt-3 text-sm font-semibold text-red-700">{error}</p>}
      {saved && <p role="status" className="mt-3 text-sm font-semibold text-emerald-700">Photo saved. Your card now uses the new photo.</p>}
    </div>
  );
}
