import { SUPPORTED_SECTORS } from "@/data/sectors";

export function LawsGrid() {
  return (
    <section
      id="laws"
      className="mx-auto max-w-6xl border-t border-border/60 px-4 py-12 sm:px-6 sm:py-20"
    >
      <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-xl space-y-2">
          <p className="font-mono text-xs font-medium tracking-wider text-muted-foreground uppercase">
            Statutory Coverage
          </p>
          <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Five Indian consumer laws, zero hallucinations.
          </h2>
        </div>
        <p className="font-mono text-xs text-muted-foreground">
          Deterministic PostgreSQL lookup
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {SUPPORTED_SECTORS.map((sector) => (
          <a
            key={sector.code}
            href="#studio"
            className="rounded-xl border border-border bg-card p-4 space-y-2 transition-all duration-300 hover:-translate-y-0.5 hover:border-foreground/25 hover:shadow-md hover:shadow-black/5 dark:hover:shadow-white/[0.03]"
          >
            <p className="font-mono text-xs font-semibold text-foreground">
              {sector.label}
            </p>
            <p className="text-xs leading-relaxed text-muted-foreground">
              {sector.examples}
            </p>
          </a>
        ))}
      </div>
    </section>
  );
}
