import { ShieldAlert } from "lucide-react";
import { BRANDING } from "@/config/branding";

export function DisclaimerBanner({ compact = false, className = "" }) {
  return (
    <div
      role="note"
      aria-label="Educational Research Disclaimer"
      className={`rounded-lg border border-primary/40 bg-secondary/70 dark:bg-secondary/40 text-foreground px-4 py-3 ${className}`}
    >
      <div className="flex items-start gap-3">
        <ShieldAlert className="h-5 w-5 text-accent shrink-0 mt-0.5" />
        <div className={compact ? "text-xs leading-relaxed" : "text-sm leading-relaxed"}>
          <span className="font-semibold text-foreground">Research & Educational Use Only: </span>
          <span className="text-muted-foreground">{BRANDING.disclaimer}</span>
        </div>
      </div>
    </div>
  );
}
