"use client";

import React, { useState } from "react";
import { Mail, Copy, Check } from "lucide-react";
import { playClickSound } from "@/lib/sound";
import type { NodalOfficer } from "@/types/case";

interface NodalContactsBoxProps {
  officer: NodalOfficer;
}

export function NodalContactsBox({ officer }: NodalContactsBoxProps) {
  const [copiedEmail, setCopiedEmail] = useState<string | null>(null);

  const copyEmail = async (email: string) => {
    playClickSound();
    await navigator.clipboard.writeText(email);
    setCopiedEmail(email);
    setTimeout(() => setCopiedEmail(null), 1500);
  };

  const rows = [
    { label: "Grievance Officer", email: officer.grievance_email },
    ...(officer.nodal_email
      ? [{ label: "Nodal Officer", email: officer.nodal_email }]
      : []),
    ...(officer.appellate_email
      ? [{ label: "Appellate Authority", email: officer.appellate_email }]
      : []),
  ];

  return (
    <div className="rounded-lg border border-border bg-background/60 p-4 space-y-2.5">
      <div className="flex items-center gap-2 font-mono text-[11px] font-semibold tracking-wider text-emerald-500 uppercase">
        <Mail className="h-3.5 w-3.5" />
        <span>Official Escalation Contacts</span>
      </div>

      <div className="space-y-2">
        {rows.map((row) => (
          <div
            key={row.label}
            className="flex items-center justify-between gap-2 text-xs"
          >
            <div className="min-w-0 truncate">
              <span className="text-muted-foreground">{row.label}: </span>
              <span className="font-mono font-medium text-foreground">
                {row.email}
              </span>
            </div>
            <button
              type="button"
              onClick={() => copyEmail(row.email)}
              aria-label={`Copy ${row.label} email`}
              className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded border border-border bg-secondary/70 px-2 py-1 font-mono text-[10px] text-foreground transition hover:bg-accent"
            >
              {copiedEmail === row.email ? (
                <>
                  <Check className="h-3 w-3 text-emerald-500" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" />
                  Copy
                </>
              )}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
