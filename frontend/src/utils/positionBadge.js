const POSITION_BADGE_CLASSES = {
  DF: "border border-emerald-500/30 bg-emerald-500/20 text-emerald-700 dark:text-emerald-400",
  MF: "border border-orange-500/30 bg-orange-500/20 text-orange-700 dark:text-orange-400",
  FW: "border border-red-500/30 bg-red-500/20 text-red-700 dark:text-red-400",
};

export function getPositionBadgeClass(position) {
  const primaryPosition = String(position || "")
    .split(",")[0]
    .trim()
    .toUpperCase();

  return (
    POSITION_BADGE_CLASSES[primaryPosition] ||
    "border border-sky-500/30 bg-sky-500/20 text-sky-700 dark:text-sky-400"
  );
}
