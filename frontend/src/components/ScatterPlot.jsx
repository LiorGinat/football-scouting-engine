const VIEW_WIDTH = 840;
const VIEW_HEIGHT = 520;
const PLOT_LEFT = 82;
const PLOT_TOP = 34;
const PLOT_WIDTH = 710;
const PLOT_HEIGHT = 390;
const TICK_COUNT = 4;

function getNumericValue(value) {
  if (value === null || value === undefined || value === "") {
    return null;
  }

  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : null;
}

function getDomain(values) {
  if (values.length === 0) {
    return { min: 0, max: 1 };
  }

  const min = Math.min(0, ...values);
  const valueMax = Math.max(0, ...values);
  const range = valueMax - min;

  if (range === 0) {
    return { min, max: min + 1 };
  }

  return { min, max: valueMax + range * 0.05 };
}

function formatTick(value) {
  return Number(value.toFixed(2)).toString();
}

function formatAge(age) {
  return age === null || age === undefined ? "-" : age;
}

export default function ScatterPlot({
  data,
  highlightedPlayers = [],
  activePoint,
  metricLabels,
  metricDescriptions,
  onSelectPoint,
  onClosePoint,
  onViewProfile,
  onFindSimilar,
  onCompare,
}) {
  const points = data.points.filter(
    (point) =>
      getNumericValue(point.x) !== null && getNumericValue(point.y) !== null
  );
  const xMetricLabel = metricLabels[data.x_metric] || data.x_metric;
  const yMetricLabel = metricLabels[data.y_metric] || data.y_metric;
  const xDomain = getDomain(points.map((point) => Number(point.x)));
  const yDomain = getDomain(points.map((point) => Number(point.y)));
  const xRange = xDomain.max - xDomain.min;
  const yRange = yDomain.max - yDomain.min;
  const xScale = (value) =>
    PLOT_LEFT + ((value - xDomain.min) / xRange) * PLOT_WIDTH;
  const yScale = (value) =>
    PLOT_TOP + PLOT_HEIGHT - ((value - yDomain.min) / yRange) * PLOT_HEIGHT;
  const normalizedHighlights = highlightedPlayers
    .slice(0, 2)
    .map((playerName) => playerName.trim().toLowerCase());
  const peerPoints = points.filter(
    (point) =>
      !normalizedHighlights.includes(point.name.trim().toLowerCase())
  );
  const highlightedPoints = points.flatMap((point) => {
    const slot = normalizedHighlights.findIndex(
      (playerName) => playerName && playerName === point.name.trim().toLowerCase()
    );
    return slot < 0 ? [] : [{ point, slot }];
  });
  const selectedPoint = activePoint
    ? points.find((point) => point.id === activePoint.id)
    : null;
  const selectedPointX = selectedPoint
    ? xScale(Number(selectedPoint.x))
    : null;
  const selectedPointY = selectedPoint
    ? yScale(Number(selectedPoint.y))
    : null;
  const actionCardWidth = 264;
  const actionCardHeight = 178;
  const actionCardX =
    selectedPointX === null
      ? 0
      : Math.min(
          Math.max(
            selectedPointX < VIEW_WIDTH / 2
              ? selectedPointX + 14
              : selectedPointX - actionCardWidth - 14,
            4
          ),
          VIEW_WIDTH - actionCardWidth - 4
        );
  const actionCardY =
    selectedPointY === null
      ? 0
      : Math.min(
          Math.max(
            selectedPointY < VIEW_HEIGHT / 2
              ? selectedPointY + 12
              : selectedPointY - actionCardHeight - 12,
            4
          ),
          VIEW_HEIGHT - actionCardHeight - 4
        );

  function handlePointKeyDown(event, point) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onSelectPoint(point);
    }
  }

  if (points.length === 0) {
    return (
      <section className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
        No players match the selected scatter plot filters.
      </section>
    );
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            {yMetricLabel} vs. {xMetricLabel}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {points.length} players · dashed lines show filtered averages
          </p>
        </div>
        <div className="flex flex-wrap gap-3 text-xs text-slate-600 dark:text-slate-300">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-slate-500" />
            Players
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
            {normalizedHighlights[0] ? highlightedPlayers[0] : "Player A"}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-blue-500" />
            {normalizedHighlights[1] ? highlightedPlayers[1] : "Player B"}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-5 border-t border-dashed border-amber-500" />
            Average
          </span>
        </div>
      </div>

      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`}
          role="img"
          aria-label={`Scatter plot of ${yMetricLabel} against ${xMetricLabel}`}
          className="h-auto min-w-[640px] w-full"
        >
          {Array.from({ length: TICK_COUNT + 1 }, (_, index) => {
            const ratio = index / TICK_COUNT;
            const x = PLOT_LEFT + ratio * PLOT_WIDTH;
            const y = PLOT_TOP + PLOT_HEIGHT - ratio * PLOT_HEIGHT;
            const xValue = xDomain.min + ratio * xRange;
            const yValue = yDomain.min + ratio * yRange;

            return (
              <g key={`grid-${index}`}>
                <line
                  x1={x}
                  y1={PLOT_TOP}
                  x2={x}
                  y2={PLOT_TOP + PLOT_HEIGHT}
                  className="stroke-slate-200 dark:stroke-slate-700"
                  strokeWidth="1"
                />
                <line
                  x1={PLOT_LEFT}
                  y1={y}
                  x2={PLOT_LEFT + PLOT_WIDTH}
                  y2={y}
                  className="stroke-slate-200 dark:stroke-slate-700"
                  strokeWidth="1"
                />
                <text
                  x={x}
                  y={PLOT_TOP + PLOT_HEIGHT + 22}
                  textAnchor="middle"
                  className="fill-slate-500 dark:fill-slate-400"
                  fontSize="11"
                >
                  {formatTick(xValue)}
                </text>
                <text
                  x={PLOT_LEFT - 12}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-slate-500 dark:fill-slate-400"
                  fontSize="11"
                >
                  {formatTick(yValue)}
                </text>
              </g>
            );
          })}

          <line
            x1={PLOT_LEFT}
            y1={PLOT_TOP + PLOT_HEIGHT}
            x2={PLOT_LEFT + PLOT_WIDTH}
            y2={PLOT_TOP + PLOT_HEIGHT}
            className="stroke-slate-500 dark:stroke-slate-400"
            strokeWidth="1.5"
          />
          <line
            x1={PLOT_LEFT}
            y1={PLOT_TOP}
            x2={PLOT_LEFT}
            y2={PLOT_TOP + PLOT_HEIGHT}
            className="stroke-slate-500 dark:stroke-slate-400"
            strokeWidth="1.5"
          />

          {getNumericValue(data.avg_x) !== null && (
            <line
              x1={xScale(Number(data.avg_x))}
              y1={PLOT_TOP}
              x2={xScale(Number(data.avg_x))}
              y2={PLOT_TOP + PLOT_HEIGHT}
              stroke="#f59e0b"
              strokeDasharray="6 5"
              strokeWidth="1.5"
            />
          )}
          {getNumericValue(data.avg_y) !== null && (
            <line
              x1={PLOT_LEFT}
              y1={yScale(Number(data.avg_y))}
              x2={PLOT_LEFT + PLOT_WIDTH}
              y2={yScale(Number(data.avg_y))}
              stroke="#f59e0b"
              strokeDasharray="6 5"
              strokeWidth="1.5"
            />
          )}

          {peerPoints.map((point) => {
            const x = xScale(Number(point.x));
            const y = yScale(Number(point.y));

            return (
              <circle
                key={point.id}
                data-scatter-point
                cx={x}
                cy={y}
                r="4"
                fill="#64748b"
                fillOpacity="0.45"
                stroke="#64748b"
                strokeOpacity="0.2"
                strokeWidth="1"
                role="button"
                tabIndex="0"
                aria-label={`View actions for ${point.name}`}
                onClick={() => onSelectPoint(point)}
                onKeyDown={(event) => handlePointKeyDown(event, point)}
                className="cursor-pointer transition-opacity hover:opacity-100 focus:outline-none"
              >
                <title>
                  {point.name}{"\n"}
                  {point.squad} · {point.position}{"\n"}
                  Age: {formatAge(point.age)} · 90s: {point.n90s}{"\n"}
                  {xMetricLabel}: {point.x}{"\n"}
                  {yMetricLabel}: {point.y}
                </title>
              </circle>
            );
          })}

          {highlightedPoints.map(({ point, slot }) => {
            const accent = slot === 0 ? "#10b981" : "#3b82f6";
            const x = xScale(Number(point.x));
            const y = yScale(Number(point.y));
            const labelWidth = Math.max(38, point.name.length * 6 + 10);
            const labelX = Math.min(
              Math.max(x - labelWidth / 2, PLOT_LEFT),
              PLOT_LEFT + PLOT_WIDTH - labelWidth
            );
            const labelY =
              slot === 0
                ? Math.max(PLOT_TOP + 4, y - 25)
                : Math.min(PLOT_TOP + PLOT_HEIGHT - 22, y + 11);

            return (
              <g key={point.id}>
                <circle
                  cx={x}
                  cy={y}
                  r="7"
                  fill={accent}
                  stroke="white"
                  strokeWidth="2"
                  data-scatter-point
                  role="button"
                  tabIndex="0"
                  aria-label={`View actions for ${point.name}`}
                  onClick={() => onSelectPoint(point)}
                  onKeyDown={(event) => handlePointKeyDown(event, point)}
                  className="cursor-pointer"
                >
                  <title>
                    {point.name}{"\n"}
                    {point.squad} · {point.position}{"\n"}
                    Age: {formatAge(point.age)} · 90s: {point.n90s}{"\n"}
                    {xMetricLabel}: {point.x}{"\n"}
                    {yMetricLabel}: {point.y}
                  </title>
                </circle>
                <rect
                  x={labelX}
                  y={labelY}
                  width={labelWidth}
                  height="18"
                  rx="5"
                  fill={accent}
                />
                <text
                  x={labelX + labelWidth / 2}
                  y={labelY + 12.5}
                  textAnchor="middle"
                  fill="white"
                  fontSize="10"
                  fontWeight="700"
                >
                  {point.name}
                </text>
              </g>
            );
          })}

          {selectedPoint && (
            <foreignObject
              x={actionCardX}
              y={actionCardY}
              width={actionCardWidth}
              height={actionCardHeight}
              className="overflow-visible"
            >
              <div
                xmlns="http://www.w3.org/1999/xhtml"
                data-scatter-action-card
                onClick={(event) => event.stopPropagation()}
                className="rounded-xl border border-slate-200 bg-white p-3 text-slate-900 shadow-xl dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="truncate text-sm font-semibold">
                      {selectedPoint.name}
                    </h3>
                    <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                      {[selectedPoint.squad, selectedPoint.position]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  </div>
                  <button
                    type="button"
                    aria-label="Close player actions"
                    onClick={onClosePoint}
                    className="rounded px-1 text-lg leading-none text-slate-400 transition-colors hover:text-slate-700 dark:text-slate-500 dark:hover:text-slate-200"
                  >
                    ×
                  </button>
                </div>
                <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                  Age {formatAge(selectedPoint.age)} · 90s {selectedPoint.n90s}
                </p>
                <p className="mt-1 text-[11px] text-slate-600 dark:text-slate-300">
                  {xMetricLabel}: {selectedPoint.x} · {yMetricLabel}:{" "}
                  {selectedPoint.y}
                </p>
                <div className="mt-3 grid grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      onViewProfile(selectedPoint);
                      onClosePoint();
                    }}
                    className="rounded-md border border-slate-300 px-1.5 py-1.5 text-[10px] font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    View Profile
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onFindSimilar(selectedPoint);
                      onClosePoint();
                    }}
                    className="rounded-md border border-emerald-300 px-1.5 py-1.5 text-[10px] font-medium text-emerald-800 transition-colors hover:bg-emerald-50 dark:border-emerald-800 dark:text-emerald-300 dark:hover:bg-emerald-950/50"
                  >
                    Find Similar
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onCompare(selectedPoint);
                      onClosePoint();
                    }}
                    className="rounded-md border border-blue-300 px-1.5 py-1.5 text-[10px] font-medium text-blue-800 transition-colors hover:bg-blue-50 dark:border-blue-800 dark:text-blue-300 dark:hover:bg-blue-950/50"
                  >
                    Compare
                  </button>
                </div>
              </div>
            </foreignObject>
          )}

          <text
            x={PLOT_LEFT + PLOT_WIDTH / 2}
            y={VIEW_HEIGHT - 18}
            textAnchor="middle"
            className="fill-slate-700 dark:fill-slate-200"
            fontSize="13"
            fontWeight="600"
          >
            {xMetricLabel}
            <title>{metricDescriptions[data.x_metric] || xMetricLabel}</title>
          </text>
          <text
            x="20"
            y={PLOT_TOP + PLOT_HEIGHT / 2}
            textAnchor="middle"
            transform={`rotate(-90 20 ${PLOT_TOP + PLOT_HEIGHT / 2})`}
            className="fill-slate-700 dark:fill-slate-200"
            fontSize="13"
            fontWeight="600"
          >
            {yMetricLabel}
            <title>{metricDescriptions[data.y_metric] || yMetricLabel}</title>
          </text>
        </svg>
      </div>
    </section>
  );
}
