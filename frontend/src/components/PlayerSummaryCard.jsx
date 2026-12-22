import { POSITION_STAT_CARDS } from "../constants/scouting.js";
import { formatNumber } from "../utils/format.js";

export default function PlayerSummaryCard({
  player,
  dataSource,
  isLoadingStats,
}) {
  const primaryPosition =
    player.primary_pos || player.position?.split(",")[0];
  const statCards =
    POSITION_STAT_CARDS[primaryPosition] || POSITION_STAT_CARDS.MF;

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-6 transition-colors dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
              {player.player_name}
            </h2>
            <span className="rounded-md bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400">
              {player.position}
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            {player.squad} &middot; {player.comp} &middot; Age{" "}
            {formatNumber(player.age, 0)} &middot;{" "}
            {formatNumber(player.total_90s, 1)} full 90s
          </p>
        </div>

        {dataSource && (
          <span
            className={`rounded-full px-3 py-1 text-xs font-medium ${
              dataSource === "redis_cache"
                ? "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300"
                : "bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300"
            }`}
          >
            Source: {dataSource}
          </span>
        )}
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-5">
        {statCards.map((stat) => {
          const value = formatNumber(player[stat.key], stat.decimals);
          const displayValue = isLoadingStats
            ? "..."
            : `${value}${value === "-" ? "" : stat.suffix || ""}`;
          return (
            <div
              key={stat.key}
              className="rounded-lg border border-slate-200 bg-slate-50 p-3 transition-colors dark:border-slate-800 dark:bg-slate-950/60"
            >
              <p className="text-xs text-slate-600 dark:text-slate-400">
                {stat.label}
              </p>
              <p className="mt-1 text-lg font-semibold text-slate-900 dark:text-white">
                {displayValue}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
