import { Scale } from "lucide-react";
import type { LegalPlaybook } from "@/types/case";

interface LegalClauseBoxProps {
  playbook: LegalPlaybook;
}

export function LegalClauseBox({ playbook }: LegalClauseBoxProps) {
  return (
    <div className="rounded-lg border border-border bg-background/60 p-4 space-y-2">
      <div className="flex items-center gap-2 font-mono text-[11px] font-semibold tracking-wider text-sky-500 uppercase">
        <Scale className="h-3.5 w-3.5" />
        <span>
          {playbook.lawCode} • {playbook.sectorName}
        </span>
      </div>

      <p className="text-sm font-semibold text-foreground">
        {playbook.clauseTitle}
      </p>

      <p className="text-xs leading-relaxed text-muted-foreground">
        {playbook.verifiedClauseText}
      </p>

      <div className="flex flex-wrap gap-4 pt-1 font-mono text-[11px] text-muted-foreground">
        <span>Ack SLA: {playbook.ackSlaHours}h</span>
        <span>Resolution SLA: {playbook.resolutionSlaDays} days</span>
      </div>
    </div>
  );
}
