import type { ReactNode } from "react";

export type WorkspaceView = "table" | "board";

interface AppShellProps {
  activeView: WorkspaceView;
  onViewChange: (view: WorkspaceView) => void;
  onCreateClick: () => void;
  simulateFail: boolean;
  onToggleSimulateFail: () => void;
  children: ReactNode;
}

export function ApiShell({
  activeView,
  onViewChange,
  onCreateClick,
  simulateFail,
  onToggleSimulateFail,
  children,
}: AppShellProps) {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      {/* sticky top navigation bar*/}
      <header className="sticky top-0 z-20 border-b border-slate-800/80 bg-slate-950/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          {/* brand */}
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-sm font-bold text-white shadow-sm">
              OP
            </div>
            <div>
              <h1 className="text-base font-semibold leading-tight text-slate-100">
                Incident &amp; Sprint Triage
              </h1>
              <p className="text-xs text-slate-400">Engineering Operatons Queue</p>
            </div>
          </div>

          {/* Workspace Controls */}
          <div className="flex flex-wrap items-center gap-3">
            {/* Development-only failure simulation*/}
            {import.meta.env.DEV && (
              <button
                type="button"
                onClick={onToggleSimulateFail}
                aria-pressed={simulateFail}
                className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 ${
                  simulateFail
                    ? "border-rose-500/50 bg-rose-500/15 text-rose-300"
                    : "border-slate-800 bg-slate-900 text-slate-400 hover:text-slate-200"
                }`}
                title="Toggle simulated API failures for testing"
              >
                {simulateFail ? "Fail Mode: ON" : "Fail Mode: OFF"}
              </button>
            )}

            {/*Workspace view selector*/}
            <div
              role="group"
              aria-label="workspace-view"
              className="inline-flex rounded-lg border border-slate-800 bg-slate-900 p-0.5"
            >
              <button
                type="button"
                aria-pressed={activeView === "table"}
                onClick={() => onViewChange("table")}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 ${
                  activeView === "table"
                    ? "bg-slate-800 text-white shadow-sm"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                Table
              </button>

              <button
                type="button"
                aria-pressed={activeView === "board"}
                onClick={() => onViewChange("board")}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition ${
                  activeView === "board"
                    ? "bg-slate-800 text-white shadow-sm"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                Board
              </button>
            </div>

            {/* Create Ticket */}
            <button
              type="button"
              onClick={onCreateClick}
              className="rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
            >
              + New Ticket
            </button>
          </div>
        </div>
      </header>

      {/* main workspace */}
      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">{children}</main>
    </div>
  );
}
