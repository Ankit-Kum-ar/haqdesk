export function GridDivider() {
  return (
    <div className="relative w-full border-t border-dotted border-zinc-300 transition-colors duration-300 dark:border-zinc-800">
      <div className="relative mx-auto w-full max-w-[720px]">
        <span
          aria-hidden="true"
          className="absolute -top-[2.5px] -left-[2.5px] h-1 w-1 bg-zinc-400 transition-colors duration-300 dark:bg-zinc-600"
        />
        <span
          aria-hidden="true"
          className="absolute -top-[2.5px] -right-[2.5px] h-1 w-1 bg-zinc-400 transition-colors duration-300 dark:bg-zinc-600"
        />
      </div>
    </div>
  );
}
