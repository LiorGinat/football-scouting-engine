/**
 * Formats a numeric value to a fixed number of decimals.
 * Returns "-" for null, undefined, empty string, or non-finite numbers.
 */
export function formatNumber(value, decimals = 2) {
  if (value === null || value === undefined || value === "") {
    return "-";
  }

  const numeric = Number(value);
  if (!Number.isFinite(numeric)) {
    return "-";
  }

  return numeric.toFixed(decimals);
}

/**
 * Computes candidate - target difference for a stat cell.
 * Uses raw values before rounding, returns null when either side is missing,
 * and avoids signed "-0.00" / "+0.00" output when the rounded delta is zero.
 */
export function formatStatDelta(
  candidateValue,
  targetValue,
  decimals = 2,
  suffix = ""
) {
  if (
    candidateValue === null ||
    candidateValue === undefined ||
    candidateValue === "" ||
    targetValue === null ||
    targetValue === undefined ||
    targetValue === ""
  ) {
    return null;
  }

  const candidateNum = Number(candidateValue);
  const targetNum = Number(targetValue);
  if (!Number.isFinite(candidateNum) || !Number.isFinite(targetNum)) {
    return null;
  }

  const roundedDiff = Number((candidateNum - targetNum).toFixed(decimals));
  if (roundedDiff === 0) {
    return { text: `${(0).toFixed(decimals)}${suffix}`, tone: "neutral" };
  }

  const sign = roundedDiff > 0 ? "+" : "";
  return {
    text: `${sign}${roundedDiff.toFixed(decimals)}${suffix}`,
    tone: roundedDiff > 0 ? "positive" : "negative",
  };
}