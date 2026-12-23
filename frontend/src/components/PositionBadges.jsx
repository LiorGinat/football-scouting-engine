import { getPositionBadgeClass } from "../utils/positionBadge";

export default function PositionBadges({ positions, stacked = false }) {
  const positionList = String(positions || "")
    .split(",")
    .map((position) => position.trim())
    .filter(Boolean);

  if (positionList.length === 0) {
    return null;
  }

  return (
    <span
      className={
        stacked
          ? "flex flex-col items-start gap-1"
          : "inline-flex flex-nowrap items-center gap-1"
      }
    >
      {positionList.map((position, index) => (
        <span
          key={`${position}-${index}`}
          className={`shrink-0 rounded-md border px-2 py-0.5 text-xs font-semibold ${getPositionBadgeClass(position)}`}
        >
          {position}
        </span>
      ))}
    </span>
  );
}
