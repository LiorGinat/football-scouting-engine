import { POSITION_STAT_CARDS } from "../constants/scouting.js";
import { formatNumber } from "../utils/format.js";
import PositionBadges from "./PositionBadges";
import LeagueLogo from "./LeagueLogo";
import TeamLogo from "./TeamLogo";

export default function PlayerSummaryCard({
  player,
  isLoadingStats,
}) {
  const primaryPosition = (player.primary_pos || player.position || "")
    .split(",")[0]
    .trim();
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
            <PositionBadges positions={player.position || player.primary_pos} />
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-x-1.5 text-sm text-slate-600 dark:text-slate-300">
            <span>{player.squad}</span>
            <span aria-hidden="true">·</span>
            <span>{player.comp}</span>
            <span>
              · Age {formatNumber(player.age, 0)} ·{" "}
              {formatNumber(player.total_90s, 1)} full 90s
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <LeagueLogo name={player.comp} size={40} />
          <TeamLogo name={player.squad} size={48} />
        </div>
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
