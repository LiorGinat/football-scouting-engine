import {
  LIMIT_OPTIONS,
  POSITION_OPTIONS,
} from "../constants/scouting.js";

const fieldClassName =
  "rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 transition-colors focus:border-emerald-600 focus:outline-none focus:ring-1 focus:ring-emerald-600 dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:focus:border-emerald-500 dark:focus:ring-emerald-500";

export default function SimilarityFilters({
  maxAge,
  positionFilter,
  league,
  leagues,
  min90s,
  limit,
  isLoading,
  isLoadingLeagues,
  onMaxAgeChange,
  onPositionChange,
  onLeagueChange,
  onMin90sChange,
  onLimitChange,
  onApply,
  onReset,
}) {
  return (
    <form
      onSubmit={onApply}
      noValidate
      className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6"
    >
      <label className="flex flex-col gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-400">
        Max Age
        <input
          type="number"
          min="15"
          max="45"
          step="1"
          value={maxAge}
          onChange={(event) => onMaxAgeChange(event.target.value)}
          placeholder="Any age"
          className={fieldClassName}
        />
      </label>

      <label className="flex flex-col gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-400">
        Position
        <select
          value={positionFilter}
          onChange={(event) => onPositionChange(event.target.value)}
          className={fieldClassName}
        >
          {POSITION_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>

      <label className="flex flex-col gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-400">
        League
        <select
          value={league}
          onChange={(event) => onLeagueChange(event.target.value)}
          disabled={isLoadingLeagues}
          className={fieldClassName}
        >
          <option value="">
            {isLoadingLeagues ? "Loading leagues..." : "All Leagues"}
          </option>
          {leagues.map((leagueName) => (
            <option key={leagueName} value={leagueName}>
              {leagueName}
            </option>
          ))}
        </select>
      </label>

      <label className="flex flex-col gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-400">
        Minimum 90s
        <select
          value={min90s}
          onChange={(event) => onMin90sChange(event.target.value)}
          className={fieldClassName}
        >
          <option value="">Any</option>
          {[5, 10, 15, 20].map((minimum) => (
            <option key={minimum} value={minimum}>
              {minimum}+
            </option>
          ))}
        </select>
      </label>

      <label className="flex flex-col gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-400">
        Results
        <select
          value={limit}
          onChange={(event) => onLimitChange(Number(event.target.value))}
          className={fieldClassName}
        >
          {LIMIT_OPTIONS.map((option) => (
            <option key={option} value={option}>
              Top {option}
            </option>
          ))}
        </select>
      </label>

      <div className="flex items-end gap-2">
        <button
          type="submit"
          disabled={isLoading}
          className="flex-1 cursor-pointer rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 dark:hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Apply
        </button>
        <button
          type="button"
          onClick={onReset}
          disabled={isLoading}
          className="cursor-pointer rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:border-slate-400 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:border-slate-500 dark:hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Reset
        </button>
      </div>
    </form>
  );
}
