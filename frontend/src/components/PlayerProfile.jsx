import { useEffect, useRef } from "react";
import { TABLE_METRIC_GROUPS } from "../constants/scouting";
import { formatNumber, formatStatDelta } from "../utils/format";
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
  const formatted = formatNumber(value, metric.format?.decimals ?? 2);
  return formatted === "-" ? formatted : `${formatted}${metric.format?.suffix || ""}`;
}

function MetricRow({ metric, profileData }) {
  const value = getNumericValue(profileData[metric.key]);
  const average = getNumericValue(
    profileData.position_avg_metrics?.[metric.key]
  );
  const deltaResult =
    value !== null && average !== null
      ? formatStatDelta(
          value,
          average,
          metric.format?.decimals ?? 2,
          metric.format?.suffix || ""
        )
      : null;
  const deltaClasses =
    deltaResult?.tone === "positive"
      ? "text-emerald-700 dark:text-emerald-300"
      : deltaResult?.tone === "negative"
        ? "text-rose-700 dark:text-rose-300"
        : "text-slate-500 dark:text-slate-400";
  const deltaLabel = deltaResult?.text || "-";

  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 border-b border-slate-100 py-3 last:border-0 dark:border-slate-800">
      <div className="min-w-0">
        <div className="flex items-center gap-1.5">
          <span className="truncate text-sm font-medium text-slate-800 dark:text-slate-200">
            {metric.label}
          </span>
          <MetricInfo description={metric.description} placement="left" />
        </div>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Position avg: {formatMetricValue(average, metric)}
        </p>
      </div>
      <div className="text-right">
        <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
          {formatMetricValue(profileData[metric.key], metric)}
        </p>
        <p className={`mt-1 text-xs font-medium ${deltaClasses}`}>
          {deltaLabel}
        </p>
      </div>
    </div>
  );
}

function ProfileSearch({
  query,
  suggestions,
  isSuggesting,
  isDropdownOpen,
  searchError,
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
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <label
        htmlFor="profile-player-search"
        className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-300"
      >
        Search Player
      </label>
      <div className="relative">
        <input
          id="profile-player-search"
          type="text"
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          onBlur={onCloseDropdown}
          onKeyDown={onInputKeyDown}
          placeholder="Type a player name..."
          autoComplete="off"
          aria-autocomplete="list"
          aria-expanded={showDropdown}
          aria-controls="profile-player-suggestions"
          aria-activedescendant={
            activeIndex >= 0
              ? `profile-player-option-${activeIndex}`
              : undefined
          }
          className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-slate-900 placeholder-slate-400 transition-colors focus:border-emerald-600 focus:outline-none focus:ring-1 focus:ring-emerald-600 dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:placeholder-slate-500 dark:focus:border-emerald-500 dark:focus:ring-emerald-500"
        />
        {showDropdown && (
          <div
            id="profile-player-suggestions"
            role="listbox"
            className="absolute left-0 right-0 top-full z-30 mt-1 max-h-72 overflow-y-auto rounded-lg border border-slate-200 bg-white py-1 shadow-lg dark:border-slate-700 dark:bg-slate-900"
          >
            {isSuggesting ? (
              <p className="px-4 py-3 text-sm text-slate-500 dark:text-slate-400">
                Searching...
              </p>
            ) : searchError ? (
              <p
                role="alert"
                className="px-4 py-3 text-sm text-rose-700 dark:text-rose-300"
              >
                {searchError}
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
                  id={`profile-player-option-${index}`}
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
                  <span className="truncate font-medium">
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
    </div>
  );
}

export default function PlayerProfile({
  profileData,
  RadarChartComponent,
  onFindSimilar,
  onCompare,
  profileSearchQuery,
  profileSearchSuggestions,
  isSuggestingProfile,
  isProfileSearchDropdownOpen,
  profileSearchError,
  isLoadingProfile,
  profileError,
  onProfileSearchQueryChange,
  onProfileSearchSelect,
  onCloseProfileSearchDropdown,
  profileSearchActiveIndex,
  onProfileSearchActiveIndexChange,
  onProfileSearchKeyDown,
}) {
  const primaryPosition = profileData
    ? (profileData.primary_position || profileData.position || "")
        .split(",")[0]
        .trim() ||
      "-"
    : "-";

  return (
    <section className="space-y-4">
      <ProfileSearch
        query={profileSearchQuery}
        suggestions={profileSearchSuggestions}
        isSuggesting={isSuggestingProfile}
        isDropdownOpen={isProfileSearchDropdownOpen}
        searchError={profileSearchError}
        onQueryChange={onProfileSearchQueryChange}
        onSelect={onProfileSearchSelect}
        onCloseDropdown={onCloseProfileSearchDropdown}
        activeIndex={profileSearchActiveIndex}
        onActiveIndexChange={onProfileSearchActiveIndexChange}
        onInputKeyDown={onProfileSearchKeyDown}
      />

      {!profileData ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white px-4 py-10 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400">
          {profileError ? (
            <p role="alert" className="text-rose-700 dark:text-rose-300">
              {profileError}
            </p>
          ) : isLoadingProfile ? (
            "Loading player profile..."
          ) : (
            "Search for a player above or select one from the Scatter Plot."
          )}
        </div>
      ) : (
        <>
          <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                    {profileData.name}
                  </h2>
                  <PositionBadges
                    positions={
                      profileData.position ||
                      profileData.primary_position ||
                      primaryPosition
                    }
                  />
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
                  <span className="inline-flex items-center gap-1.5">
                    <TeamLogo name={profileData.squad} size={24} />
                    <span>{profileData.squad}</span>
                  </span>
                  {profileData.league && (
                    <span className="inline-flex items-center gap-1.5">
                      {profileData.squad && <span aria-hidden="true">·</span>}
                      <LeagueLogo name={profileData.league} size={18} />
                      <span>{profileData.league}</span>
                    </span>
                  )}
                </div>
                <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                  Age {formatNumber(profileData.age, 0)} · 90s{" "}
                  {formatNumber(profileData.n90s, 1)}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => onFindSimilar(profileData)}
                  className="rounded-lg border border-emerald-300 px-3 py-2 text-sm font-medium text-emerald-800 transition-colors hover:bg-emerald-50 dark:border-emerald-800 dark:text-emerald-300 dark:hover:bg-emerald-950/50"
                >
                  Find Similar
                </button>
                <button
                  type="button"
                  onClick={() => onCompare(profileData)}
                  className="rounded-lg border border-blue-300 px-3 py-2 text-sm font-medium text-blue-800 transition-colors hover:bg-blue-50 dark:border-blue-800 dark:text-blue-300 dark:hover:bg-blue-950/50"
                >
                  Compare
                </button>
              </div>
            </div>
          </section>

          {profileData.radar && profileData.league_avg_radar && (
            <RadarChartComponent
              playerA={{
                name: profileData.name,
                position: primaryPosition,
                scores: profileData.radar,
              }}
              playerB={{
                name: "Position Avg",
                position: primaryPosition,
                scores: profileData.league_avg_radar,
              }}
            />
          )}

          <div className="grid gap-4 lg:grid-cols-2">
            {TABLE_METRIC_GROUPS.map((group) => (
              <section
                key={group.label}
                className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-5"
              >
                <h3 className="mb-1 border-b border-slate-100 pb-3 text-base font-semibold text-slate-900 dark:border-slate-800 dark:text-slate-100">
                  {group.label}
                </h3>
                {group.metrics.map((metric) => (
                  <MetricRow
                    key={metric.key}
                    metric={metric}
                    profileData={profileData}
                  />
                ))}
              </section>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
