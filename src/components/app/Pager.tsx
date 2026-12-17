"use client";

/** Page numbers with first/last and ellipses, as in the Figma tables. */
export function Pager({ page, pages, onPage }: { page: number; pages: number; onPage: (n: number) => void }) {
  if (pages <= 1) return null;
  return (
    <span className="flex gap-1.5">
      <PageBtn disabled={page === 1} onClick={() => onPage(page - 1)} label="Previous page">
        ‹
      </PageBtn>
      {Array.from({ length: pages }, (_, i) => i + 1)
        .filter((n) => n === 1 || n === pages || Math.abs(n - page) <= 1)
        .map((n, i, arr) => (
          <span key={n} className="flex gap-1.5">
            {i > 0 && n - arr[i - 1] > 1 && <span className="px-1 text-muted">…</span>}
            <PageBtn active={n === page} onClick={() => onPage(n)} label={`Page ${n}`}>
              {n}
            </PageBtn>
          </span>
        ))}
      <PageBtn disabled={page === pages} onClick={() => onPage(page + 1)} label="Next page">
        ›
      </PageBtn>
    </span>
  );
}

function PageBtn({ children, onClick, active, disabled, label }: { children: React.ReactNode; onClick: () => void; active?: boolean; disabled?: boolean; label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-current={active ? "page" : undefined}
      disabled={disabled}
      onClick={onClick}
      className={`flex size-8 items-center justify-center rounded-[8px] text-[13px] font-medium transition disabled:opacity-40 ${active ? "bg-ink text-white" : "bg-white/80 text-ink hover:bg-white"}`}
    >
      {children}
    </button>
  );
}

/** Filter chips with counts (black when picked, lime count). */
export function FilterChips<T extends string>({ value, onChange, items }: { value: T; onChange: (v: T) => void; items: { id: T; label: string; count: number }[] }) {
  return (
    <div className="flex flex-wrap gap-2" role="tablist">
      {items.map((t) => (
        <button
          key={t.id}
          role="tab"
          aria-selected={value === t.id}
          type="button"
          onClick={() => onChange(t.id)}
          className={`flex items-center gap-1.5 rounded-[10px] border px-3 py-1.5 text-[14px] transition ${
            value === t.id ? "border-ink bg-ink text-white" : "border-white bg-white/70 text-ink hover:bg-white"
          }`}
        >
          {t.label}
          <span className={`text-[12px] font-semibold ${value === t.id ? "text-lime" : "text-muted"}`}>{t.count}</span>
        </button>
      ))}
    </div>
  );
}
