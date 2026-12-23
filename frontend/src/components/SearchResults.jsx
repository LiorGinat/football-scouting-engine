import { formatNumber } from "../utils/format.js";
import LeagueLogo from "./LeagueLogo";
import PositionBadges from "./PositionBadges";
import TeamLogo from "./TeamLogo";
export default function SearchResults({
  results,
  selectedPlayerId,
  hasSearched,
  isSearching,
  onSelectPlayer,
}) {
  if (!hasSearched) {
    return null;
  }

  return (
    <section className="mb-8">
      <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400">
        Search Results ({results.length})
      </h2>

      {isSearching ? (
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Loading players...
        </p>
      ) : results.length === 0 ? (
        <div className="rounded-lg border border-slate-200 bg-white p-4 text-sm text-slate-600 transition-colors dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
          No matching players found.
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {results.map((player) => {
            const isSelected = selectedPlayerId === player.id;
            return (
              <button
                key={player.id}
                type="button"
                onClick={() => onSelectPlayer(player)}
                className={`cursor-pointer rounded-lg border p-4 text-left transition-colors ${
                  isSelected
                    ? "border-emerald-600 bg-emerald-50 dark:border-emerald-500 dark:bg-emerald-950/40"
                    : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-600 dark:hover:bg-slate-800/80"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="font-semibold text-slate-900 dark:text-white">
                    {player.player_name}
                  </span>
                  <PositionBadges
                    positions={player.position || player.primary_pos}
                  />
                </div>
                <div className="mt-1 flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
                  <TeamLogo name={player.squad} size={20} />
                  <span>{player.squad}</span>
                </div>
                <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-600 dark:text-slate-400">
                  <span className="inline-flex items-center gap-1.5">
                    <LeagueLogo name={player.comp} size={18} />
                    <span>{player.comp}</span>
                  </span>
                  <span>Age: {player.age}</span>
                  <span>90s: {formatNumber(player.total_90s, 1)}</span>
                  <span>ID: {player.id}</span>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
