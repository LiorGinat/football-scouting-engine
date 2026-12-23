import { useState } from "react";

export default function LeagueLogo({ name, size = 18, className = "" }) {
  const [hasError, setHasError] = useState(false);

  if (!name || hasError) return null;

  return (
    <img
      src={`/logos/leagues/${encodeURIComponent(name)}.png`}
      alt={`${name} logo`}
      width={size}
      height={size}
      loading="lazy"
      onError={() => setHasError(true)}
      className={`object-contain shrink-0 ${
        name === "eng Premier League" ? "dark:brightness-0 dark:invert" : ""
      } ${className}`}
      style={{ width: size, height: size }}
    />
  );
}