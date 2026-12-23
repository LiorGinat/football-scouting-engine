import { useState } from "react";

export default function TeamLogo({ name, size = 24, className = "" }) {
  const [hasError, setHasError] = useState(false);

  if (!name || hasError) {
    const initials = (name || "?")
      .split(" ")
      .map((word) => word[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();

    return (
      <div
        className={`flex items-center justify-center rounded-full bg-slate-700 text-slate-200 font-bold text-[10px] shrink-0 ${className}`}
        style={{ width: size, height: size }}
        title={name}
      >
        {initials}
      </div>
    );
  }

  return (
    <img
      src={`/logos/${encodeURIComponent(name)}.png`}
      alt={`${name} logo`}
      width={size}
      height={size}
      loading="lazy"
      onError={() => setHasError(true)}
      className={`object-contain shrink-0 ${className}`}
      style={{ width: size, height: size }}
    />
  );
}