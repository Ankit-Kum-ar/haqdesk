"use client";

import { Mic, ShieldCheck, Send } from "lucide-react";

const STEPS = [
  {
    step: "01",
    title: "Speak in Hinglish or English",
    description:
      "Record a 30-second voice rant or type your issue. Sarvam Dictate extracts brand, amount, order ID, and language.",
    icon: Mic,
    preview: '{ brand: "IndiGo", amount: 8400, lang: "hi-IN" }',
  },
  {
    step: "02",
    title: "44ms Legal Gate",
    description:
      "Sarvam Prism filters out-of-scope disputes, asks a 1-tap quick fix if brand is missing, and maps the exact Indian law.",
    icon: ShieldCheck,
    preview: "GATE: GREEN • DGCA_CAR (98.4%)",
  },
  {
    step: "03",
    title: "Nodal Officer Escalation",
    description:
      "Fetches verified Grievance & Nodal Officer emails from PostgreSQL and prepares your NCH-ready escalation packet.",
    icon: Send,
    preview: "To: nodalofficer@goindigo.in",
  },
];

export function PipelineBento() {
  return (
    <section id="how-it-works" className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-20">
      <div className="mb-10 max-w-xl space-y-2">
        <p className="font-mono text-xs font-medium tracking-wider text-muted-foreground uppercase">
          Workflow
        </p>
        <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          From voice rant to legal escalation in seconds.
        </h2>
      </div>

      <div className="grid gap-5 md:grid-cols-3">
        {STEPS.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.step}
              className="flex flex-col justify-between rounded-2xl border border-border bg-card p-6 transition-all duration-300 hover:-translate-y-0.5 hover:border-foreground/25 hover:shadow-md hover:shadow-black/5 dark:hover:shadow-white/[0.03]"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-secondary/70 text-foreground">
                    <Icon className="h-4 w-4" />
                  </div>
                  <span className="font-mono text-xs text-muted-foreground">
                    {item.step}
                  </span>
                </div>
                <div className="space-y-1.5">
                  <h3 className="text-base font-semibold text-foreground">
                    {item.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {item.description}
                  </p>
                </div>
              </div>

              <div className="mt-6 flex items-center gap-2 rounded-lg border border-border bg-background/80 px-3 py-2 font-mono text-[11px] text-muted-foreground">
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500/80" />
                <span className="truncate">{item.preview}</span>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
