"use client";

export type View = "create" | "library";

export default function Sidebar({
  view,
  onChangeView,
  trackCount,
}: {
  view: View;
  onChangeView: (v: View) => void;
  trackCount: number;
}) {
  return (
    <aside className="hidden w-56 shrink-0 border-r border-neutral-800 bg-neutral-950/80 p-4 md:flex md:flex-col">
      <div className="mb-8 flex items-center gap-2 px-1">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-purple-500 to-pink-500">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5">
            <path d="M9 18V5l12-2v13" />
            <circle cx="6" cy="18" r="3" />
            <circle cx="18" cy="16" r="3" />
          </svg>
        </div>
        <span className="text-lg font-bold tracking-tight">Cadence</span>
      </div>

      <nav className="flex flex-col gap-1">
        <button
          onClick={() => onChangeView("create")}
          className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
            view === "create" ? "bg-neutral-800 text-white" : "text-neutral-400 hover:bg-neutral-900 hover:text-neutral-200"
          }`}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 5v14M5 12h14" />
          </svg>
          Create
        </button>
        <button
          onClick={() => onChangeView("library")}
          className={`flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
            view === "library" ? "bg-neutral-800 text-white" : "text-neutral-400 hover:bg-neutral-900 hover:text-neutral-200"
          }`}
        >
          <span className="flex items-center gap-2.5">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M9 18V5l12-2v13" />
              <circle cx="6" cy="18" r="3" />
              <circle cx="18" cy="16" r="3" />
            </svg>
            Library
          </span>
          {trackCount > 0 && (
            <span className="rounded-full bg-neutral-700 px-1.5 py-0.5 text-[10px] text-neutral-300">
              {trackCount}
            </span>
          )}
        </button>
      </nav>

      <div className="mt-auto px-1 text-xs text-neutral-600">
        Every track is generated on-device by a procedural composer — no two takes are the same.
      </div>
    </aside>
  );
}
