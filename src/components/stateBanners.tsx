import { Inbox, Search } from "lucide-react";
import type { ApiError } from "../../api/client.ts";

interface ErrorBannerProps {
  error: ApiError | Error;
  onRetry?: () => void;
  onDismiss?: () => void;
  isRetrying?: boolean;
}

// Reusable banner for network/api errors
export function ErrorBanner({ error, onRetry, onDismiss, isRetrying = false }: ErrorBannerProps) {
  return (
    <div
      role="alert"
      className="flex flex-col justify-between gap-4 rounded-xl border border-rose-500/30 bg-rose-950/30 p-4 sm:flex-row sm:items-center"
    >
      <div>
        <p className="text-sm font-semibold text-rose-200">Something went wrong</p>

        <p className="mt-0.5 text-sm text-rose-300/90">{error.message}</p>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            disabled={isRetrying}
            className="rounded-lg bg-rose-600 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-rose-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isRetrying ? "Retrying..." : "Retry"}
          </button>
        )}

        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            className="rounded-lg border border-rose-500/30 px-3 py-1.5 text-xs font-medium text-rose-200 transition hover:bg-rose-900/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400"
          >
            Dismiss
          </button>
        )}
      </div>
    </div>
  );
}

type EmptyStateProps =
  | {
      variant: "no-data";
      onCreateTicket?: () => void;
    }
  | {
      variant: "no-result";
      onClearFilters?: () => void;
    };

// identify empty database and empty filtered result
export function EmptyState(props: EmptyStateProps) {
  const isNoResult = props.variant === "no-result";

  const Icon = isNoResult ? Search : Inbox;

  const onAction = isNoResult ? props.onClearFilters : props.onCreateTicket;

  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-800 bg-slate-900/30 px-6 py-16 text-center">
      <div
        aria-hidden="true"
        className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-slate-800 text-slate-400"
      >
        <Icon size={22} />
      </div>

      <h2 className="text-base font-semibold text-slate-100">
        {isNoResult ? "No matching tickets" : "No tickets in the queue"}
      </h2>

      <p className="mt-1 max-w-sm text-sm text-slate-400">
        {isNoResult
          ? "Try adjusting your search query or clearing active status and priority filters."
          : "All clear! Create a new incident or sprint task to start triaging."}
      </p>

      {onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-indigo-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
        >
          {isNoResult ? "Clear filters" : "+ Create first ticket"}
        </button>
      )}
    </div>
  );
}
