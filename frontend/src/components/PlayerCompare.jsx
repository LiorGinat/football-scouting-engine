import { useEffect, useRef } from "react";
import { COMPARE_METRIC_GROUPS } from "../constants/scouting";
import { formatNumber } from "../utils/format";
import MetricInfo from "../utils/MetricInfo";
import LeagueLogo from "./LeagueLogo";
import PositionBadges from "./PositionBadges";
import TeamLogo from "./TeamLogo";

function getNumericValue(value) {
  if (value === null || value === undefined || value === "") {
    return null;
  }

  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : null;
}

function formatMetricValue(value, metric) {
  const formatted = formatNumber(value, metric.decimals);
  return formatted === "-" ? formatted : `${formatted}${metric.suffix || ""}`;
}

function PlayerSelector({
  id,
  label,
  query,
  suggestions,
  isSuggesting,
  isDropdownOpen,
  onQueryChange,
  onSelect,
  onCloseDropdown,
  activeIndex,
  onActiveIndexChange,
  onInputKeyDown,
}) {
  const showDropdown = isDropdownOpen && query.trim().length >= 2;
  const activeOptionRef = useRef(null);

  useEffect(() => {
    activeOptionRef.current?.scrollIntoView({ block: "nearest" });
  }, [activeIndex, showDropdown]);

  return (
    <div className="relative min-w-0">
      <label
        htmlFor={id}
        className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-300"
      >
        {label}
      </label>
      <input
        id={id}
        type="text"
        value={query}
        onChange={(event) => onQueryChange(event.target.value)}
        onBlur={onCloseDropdown}
        onKeyDown={onInputKeyDown}
        placeholder="Search a player..."
        autoComplete="off"
        aria-autocomplete="list"
        aria-expanded={showDropdown}
        aria-controls={`${id}-suggestions`}
        aria-activedescendant={
          activeIndex >= 0 ? `${id}-option-${activeIndex}` : undefined
        }
        className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-slate-900 placeholder-slate-400 transition-colors focus:border-emerald-600 focus:outline-none focus:ring-1 focus:ring-emerald-600 dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:placeholder-slate-500 dark:focus:border-emerald-500 dark:focus:ring-emerald-500"
      />
      {showDropdown && (
        <div
          id={`${id}-suggestions`}
          role="listbox"
          className="absolute left-0 right-0 top-full z-20 mt-1 max-h-72 overflow-y-auto rounded-lg border border-slate-200 bg-white py-1 shadow-lg dark:border-slate-700 dark:bg-slate-900"
        >
          {isSuggesting ? (
            <p className="px-4 py-3 text-sm text-slate-500 dark:text-slate-400">
              Searching...
            </p>
          ) : suggestions.length === 0 ? (
            <p className="px-4 py-3 text-sm text-slate-500 dark:text-slate-400">
              No players found.
            </p>
          ) : (
            suggestions.map((player, index) => {
              const isActive = index === activeIndex;
              return (
              <button
                key={player.id}
                id={`${id}-option-${index}`}
                type="button"
                role="option"
                aria-selected={isActive}
                onMouseDown={(event) => event.preventDefault()}
                onMouseEnter={() => onActiveIndexChange(index)}
                onClick={() => onSelect(player)}
                ref={isActive ? activeOptionRef : null}
                className={`flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-2.5 text-left transition-colors focus:outline-none ${
                  isActive
                    ? "bg-emerald-50 text-emerald-900 dark:bg-emerald-500/20 dark:text-white"
                    : "text-slate-900 hover:bg-slate-100 focus:bg-slate-100 dark:text-slate-100 dark:hover:bg-slate-800 dark:focus:bg-slate-800"
                }`}
              >
                <span className="font-medium">
                  {player.player_name}
                </span>
                <span
                  className={`truncate text-right text-xs ${
                    isActive
                      ? "text-emerald-800 dark:text-emerald-100"
                      : "text-slate-500 dark:text-slate-400"
                  }`}
                >
                  {[player.primary_pos || player.position, player.squad]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
              </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}

function PlayerSummary({ player, side }) {
  const isPlayerA = side === "a";
  const leagueName = player.comp || player.league;
  const accentClasses = isPlayerA
    ? "border-emerald-200 bg-emerald-50 dark:border-emerald-900 dark:bg-emerald-950/40"
    : "border-sky-200 bg-sky-50 dark:border-sky-900 dark:bg-sky-950/40";
  const labelClasses = isPlayerA
    ? "text-emerald-700 dark:text-emerald-300"
    : "text-sky-700 dark:text-sky-300";
  return (
    <div className={`rounded-xl border p-3 ${accentClasses}`}>
      <p className={`text-xs font-bold uppercase tracking-wide ${labelClasses}`}>
        Player {isPlayerA ? "A" : "B"}
      </p>
      <h3 className="mt-1 text-lg font-semibold text-slate-900 dark:text-slate-100">
        {player.player_name}
      </h3>
      <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
        <PositionBadges positions={player.position || player.primary_pos} />
        <span className="inline-flex items-center gap-1.5">
          <TeamLogo name={player.squad} size={24} />
          <span>{player.squad}</span>
        </span>
        {leagueName && (
          <span className="inline-flex items-center gap-1.5">
            <LeagueLogo name={leagueName} size={18} />
            <span>{leagueName}</span>
          </span>
        )}
      </div>
      <dl className="mt-2 flex flex-wrap items-center gap-x-2 text-xs">
        <div className="flex items-center gap-1">
          <dt className="text-slate-500 dark:text-slate-400">Age</dt>
          <dd className="font-semibold text-slate-800 dark:text-slate-200">
            {formatNumber(player.age, 0)}
          </dd>
        </div>
        <span aria-hidden="true" className="text-slate-400 dark:text-slate-500">
          ·
        </span>
        <div className="flex items-center gap-1">
          <dt className="text-slate-500 dark:text-slate-400">90s</dt>
          <dd className="font-semibold text-slate-800 dark:text-slate-200">
            {formatNumber(player.total_90s, 1)}
          </dd>
        </div>
      </dl>
    </div>
  );
}

function MetricRow({ metric, playerA, playerB }) {
  const valueA = getNumericValue(playerA[metric.key]);
  const valueB = getNumericValue(playerB[metric.key]);
  const maxValue = Math.max(valueA ?? 0, valueB ?? 0);
  const widthA =
    valueA !== null && maxValue > 0
      ? `${Math.max(0, (valueA / maxValue) * 100)}%`
      : "0%";
  const widthB =
    valueB !== null && maxValue > 0
      ? `${Math.max(0, (valueB / maxValue) * 100)}%`
      : "0%";
  const playerAHigher =
    valueA !== null && (valueB === null || valueA > valueB);
  const playerBHigher =
    valueB !== null && (valueA === null || valueB > valueA);
  const playerAValueClasses = playerAHigher
    ? "font-bold text-emerald-700 dark:text-emerald-300"
    : "text-slate-600 dark:text-slate-400";
  const playerBValueClasses = playerBHigher
    ? "font-bold text-sky-700 dark:text-sky-300"
    : "text-slate-600 dark:text-slate-400";

  return (
    <div className="grid grid-cols-[2.75rem_minmax(0,1fr)_minmax(5.25rem,auto)_minmax(0,1fr)_2.75rem] items-center gap-1.5 sm:grid-cols-[3.5rem_minmax(0,1fr)_minmax(8rem,auto)_minmax(0,1fr)_3.5rem] sm:gap-3">
      <span className={`text-right text-xs sm:text-sm ${playerAValueClasses}`}>
        {formatMetricValue(playerA[metric.key], metric)}
      </span>
      <div
        aria-hidden="true"
        className="flex h-2 justify-end overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"
      >
        <div
          className="h-full rounded-l-full bg-emerald-500"
          style={{ width: widthA }}
        />
      </div>
      <span className="flex items-center justify-center gap-1 text-center text-[10px] leading-tight text-slate-500 dark:text-slate-400 sm:text-xs">
        {metric.label}
        <MetricInfo description={metric.description} placement="center" />
      </span>
      <div
        aria-hidden="true"
        className="flex h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"
      >
        <div
          className="h-full rounded-r-full bg-sky-500"
          style={{ width: widthB }}
        />
      </div>
      <span className={`text-xs sm:text-sm ${playerBValueClasses}`}>
        {formatMetricValue(playerB[metric.key], metric)}
      </span>
    </div>
  );
}

export default function PlayerCompare({
  RadarChartComponent,
  playerAQuery,
  playerBQuery,
  playerASuggestions,
  playerBSuggestions,
  isSuggestingA,
  isSuggestingB,
  isDropdownOpenA,
  isDropdownOpenB,
  playerA,
  playerB,
  comparisonData,
  isComparing,
  compareError,
  onPlayerAQueryChange,
  onPlayerBQueryChange,
  onPlayerASelect,
  onPlayerBSelect,
  onClosePlayerADropdown,
  onClosePlayerBDropdown,
  onSwapPlayers,
  playerAActiveIndex,
  playerBActiveIndex,
  onPlayerAActiveIndexChange,
  onPlayerBActiveIndexChange,
  onPlayerAKeyDown,
  onPlayerBKeyDown,
}) {
  const hasBothPlayers = Boolean(playerA && playerB);
  const summaryPlayerA = comparisonData?.player_a || playerA;
  const summaryPlayerB = comparisonData?.player_b || playerB;

  return (
    <section className="space-y-4">
      <div className="grid gap-4 md:grid-cols-2">
        <PlayerSelector
          id="compare-player-a"
          label="Player A"
          query={playerAQuery}
          suggestions={playerASuggestions}
          isSuggesting={isSuggestingA}
          isDropdownOpen={isDropdownOpenA}
          onQueryChange={onPlayerAQueryChange}
          onSelect={onPlayerASelect}
          onCloseDropdown={onClosePlayerADropdown}
          activeIndex={playerAActiveIndex}
          onActiveIndexChange={onPlayerAActiveIndexChange}
          onInputKeyDown={onPlayerAKeyDown}
        />
        <PlayerSelector
          id="compare-player-b"
          label="Player B"
          query={playerBQuery}
          suggestions={playerBSuggestions}
          isSuggesting={isSuggestingB}
          isDropdownOpen={isDropdownOpenB}
          onQueryChange={onPlayerBQueryChange}
          onSelect={onPlayerBSelect}
          onCloseDropdown={onClosePlayerBDropdown}
          activeIndex={playerBActiveIndex}
          onActiveIndexChange={onPlayerBActiveIndexChange}
          onInputKeyDown={onPlayerBKeyDown}
        />
      </div>

      {compareError && (
        <p
          role="alert"
          className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300"
        >
          {compareError}
        </p>
      )}

      {hasBothPlayers ? (
        <>
          <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                  Head-to-head
                </h2>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Compare player profiles and scouting metrics.
                </p>
              </div>
              <button
                type="button"
                disabled={playerA.id === playerB.id}
                onClick={onSwapPlayers}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Swap players
              </button>
            </div>

            <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] md:items-center">
              <PlayerSummary player={summaryPlayerA} side="a" />
              <div className="flex min-w-28 flex-col items-center justify-center rounded-full border border-slate-200 bg-slate-50 px-4 py-3 text-center dark:border-slate-700 dark:bg-slate-800">
                <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Similarity Score
                </span>
                <span className="text-xl font-bold text-slate-900 dark:text-slate-100">
                  {comparisonData
                    ? `${formatNumber(comparisonData.similarity_pct, 2)}%`
                    : isComparing
                      ? "..."
                      : "-"}
                </span>
              </div>
              <PlayerSummary player={summaryPlayerB} side="b" />
            </div>
          </section>

          {comparisonData?.radar_a && comparisonData?.radar_b && (
            <RadarChartComponent
              playerA={{
                name: comparisonData.player_a.player_name,
                position:
                  comparisonData.player_a.primary_pos ||
                  comparisonData.player_a.position?.split(",")[0] ||
                  "-",
                scores: comparisonData.radar_a,
              }}
              playerB={{
                name: comparisonData.player_b.player_name,
                position:
                  comparisonData.player_b.primary_pos ||
                  comparisonData.player_b.position?.split(",")[0] ||
                  "-",
                scores: comparisonData.radar_b,
              }}
            />
          )}

          {isComparing && (
            <p className="text-center text-sm text-slate-500 dark:text-slate-400">
              Calculating player comparison...
            </p>
          )}

          {comparisonData && (
            <div className="grid gap-4 lg:grid-cols-2">
              {COMPARE_METRIC_GROUPS.map((group) => (
                <section
                  key={group.label}
                  className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-5"
                >
                  <h3 className="border-b border-slate-100 pb-3 text-base font-semibold text-slate-900 dark:border-slate-800 dark:text-slate-100">
                    {group.label}
                  </h3>
                  <div className="space-y-4">
                    {group.metrics.map((metric) => (
                      <MetricRow
                        key={metric.key}
                        metric={metric}
                        playerA={comparisonData.player_a}
                        playerB={comparisonData.player_b}
                      />
                    ))}
                  </div>
                </section>
              ))}
            </div>
          )}
        </>
      ) : (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white px-4 py-10 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400">
          Select two players to compare their scouting profiles.
        </div>
      )}
    </section>
  );
}
