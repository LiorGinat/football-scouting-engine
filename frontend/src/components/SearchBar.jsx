import { useEffect, useRef } from "react";

export default function SearchBar({
  query,
  isSearching,
  suggestions,
  isSuggesting,
  isDropdownOpen,
  onQueryChange,
  onSubmit,
  onSuggestionSelect,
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
    <form
      onSubmit={onSubmit}
      className="mb-6 flex flex-col gap-3 sm:flex-row"
    >
      <div className="relative min-w-0 flex-1">
        <input
          type="text"
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          onBlur={onCloseDropdown}
          onKeyDown={onInputKeyDown}
          placeholder="Search a player (e.g. Pedri, Vitinha)..."
          autoComplete="off"
          aria-autocomplete="list"
          aria-expanded={showDropdown}
          aria-controls="player-search-suggestions"
          aria-activedescendant={
            activeIndex >= 0
              ? `player-search-option-${activeIndex}`
              : undefined
          }
          className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-slate-900 placeholder-slate-400 transition-colors focus:border-emerald-600 focus:outline-none focus:ring-1 focus:ring-emerald-600 dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:placeholder-slate-500 dark:focus:border-emerald-500 dark:focus:ring-emerald-500"
        />
        {showDropdown && (
          <div
            id="player-search-suggestions"
            role="listbox"
            className="absolute left-0 right-0 top-full z-20 mt-1 max-h-80 overflow-y-auto rounded-lg border border-slate-200 bg-white py-1 shadow-lg dark:border-slate-700 dark:bg-slate-900"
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
                  id={`player-search-option-${index}`}
                  type="button"
                  role="option"
                  aria-selected={isActive}
                  onMouseDown={(event) => event.preventDefault()}
                  onMouseEnter={() => onActiveIndexChange(index)}
                  onClick={() => onSuggestionSelect(player)}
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
      <button
        type="submit"
        disabled={isSearching}
        className="cursor-pointer rounded-lg bg-emerald-600 px-6 py-3 font-semibold text-white transition-colors hover:bg-emerald-700 dark:hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {isSearching ? "Searching..." : "Search"}
      </button>
    </form>
  );
}
