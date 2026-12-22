import { useState } from "react";

const RADAR_AXES = [
  { key: "finishing", label: "Finishing" },
  { key: "creativity", label: "Creativity" },
  { key: "progression", label: "Progression" },
  { key: "possession", label: "Possession" },
  { key: "defense", label: "Defense" },
];

const VIEW_WIDTH = 520;
const VIEW_HEIGHT = 460;
const CENTER_X = 260;
const CENTER_Y = 225;
const CHART_RADIUS = 135;
const LABEL_RADIUS = 168;
const RING_LEVELS = [25, 50, 75, 100];

function getPoint(index, radius) {
  const angle = (-90 + index * 72) * (Math.PI / 180);
  return {
    x: CENTER_X + Math.cos(angle) * radius,
    y: CENTER_Y + Math.sin(angle) * radius,
  };
}

function getScore(scores, key) {
  const score = Number(scores?.[key]);
  return Number.isFinite(score) ? Math.min(100, Math.max(0, score)) : 0;
}

function getPolygonPoints(scores) {
  return RADAR_AXES.map((axis, index) => {
    const point = getPoint(
      index,
      (getScore(scores, axis.key) / 100) * CHART_RADIUS
    );
    return `${point.x},${point.y}`;
  }).join(" ");
}

function AxisAnnotation({ axis, index, scoreA, scoreB }) {
  const labelPoint = getPoint(index, LABEL_RADIUS);
  const horizontalDirection = Math.cos(
    (-90 + index * 72) * (Math.PI / 180)
  );
  const textAnchor =
    horizontalDirection > 0.25
      ? "start"
      : horizontalDirection < -0.25
        ? "end"
        : "middle";
  const badgeStartX =
    textAnchor === "start"
      ? labelPoint.x
      : textAnchor === "end"
        ? labelPoint.x - 67
        : labelPoint.x - 33.5;
  const badgeY = labelPoint.y + 8;

  return (
    <g>
      <text
        x={labelPoint.x}
        y={labelPoint.y}
        textAnchor={textAnchor}
        className="fill-slate-600 dark:fill-slate-300"
        fontSize="11"
        fontWeight="600"
      >
        {axis.label}
      </text>
      <rect
        x={badgeStartX}
        y={badgeY}
        width="31"
        height="17"
        rx="8.5"
        fill="#10b981"
      />
      <text
        x={badgeStartX + 15.5}
        y={badgeY + 12}
        textAnchor="middle"
        fill="white"
        fontSize="9"
        fontWeight="700"
      >
        {scoreA}%
      </text>
      <rect
        x={badgeStartX + 36}
        y={badgeY}
        width="31"
        height="17"
        rx="8.5"
        fill="#3b82f6"
      />
      <text
        x={badgeStartX + 51.5}
        y={badgeY + 12}
        textAnchor="middle"
        fill="white"
        fontSize="9"
        fontWeight="700"
      >
        {scoreB}%
      </text>
    </g>
  );
}

export default function RadarChart({ playerA, playerB }) {
  const [isVisible, setIsVisible] = useState(true);
  const scoresA = RADAR_AXES.map((axis) => getScore(playerA.scores, axis.key));
  const scoresB = RADAR_AXES.map((axis) => getScore(playerB.scores, axis.key));
  const polygonA = getPolygonPoints(playerA.scores);
  const polygonB = getPolygonPoints(playerB.scores);

  return (
    <section className="mx-auto w-full max-w-xl rounded-2xl border border-slate-200 bg-white p-3 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-4">
      <div className="mb-1 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            Attribute Overview
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Percentile rank among players with the same primary position.
          </p>
        </div>
        <button
          type="button"
          aria-expanded={isVisible}
          onClick={() => setIsVisible((visible) => !visible)}
          className="shrink-0 rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          {isVisible ? "Hide" : "Show"}
        </button>
      </div>

      {isVisible && (
        <>
          <div className="mb-1 flex flex-wrap justify-center gap-x-5 gap-y-2 text-xs text-slate-600 dark:text-slate-300">
            <span className="inline-flex max-w-full items-center gap-2">
              <span
                aria-hidden="true"
                className="h-2.5 w-2.5 shrink-0 rounded-full bg-emerald-500"
              />
              <span className="truncate">
                {playerA.name} ({playerA.position})
              </span>
            </span>
            <span className="inline-flex max-w-full items-center gap-2">
              <span
                aria-hidden="true"
                className="h-2.5 w-2.5 shrink-0 rounded-full bg-blue-500"
              />
              <span className="truncate">
                {playerB.name} ({playerB.position})
              </span>
            </span>
          </div>

          <svg
            viewBox={`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`}
            role="img"
            aria-label={`Position-aware attribute percentiles for ${playerA.name} and ${playerB.name}`}
            className="mx-auto h-auto w-full max-w-[460px]"
          >
            {RING_LEVELS.map((level) => {
              const radius = (level / 100) * CHART_RADIUS;
              const points = RADAR_AXES.map((_, index) => {
                const point = getPoint(index, radius);
                return `${point.x},${point.y}`;
              }).join(" ");

              return (
                <g key={level}>
                  <polygon
                    points={points}
                    fill="none"
                    className="stroke-slate-200 dark:stroke-slate-700"
                    strokeWidth="1"
                  />
                  <text
                    x={CENTER_X + 4}
                    y={CENTER_Y - radius + 4}
                    className="fill-slate-400 dark:fill-slate-500"
                    fontSize="8"
                  >
                    {level}
                  </text>
                </g>
              );
            })}

            {RADAR_AXES.map((axis, index) => {
              const outerPoint = getPoint(index, CHART_RADIUS);
              return (
                <line
                  key={axis.key}
                  x1={CENTER_X}
                  y1={CENTER_Y}
                  x2={outerPoint.x}
                  y2={outerPoint.y}
                  className="stroke-slate-200 dark:stroke-slate-700"
                  strokeWidth="1"
                />
              );
            })}

            <polygon
              points={polygonA}
              fill="#10b981"
              fillOpacity="0.16"
              stroke="#10b981"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            <polygon
              points={polygonB}
              fill="#3b82f6"
              fillOpacity="0.16"
              stroke="#3b82f6"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />

            {RADAR_AXES.map((axis, index) => {
              const pointA = getPoint(
                index,
                (scoresA[index] / 100) * CHART_RADIUS
              );
              const pointB = getPoint(
                index,
                (scoresB[index] / 100) * CHART_RADIUS
              );

              return (
                <g key={`${axis.key}-vertices`}>
                  <circle
                    cx={pointA.x}
                    cy={pointA.y}
                    r="3.5"
                    fill="#10b981"
                    stroke="white"
                    strokeWidth="1"
                  />
                  <circle
                    cx={pointB.x}
                    cy={pointB.y}
                    r="3.5"
                    fill="#3b82f6"
                    stroke="white"
                    strokeWidth="1"
                  />
                </g>
              );
            })}

            {RADAR_AXES.map((axis, index) => (
              <AxisAnnotation
                key={`${axis.key}-annotation`}
                axis={axis}
                index={index}
                scoreA={scoresA[index]}
                scoreB={scoresB[index]}
              />
            ))}
          </svg>
        </>
      )}
    </section>
  );
}