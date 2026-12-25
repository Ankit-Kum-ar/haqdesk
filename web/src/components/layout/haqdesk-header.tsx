import { ThemeToggle } from "@/components/theme/theme-toggle";

export function HaqdeskHeader() {
  return (
    <header className="sticky top-0 z-40 w-full border-b border-border/60 bg-background/80 backdrop-blur-md transition-colors duration-300">
      <div className="mx-auto flex h-14 sm:h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <a
          href="#"
          className="chromatic-heading text-xl font-bold tracking-tight text-foreground"
        >
          HaqDesk
        </a>

        <nav className="hidden items-center gap-7 text-sm text-muted-foreground md:flex">
          <a
            href="#how-it-works"
            className="transition-colors hover:text-foreground"
          >
            How it works
          </a>
          <a href="#laws" className="transition-colors hover:text-foreground">
            Laws covered
          </a>
        </nav>

        <div className="flex items-center gap-2 sm:gap-3">
          <ThemeToggle />
          <a
            href="#studio"
            className="rounded-lg bg-primary px-3 py-1.5 sm:px-3.5 sm:py-2 text-xs font-semibold text-primary-foreground transition hover:opacity-90 whitespace-nowrap"
          >
            Start escalation
          </a>
        </div>
      </div>
    </header>
  );
}
