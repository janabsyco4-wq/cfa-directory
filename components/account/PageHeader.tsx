/** Title block at the top of each page in the member's account. */
export default function PageHeader({ eyebrow, title, intro, children }: { eyebrow?: string; title: string; intro?: string; children?: React.ReactNode }) {
  return (
    <div className="mb-5 sm:mb-7 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        {eyebrow && <p className="text-gold text-[11px] font-bold tracking-[0.18em] uppercase">{eyebrow}</p>}
        <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold text-ink text-balance">{title}</h1>
        {intro && <p className="mt-1.5 text-sm text-muted max-w-2xl">{intro}</p>}
      </div>
      {children}
    </div>
  );
}
