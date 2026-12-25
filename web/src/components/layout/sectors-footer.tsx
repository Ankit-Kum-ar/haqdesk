export function SectorsFooter() {
  return (
    <footer className="border-t border-border/60 bg-background">
      <div className="mx-auto flex max-w-6xl flex-col justify-between gap-4 px-6 py-10 sm:flex-row sm:items-center">
        <div className="space-y-1">
          <p className="text-sm font-semibold text-foreground">HaqDesk</p>
          <p className="text-xs text-muted-foreground">
            Self-service consumer grievance structuring. Not a law firm.
          </p>
        </div>
        <p className="font-mono text-xs text-muted-foreground">
          Zero bank logins • Zero sensitive uploads
        </p>
      </div>
    </footer>
  );
}
