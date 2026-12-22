export default function MetricInfo({ description, placement = "center" }) {
  const placementClasses =
    placement === "right"
      ? "right-0"
      : placement === "left"
        ? "left-0"
        : "left-1/2 -translate-x-1/2";

  return (
    <span className="group relative inline-flex cursor-help items-center">
      <span
        role="img"
        aria-label={description}
        tabIndex={0}
        className="inline-flex h-4 w-4 items-center justify-center rounded-full border border-slate-400/60 text-[10px] font-semibold lowercase text-slate-500 normal-case dark:border-slate-500/70 dark:text-slate-400"
      >
        i
      </span>
      <span
        role="tooltip"
        className={`pointer-events-none invisible absolute top-full z-50 mt-2 w-56 whitespace-normal break-words rounded-lg border border-slate-200 bg-white px-3 py-2 text-left text-xs font-normal normal-case leading-snug text-slate-700 opacity-0 shadow-lg transition-opacity group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 ${placementClasses}`}
      >
        {description}
      </span>
    </span>
  );
}
