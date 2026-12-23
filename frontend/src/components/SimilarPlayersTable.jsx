import { formatNumber, formatStatDelta } from "../utils/format";
import MetricInfo from "../utils/MetricInfo";
import PositionBadges from "./PositionBadges";

const DELTA_COLORS = {
  dark: {
    positive: "#34d399",
    negative: "#fb7185",
    neutral: "#64748b",
  },
  light: {
    positive: "#059669",
    negative: "#e11d48",
    neutral: "#64748b",
  },
};

function ColumnsControl({
  metricGroups,
  selectedColumnKeys,
  isColumnsPopoverOpen,
  onToggleColumnsPopover,
  onToggleColumn,
  onResetColumns,
}) {
  return (
    <div className="flex justify-end">
      <div className="relative" data-columns-popover>
        <button
          type="button"
          aria-expanded={isColumnsPopoverOpen}
          aria-haspopup="dialog"
          onClick={onToggleColumnsPopover}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          Columns ({selectedColumnKeys.length}/6)
        </button>
        {isColumnsPopoverOpen && (
          <div
            role="dialog"
            aria-label="Customize similarity table columns"
            className="absolute right-0 top-full z-40 mt-2 w-[40rem] max-w-[calc(100vw-2rem)] rounded-xl border border-slate-200 bg-white p-4 shadow-xl dark:border-slate-700 dark:bg-slate-900"
          >
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Customize Columns
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Choose between 1 and 6 metrics.
                </p>
              </div>
              <span className="whitespace-nowrap text-xs font-medium text-slate-500 dark:text-slate-400">
                {selectedColumnKeys.length}/6 selected
              </span>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              {metricGroups.map((group) => (
                <section
                  key={group.label}
                  className="rounded-lg border border-slate-100 p-3 dark:border-slate-800"
                >
                  <h4 className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    {group.label}
                  </h4>
                  <div className="grid grid-cols-2 gap-x-2 gap-y-1">
                    {group.metrics.map((metric) => {
                      const isSelected = selectedColumnKeys.includes(
                        metric.key
                      );
                      const isDisabled = isSelected
                        ? selectedColumnKeys.length <= 1
                        : selectedColumnKeys.length >= 6;

                      return (
                        <div
                          key={metric.key}
                          className="flex min-w-0 items-center gap-1"
                        >
                          <label
                            htmlFor={`table-column-${metric.key}`}
                            className={`flex min-w-0 flex-1 items-center gap-1.5 rounded px-1 py-1 text-xs ${
                              isDisabled
                                ? "cursor-not-allowed text-slate-400 dark:text-slate-500"
                                : "cursor-pointer text-slate-700 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800"
                            }`}
                          >
                            <input
                              id={`table-column-${metric.key}`}
                              type="checkbox"
                              checked={isSelected}
                              disabled={isDisabled}
                              onChange={() => onToggleColumn(metric.key)}
                              className="h-3.5 w-3.5 shrink-0 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 disabled:cursor-not-allowed dark:border-slate-600 dark:bg-slate-800"
                            />
                            <span className="truncate">{metric.label}</span>
                          </label>
                          <MetricInfo
                            description={metric.description}
                            placement="center"
                          />
                        </div>
                      );
                    })}
                  </div>
                </section>
              ))}
            </div>

            <div className="mt-4 flex justify-end border-t border-slate-100 pt-3 dark:border-slate-800">
              <button
                type="button"
                onClick={onResetColumns}
                className="rounded-lg px-3 py-2 text-sm font-semibold text-emerald-700 transition-colors hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-950/40"
              >
                Reset to Default
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function SimilarPlayersTable({
  players,
  targetPlayer,
  activeColumns,
  metricGroups,
  selectedColumnKeys,
  isColumnsPopoverOpen,
  theme = "dark",
  isLoading,
  onSelectPlayer,
  onComparePlayer,
  onToggleColumnsPopover,
  onToggleColumn,
  onResetColumns,
}) {
  const deltaColors = DELTA_COLORS[theme] || DELTA_COLORS.dark;
  const columns = activeColumns;
  const columnsControl = (
    <ColumnsControl
      metricGroups={metricGroups}
      selectedColumnKeys={selectedColumnKeys}
      isColumnsPopoverOpen={isColumnsPopoverOpen}
      onToggleColumnsPopover={onToggleColumnsPopover}
      onToggleColumn={onToggleColumn}
      onResetColumns={onResetColumns}
    />
  );

  return (
    <section className="space-y-3">
      {columnsControl}
      {isLoading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600 transition-colors dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-400">
          Loading similar players...
        </div>
      ) : !players || players.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600 transition-colors dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-400">
          No players matched the current filters.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white transition-colors dark:border-slate-800 dark:bg-slate-900/70">
      <table className="w-full table-fixed border-collapse text-left text-sm">
        <colgroup>
          <col className="w-[3.5rem]" />
          <col className="w-[14rem]" />
          <col className="w-[4.5rem]" />
          <col className="w-auto" />
          <col className="w-[3.5rem]" />
          <col className="w-[4rem]" />
          {columns.map((column) => (
            <col key={column.key} className="w-[5rem]" />
          ))}
          <col className="w-[12rem]" />
          <col className="w-[6.5rem]" />
        </colgroup>
        <thead>
          <tr className="border-b border-slate-200 text-xs uppercase tracking-wider text-slate-600 dark:border-slate-800 dark:text-slate-400">
            <th className="whitespace-nowrap py-3 pl-5 pr-4 font-medium">
              #
            </th>
            <th className="whitespace-nowrap px-4 py-3 font-medium">Player</th>
            <th className="whitespace-nowrap px-3 py-3 font-medium">Pos</th>
            <th className="whitespace-nowrap px-3 py-3 font-medium">Squad</th>
            <th className="whitespace-nowrap px-4 py-3 font-medium">Age</th>
            <th className="whitespace-nowrap px-4 py-3 font-medium">90s</th>
            {columns.map((col, index) => (
              <th
                key={col.key}
                className="whitespace-nowrap px-4 py-3 font-medium"
              >
                <span className="inline-flex items-center gap-1.5">
                  {col.label}
                  <MetricInfo
                    description={col.description}
                    placement={
                      index < Math.ceil(columns.length / 2) ? "left" : "right"
                    }
                  />
                </span>
              </th>
            ))}
            <th className="min-w-[12rem] whitespace-nowrap py-3 pl-8 pr-5 font-medium">
              Similarity
            </th>
            <th className="whitespace-nowrap px-4 py-3 font-medium">
              Compare
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200 dark:divide-slate-800/70">
          {targetPlayer && (
            <tr
              style={{
                backgroundColor:
                  theme === "light"
                    ? "rgba(16, 185, 129, 0.12)"
                    : "rgba(16, 185, 129, 0.08)",
                borderBottom:
                  theme === "light"
                    ? "1px solid rgba(5, 150, 105, 0.35)"
                    : "1px solid rgba(52, 211, 153, 0.35)",
              }}
            >
              <td className="whitespace-nowrap py-3 pl-5 pr-4 font-semibold text-emerald-700 dark:text-emerald-400">
                —
              </td>
              <td className="whitespace-nowrap px-4 py-3 font-semibold text-slate-900 dark:text-slate-100">
                <span className="inline-flex max-w-full items-center gap-2">
                  <span
                    className="whitespace-nowrap"
                    title={targetPlayer.player_name}
                  >
                    {targetPlayer.player_name}
                  </span>
                  <span
                    style={{
                      fontSize: "0.65rem",
                      fontWeight: 600,
                      textTransform: "uppercase",
                      letterSpacing: "0.05em",
                      color: theme === "light" ? "#047857" : "#34d399",
                      border:
                        theme === "light"
                          ? "1px solid rgba(4, 120, 87, 0.45)"
                          : "1px solid rgba(52, 211, 153, 0.45)",
                      borderRadius: "4px",
                      padding: "1px 5px",
                    }}
                  >
                    Target
                  </span>
                </span>
              </td>
              <td className="whitespace-nowrap px-3 py-3">
                <PositionBadges
                  positions={targetPlayer.position || targetPlayer.primary_pos}
                  stacked
                />
              </td>
                <td className="whitespace-nowrap px-3 py-3 text-slate-700 dark:text-slate-300">
                <span
                  className="block max-w-[8rem] truncate whitespace-nowrap"
                  title={targetPlayer.squad}
                >
                  {targetPlayer.squad}
                </span>
              </td>
              <td className="whitespace-nowrap px-4 py-3 text-slate-700 tabular-nums dark:text-slate-300">
                {formatNumber(targetPlayer.age, 0)}
              </td>
              <td className="whitespace-nowrap px-4 py-3 text-slate-700 tabular-nums dark:text-slate-300">
                {formatNumber(targetPlayer.total_90s, 1)}
              </td>
              {columns.map((col) => {
                const value = targetPlayer[col.key];
                const suffix = col.suffix || "";
                const formattedValue = formatNumber(value, col.decimals);

                return (
                  <td
                    key={col.key}
                    className="whitespace-nowrap px-4 py-3 font-semibold text-slate-900 tabular-nums dark:text-slate-100"
                  >
                    {formattedValue === "-"
                      ? "-"
                      : `${formattedValue}${suffix}`}
                  </td>
                );
              })}
              <td className="min-w-[12rem] whitespace-nowrap py-3 pl-8 pr-5">
                <div className="flex items-center gap-3">
                  <div className="h-2 w-20 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                    <div
                      className="h-full rounded-full bg-emerald-500"
                      style={{ width: "100%" }}
                    />
                  </div>
                  <span className="whitespace-nowrap font-semibold text-emerald-700 tabular-nums dark:text-emerald-400">
                    100.00%
                  </span>
                </div>
              </td>
              <td className="px-4 py-3" />
            </tr>
          )}

          {players.map((player, index) => {
            const parsedSimilarity = parseFloat(
              String(player.similarity_pct ?? "")
            );
            const clampedWidth = Number.isFinite(parsedSimilarity)
              ? Math.min(100, Math.max(0, parsedSimilarity))
              : 0;

            return (
              <tr
                key={player.id}
                onClick={() => onSelectPlayer(player)}
                className="cursor-pointer transition-colors hover:bg-slate-100 dark:hover:bg-slate-800/60"
              >
                <td className="whitespace-nowrap py-3 pl-5 pr-4 text-slate-600 tabular-nums dark:text-slate-400">
                  {index + 1}
                </td>
                <td className="whitespace-nowrap px-4 py-3 font-semibold text-slate-900 dark:text-slate-100">
                  <span
                    className="block whitespace-nowrap"
                    title={player.player_name}
                  >
                    {player.player_name}
                  </span>
                </td>
                <td className="whitespace-nowrap px-3 py-3">
                  <PositionBadges
                    positions={player.position || player.primary_pos}
                    stacked
                  />
                </td>
                  <td className="whitespace-nowrap px-3 py-3 text-slate-700 dark:text-slate-300">
                  <span
                    className="block max-w-[8rem] truncate whitespace-nowrap"
                    title={player.squad}
                  >
                    {player.squad}
                  </span>
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-slate-700 tabular-nums dark:text-slate-300">
                  {formatNumber(player.age, 0)}
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-slate-700 tabular-nums dark:text-slate-300">
                  {formatNumber(player.total_90s, 1)}
                </td>
                {columns.map((col) => {
                  const value = player[col.key];
                  const suffix = col.suffix || "";
                  const formattedValue = formatNumber(value, col.decimals);
                  const delta = formatStatDelta(
                    value,
                    targetPlayer?.[col.key],
                    col.decimals,
                    suffix
                  );

                  return (
                    <td
                      key={col.key}
                      className="whitespace-nowrap px-4 py-3 text-slate-700 dark:text-slate-300"
                    >
                      <span
                        className="tabular-nums"
                        style={{
                          display: "inline-flex",
                          alignItems: "baseline",
                          gap: "6px",
                        }}
                      >
                        <span>
                          {formattedValue === "-"
                            ? "-"
                            : `${formattedValue}${suffix}`}
                        </span>
                        {delta && (
                          <span
                            style={{
                              fontSize: "0.75rem",
                              fontWeight: 500,
                              color:
                                deltaColors[delta.tone] ||
                                deltaColors.neutral,
                            }}
                          >
                            {delta.text}
                          </span>
                        )}
                      </span>
                    </td>
                  );
                })}
                <td className="min-w-[12rem] whitespace-nowrap py-3 pl-8 pr-5">
                  <div className="flex items-center gap-3">
                    <div className="h-2 w-20 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                      <div
                        className="h-full rounded-full bg-emerald-500 transition-all"
                        style={{ width: `${clampedWidth}%` }}
                      />
                    </div>
                    <span className="whitespace-nowrap font-semibold text-emerald-700 tabular-nums dark:text-emerald-400">
                      {formatNumber(player.similarity_pct, 2)}%
                    </span>
                  </div>
                </td>
                <td className="whitespace-nowrap px-3 py-3">
                  <button
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation();
                      onComparePlayer(player);
                    }}
                    className="rounded-md border border-emerald-300 px-2.5 py-1 text-xs font-medium text-emerald-700 transition-colors hover:bg-emerald-50 focus:outline-none focus:ring-2 focus:ring-emerald-500 dark:border-emerald-800 dark:text-emerald-300 dark:hover:bg-emerald-950/50"
                    aria-label={`Compare ${player.player_name} with ${targetPlayer?.player_name}`}
                  >
                    Compare
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
        </div>
      )}
    </section>
  );
}