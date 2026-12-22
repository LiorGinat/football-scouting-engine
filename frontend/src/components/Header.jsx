export default function Header({ theme, onToggleTheme }) {
  return (
    <header className="mb-8 flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-6 transition-colors dark:border-slate-800">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
          Football Scouting Engine
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Find similar players and compare key stats across Europe's top leagues
        </p>
      </div>
      <button
        type="button"
        onClick={onToggleTheme}
        className="cursor-pointer rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 transition-colors hover:border-emerald-600 hover:text-emerald-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-emerald-500 dark:hover:text-emerald-400"
      >
        {theme === "dark" ? "Light Mode" : "Dark Mode"}
      </button>
    </header>
  );
}
