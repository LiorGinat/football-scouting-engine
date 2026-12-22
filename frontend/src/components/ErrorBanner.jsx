export default function ErrorBanner({ message }) {
  if (!message) {
    return null;
  }

  return (
    <div
      role="alert"
      className="mb-6 rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800 transition-colors dark:border-red-800 dark:bg-red-950/60 dark:text-red-200"
    >
      {message}
    </div>
  );
}
