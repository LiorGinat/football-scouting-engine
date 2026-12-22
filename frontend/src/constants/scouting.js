export const DEFAULT_FILTERS = {
  maxAge: "",
  position: "",
  league: "",
  min90s: "",
  limit: 10,
};

export const POSITION_OPTIONS = [
  { value: "", label: "All Positions" },
  { value: "DF", label: "Defender (DF)" },
  { value: "MF", label: "Midfielder (MF)" },
  { value: "FW", label: "Forward (FW)" },
];

export const LIMIT_OPTIONS = [5, 10, 15, 20, 30];

export const METRIC_DESCRIPTIONS = {
  gls_p90: "Goals scored per 90 minutes.",
  xg_p90: "Expected goals per 90 minutes based on shot quality.",
  sh_p90: "Total shots taken per 90 minutes.",
  sot_pct: "Percentage of shots that are on target.",
  ast_p90: "Assists provided per 90 minutes.",
  xag_p90:
    "Expected assisted goals per 90 minutes (xG of shots created by passes).",
  xa_p90:
    "Expected assists per 90 minutes based on pass quality, regardless of shot.",
  kp_p90: "Passes that directly lead to a teammate's shot per 90 minutes.",
  sca_p90:
    "Shot-creating actions (passes, dribbles, fouls drawn) per 90 minutes.",
  prgp_p90:
    "Progressive passes advancing the ball toward the opponent's goal per 90 minutes.",
  prgc_p90: "Progressive carries moving the ball forward per 90 minutes.",
  prgr_p90: "Progressive passes received in advanced areas per 90 minutes.",
  ppa_p90:
    "Completed passes into the opponent's penalty area per 90 minutes.",
  att_pen_p90:
    "Touches inside the opponent's penalty area per 90 minutes.",
  succ_to_p90:
    "Successful take-ons / dribbles past a defender per 90 minutes.",
  cmp_pct: "Percentage of attempted passes completed.",
  tkl_p90: "Tackles attempted/won per 90 minutes.",
  int_p90: "Passes intercepted per 90 minutes.",
  clr_p90: "Clearances made per 90 minutes.",
  blocks_p90: "Shots and passes blocked defensively per 90 minutes.",
  recov_p90: "Loose ball recoveries per 90 minutes.",
  aerial_won_pct: "Percentage of aerial duels won.",
};

const addMetricDescription = (metric) => ({
  ...metric,
  description: METRIC_DESCRIPTIONS[metric.key],
});

const tableMetric = (key, label, decimals = 2, suffix = "") => ({
  key,
  label,
  description: METRIC_DESCRIPTIONS[key],
  format: { decimals, suffix },
});

export const TABLE_METRIC_GROUPS = [
  {
    label: "Finishing",
    metrics: [
      tableMetric("gls_p90", "Gls/90"),
      tableMetric("xg_p90", "xG/90"),
      tableMetric("sh_p90", "Sh/90"),
      tableMetric("sot_pct", "SoT%", 1, "%"),
    ],
  },
  {
    label: "Chance Creation",
    metrics: [
      tableMetric("ast_p90", "Ast/90"),
      tableMetric("xag_p90", "xAG/90"),
      tableMetric("xa_p90", "xA/90"),
      tableMetric("kp_p90", "KP/90"),
      tableMetric("sca_p90", "SCA/90"),
    ],
  },
  {
    label: "Progression & Possession",
    metrics: [
      tableMetric("prgp_p90", "PrgP/90"),
      tableMetric("prgc_p90", "PrgC/90"),
      tableMetric("prgr_p90", "PrgR/90"),
      tableMetric("ppa_p90", "PPA/90"),
      tableMetric("att_pen_p90", "AttPen/90"),
      tableMetric("succ_to_p90", "SuccTO/90"),
      tableMetric("cmp_pct", "Cmp%", 1, "%"),
    ],
  },
  {
    label: "Defense & Duels",
    metrics: [
      tableMetric("tkl_p90", "Tkl/90"),
      tableMetric("int_p90", "Int/90"),
      tableMetric("clr_p90", "Clr/90"),
      tableMetric("blocks_p90", "Blocks/90"),
      tableMetric("recov_p90", "Recov/90"),
      tableMetric("aerial_won_pct", "Aerial%", 1, "%"),
    ],
  },
];

export const SCATTER_PRESETS = [
  {
    label: "Finishing (xG vs Goals)",
    x: "xg_p90",
    y: "gls_p90",
    position: "FW",
  },
  {
    label: "Shot Volume vs Accuracy",
    x: "sh_p90",
    y: "sot_pct",
    position: "FW",
  },
  {
    label: "Progression (PrgP vs PrgC)",
    x: "prgp_p90",
    y: "prgc_p90",
    position: "MF",
  },
  {
    label: "Risk vs Accuracy (Cmp% vs PrgP)",
    x: "cmp_pct",
    y: "prgp_p90",
    position: "MF",
  },
  {
    label: "Creation (xA vs KP)",
    x: "xa_p90",
    y: "kp_p90",
    position: "MF",
  },
  {
    label: "Defending (Tkl vs Int)",
    x: "tkl_p90",
    y: "int_p90",
    position: "DF",
  },
  {
    label: "Aerial & Clearances",
    x: "aerial_won_pct",
    y: "clr_p90",
    position: "DF",
  },
];

export const COMPARE_METRIC_GROUPS = [
  {
    label: "Finishing & Shooting",
    metrics: [
      addMetricDescription({ key: "gls_p90", label: "Goals / 90", decimals: 2 }),
      addMetricDescription({ key: "xg_p90", label: "xG / 90", decimals: 2 }),
      addMetricDescription({ key: "sh_p90", label: "Shots / 90", decimals: 2 }),
      addMetricDescription({
        key: "sot_pct",
        label: "Shots on Target",
        decimals: 1,
        suffix: "%",
      }),
    ],
  },
  {
    label: "Chance Creation",
    metrics: [
      addMetricDescription({
        key: "ast_p90",
        label: "Assists / 90",
        decimals: 2,
      }),
      addMetricDescription({ key: "xag_p90", label: "xAG / 90", decimals: 2 }),
      addMetricDescription({ key: "xa_p90", label: "xA / 90", decimals: 2 }),
      addMetricDescription({
        key: "kp_p90",
        label: "Key Passes / 90",
        decimals: 2,
      }),
      addMetricDescription({
        key: "sca_p90",
        label: "Shot-Creating Actions / 90",
        decimals: 2,
      }),
    ],
  },
  {
    label: "Progression & Possession",
    metrics: [
      addMetricDescription({
        key: "prgp_p90",
        label: "Progressive Passes / 90",
        decimals: 2,
      }),
      addMetricDescription({
        key: "prgc_p90",
        label: "Progressive Carries / 90",
        decimals: 2,
      }),
      addMetricDescription({
        key: "prgr_p90",
        label: "Progressive Receives / 90",
        decimals: 2,
      }),
      addMetricDescription({
        key: "ppa_p90",
        label: "Passes to Penalty Area / 90",
        decimals: 2,
      }),
      addMetricDescription({
        key: "att_pen_p90",
        label: "Penalty Area Touches / 90",
        decimals: 2,
      }),
      addMetricDescription({
        key: "succ_to_p90",
        label: "Successful Take-Ons / 90",
        decimals: 2,
      }),
      addMetricDescription({
        key: "cmp_pct",
        label: "Pass Completion",
        decimals: 1,
        suffix: "%",
      }),
    ],
  },
  {
    label: "Defense & Duels",
    metrics: [
      addMetricDescription({ key: "tkl_p90", label: "Tackles / 90", decimals: 2 }),
      addMetricDescription({
        key: "int_p90",
        label: "Interceptions / 90",
        decimals: 2,
      }),
      addMetricDescription({
        key: "clr_p90",
        label: "Clearances / 90",
        decimals: 2,
      }),
      addMetricDescription({ key: "blocks_p90", label: "Blocks / 90", decimals: 2 }),
      addMetricDescription({
        key: "recov_p90",
        label: "Recoveries / 90",
        decimals: 2,
      }),
      addMetricDescription({
        key: "aerial_won_pct",
        label: "Aerial Wins",
        decimals: 1,
        suffix: "%",
      }),
    ],
  },
];

export const POSITION_STAT_CARDS = {
  DF: [
    { key: "clr_p90", label: "Clearances / 90", decimals: 2 },
    { key: "blocks_p90", label: "Blocks / 90", decimals: 2 },
    { key: "tkl_p90", label: "Tackles / 90", decimals: 2 },
    { key: "int_p90", label: "Interceptions / 90", decimals: 2 },
    {
      key: "aerial_won_pct",
      label: "Aerial Won %",
      decimals: 1,
      suffix: "%",
    },
    { key: "recov_p90", label: "Recoveries / 90", decimals: 2 },
    { key: "cmp_pct", label: "Pass Cmp %", decimals: 1, suffix: "%" },
    { key: "prgp_p90", label: "Prog. Passes / 90", decimals: 2 },
    { key: "prgc_p90", label: "Prog. Carries / 90", decimals: 2 },
    { key: "xa_p90", label: "xA / 90", decimals: 2 },
  ],
  MF: [
    { key: "prgp_p90", label: "Prog. Passes / 90", decimals: 2 },
    { key: "prgc_p90", label: "Prog. Carries / 90", decimals: 2 },
    { key: "kp_p90", label: "Key Passes / 90", decimals: 2 },
    { key: "xag_p90", label: "xAG / 90", decimals: 2 },
    { key: "xa_p90", label: "xA / 90", decimals: 2 },
    { key: "sca_p90", label: "SCA / 90", decimals: 2 },
    { key: "cmp_pct", label: "Pass Cmp %", decimals: 1, suffix: "%" },
    { key: "tkl_p90", label: "Tackles / 90", decimals: 2 },
    { key: "int_p90", label: "Interceptions / 90", decimals: 2 },
    { key: "recov_p90", label: "Recoveries / 90", decimals: 2 },
  ],
  FW: [
    { key: "gls_p90", label: "Goals / 90", decimals: 2 },
    { key: "xg_p90", label: "xG / 90", decimals: 2 },
    { key: "sh_p90", label: "Shots / 90", decimals: 2 },
    { key: "sot_pct", label: "SoT %", decimals: 1, suffix: "%" },
    { key: "ast_p90", label: "Assists / 90", decimals: 2 },
    { key: "xag_p90", label: "xAG / 90", decimals: 2 },
    { key: "xa_p90", label: "xA / 90", decimals: 2 },
    { key: "att_pen_p90", label: "Att Pen Touches / 90", decimals: 2 },
    { key: "sca_p90", label: "SCA / 90", decimals: 2 },
    { key: "prgr_p90", label: "Prog. Receives / 90", decimals: 2 },
  ],
};

export const POSITION_TABLE_COLUMNS = {
  DF: [
    addMetricDescription({ key: "clr_p90", label: "Clr/90", decimals: 2 }),
    addMetricDescription({ key: "blocks_p90", label: "Blk/90", decimals: 2 }),
    addMetricDescription({ key: "tkl_p90", label: "Tkl/90", decimals: 2 }),
    addMetricDescription({ key: "int_p90", label: "Int/90", decimals: 2 }),
    addMetricDescription({
      key: "aerial_won_pct",
      label: "Aerial%",
      decimals: 1,
      suffix: "%",
    }),
    addMetricDescription({
      key: "cmp_pct",
      label: "Cmp%",
      decimals: 1,
      suffix: "%",
    }),
  ],
  MF: [
    addMetricDescription({ key: "prgp_p90", label: "PrgP/90", decimals: 2 }),
    addMetricDescription({ key: "prgc_p90", label: "PrgC/90", decimals: 2 }),
    addMetricDescription({ key: "kp_p90", label: "KP/90", decimals: 2 }),
    addMetricDescription({ key: "xag_p90", label: "xAG/90", decimals: 2 }),
    addMetricDescription({ key: "tkl_p90", label: "Tkl/90", decimals: 2 }),
    addMetricDescription({
      key: "cmp_pct",
      label: "Cmp%",
      decimals: 1,
      suffix: "%",
    }),
  ],
  FW: [
    addMetricDescription({ key: "gls_p90", label: "Gls/90", decimals: 2 }),
    addMetricDescription({ key: "xg_p90", label: "xG/90", decimals: 2 }),
    addMetricDescription({ key: "sh_p90", label: "Sh/90", decimals: 2 }),
    addMetricDescription({
      key: "sot_pct",
      label: "SoT%",
      decimals: 1,
      suffix: "%",
    }),
    addMetricDescription({ key: "xag_p90", label: "xAG/90", decimals: 2 }),
    addMetricDescription({
      key: "att_pen_p90",
      label: "AttPen/90",
      decimals: 2,
    }),
  ],
};
