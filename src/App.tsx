import { useCallback, useEffect, useMemo, useState, useRef } from "react";
import { fetchTickets, updateTicket } from "./lib/client.ts";
import { AppShell, type WorkspaceView } from "./components/AppShell.tsx";
import { MetricsBar } from "./components/MetricsBar.tsx";
import { TableSkeleton } from "./components/skeletons.tsx";
import { ErrorBanner, EmptyState } from "./components/stateBanners.tsx";
import { TriageTable } from "./components/TriageTable.tsx";
import {
  TICKET_PRIORITY,
  TICKET_STATUS,
  type Ticket,
  type TicketPriority,
  type TicketStatus,
} from "./shared/schema.ts";
import { PRIORITY_META, STATUS_META } from "./utils/format.ts";
import { CreateTicketModal } from "./components/createTicketModal.tsx";

type LoadResult =
  | {
      requestKey: string;
      status: "success";
    }
  | {
      requestKey: string;
      status: "error";
      error: Error;
    };

type StatusFilter = "all" | TicketStatus;
type PriorityFilter = "all" | TicketPriority;

type SortOption = "none" | "priority-desc" | "updatedAt-desc" | "createdAt-desc";
const PRIORITY_RANK: Record<TicketPriority, number> = {
  low: 1,
  medium: 2,
  high: 3,
  critical: 4,
};
const SORT_OPTIONS: readonly { value: SortOption; label: string }[] = [
  { value: "none", label: "Default order" },
  { value: "priority-desc", label: "Highest Priority" },
  { value: "updatedAt-desc", label: "Recently updated" },
  { value: "createdAt-desc", label: "Recently created" },
];

function compareTickets(first: Ticket, second: Ticket, option: SortOption): number {
  if (option === "none") return 0;

  const updatedDiff = Date.parse(second.updatedAt) - Date.parse(first.updatedAt);
  const createdDiff = Date.parse(second.createdAt) - Date.parse(first.createdAt);

  switch (option) {
    case "priority-desc": {
      const rankDiff = PRIORITY_RANK[second.priority] - PRIORITY_RANK[first.priority];
      return rankDiff !== 0 ? rankDiff : updatedDiff || first.id.localeCompare(second.id);
    }
    case "updatedAt-desc":
      return updatedDiff || createdDiff || first.id.localeCompare(second.id);
    case "createdAt-desc":
      return createdDiff || updatedDiff || first.id.localeCompare(second.id);
    default:
      return 0;
  }
}
// Read active view from the URL
function getWorkspaceView(): WorkspaceView {
  const params = new URLSearchParams(window.location.search);

  return params.get("view") === "board" ? "board" : "table";
}

function App() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loadResult, setLoadResult] = useState<LoadResult | null>(null);
  const [mutationError, setMutationError] = useState<Error | null>(null);
  const [pendingIds, setPendingIds] = useState<Set<string>>(new Set());
  const [activeView, setActiveView] = useState<WorkspaceView>(getWorkspaceView);
  const [simulateFail, setSimulateFail] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const mutationVersions = useRef(new Map<string, number>());
  const pendingCounts = useRef(new Map<string, number>());
  const confirmedTickets = useRef(new Map<string, Ticket>());
  const shouldSimulateFail = import.meta.env.DEV && simulateFail;
  const [search, setSearch] = useState("");
  const [delayedSearch, setDelayedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [priorityFilter, setPriorityFilter] = useState<PriorityFilter>("all");
  const [sortBy, setSortBy] = useState<SortOption>("none");

  const normalizedQuery = delayedSearch.trim().toLowerCase();

  const filteredTickets = useMemo(() => {
    if (!normalizedQuery) return tickets;

    return tickets.filter((ticket) =>
      [
        ticket.id,
        ticket.title,
        ticket.description,
        ticket.assignee ?? "",
        ticket.status,
        ticket.priority,
        ...ticket.tags,
      ].some((value) => value.toLowerCase().includes(normalizedQuery)),
    );
  }, [tickets, normalizedQuery]);

  const hasActiveFilters =
    normalizedQuery.length > 0 ||
    statusFilter !== "all" ||
    priorityFilter !== "all" ||
    sortBy !== "none";

  const clearFilters = () => {
    setSearch("");
    setDelayedSearch("");
    setStatusFilter("all");
    setPriorityFilter("all");
    setSortBy("none");
  };

  const visibleTickets = useMemo(
    () =>
      filteredTickets.filter((ticket) => {
        if (statusFilter !== "all" && ticket.status !== statusFilter) return false;
        if (priorityFilter !== "all" && ticket.priority !== priorityFilter) return false;
        return true;
      }),
    [filteredTickets, statusFilter, priorityFilter],
  );

  const sortedTickets = useMemo(() => {
    if (sortBy === "none") return visibleTickets;
    return [...visibleTickets].sort((first, second) => compareTickets(first, second, sortBy));
  }, [visibleTickets, sortBy]);

  const beginPending = (ticketId: string) => {
    pendingCounts.current.set(ticketId, (pendingCounts.current.get(ticketId) ?? 0) + 1);
    setPendingIds(new Set(pendingCounts.current.keys()));
  };

  const endPending = (ticketId: string) => {
    const count = pendingCounts.current.get(ticketId) ?? 0;
    if (count <= 1) {
      pendingCounts.current.delete(ticketId);
      mutationVersions.current.delete(ticketId);
    } else {
      pendingCounts.current.set(ticketId, count - 1);
    }
    setPendingIds(new Set(pendingCounts.current.keys()));
  };

  // Identify the currently requested data.
  const requestKey = `${retryCount}:${shouldSimulateFail}`;

  // Derive the loading state from the current request result.
  const currentLoadResult = loadResult?.requestKey === requestKey ? loadResult : null;

  const loadState = currentLoadResult?.status ?? "loading";

  const loadError = currentLoadResult?.status === "error" ? currentLoadResult.error : null;

  // Keep React state synchronized with browser navigation
  useEffect(() => {
    const handlePopState = () => setActiveView(getWorkspaceView());

    window.addEventListener("popstate", handlePopState);

    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  useEffect(() => {
    const timerId = window.setTimeout(() => {
      setDelayedSearch(search);
    }, 200);

    return () => {
      window.clearTimeout(timerId);
    };
  }, [search]);

  // update the URL and React state when the user selects view
  const handleViewChange = useCallback((view: WorkspaceView) => {
    const url = new URL(window.location.href);

    if (view === "table") {
      url.searchParams.delete("view");
    } else {
      url.searchParams.set("view", view);
    }

    window.history.pushState(window.history.state, "", url);
    setActiveView(view);
  }, []);

  // Fetch tickets whenever the request key changes
  useEffect(() => {
    const controller = new AbortController();

    async function loadTickets(): Promise<void> {
      try {
        const data = await fetchTickets({
          signal: controller.signal,
          simulateFail: shouldSimulateFail,
        });

        if (controller.signal.aborted) return;

        setTickets(data);
        confirmedTickets.current = new Map(data.map((ticket) => [ticket.id, ticket]));
        setLoadResult({
          requestKey,
          status: "success",
        });
      } catch (err: unknown) {
        if (controller.signal.aborted || (err instanceof Error && err.name === "AbortError")) {
          return;
        }

        const error = err instanceof Error ? err : new Error("Failed to load tickets");

        setLoadResult({
          requestKey,
          status: "error",
          error,
        });
      }
    }

    void loadTickets();

    return () => {
      controller.abort();
    };
  }, [requestKey, shouldSimulateFail]);

  const handleRetry = useCallback(() => {
    setRetryCount((count) => count + 1);
  }, []);

  const handlePriorityChange = async (
    ticketId: string,
    nextPriority: TicketPriority,
  ): Promise<void> => {
    const previous = tickets.find((ticket) => ticket.id === ticketId);
    if (!previous) return;

    const version = (mutationVersions.current.get(ticketId) ?? 0) + 1;
    mutationVersions.current.set(ticketId, version);

    setMutationError(null);
    beginPending(ticketId);

    setTickets((prev) =>
      prev.map((ticket) =>
        ticket.id === ticketId
          ? {
              ...ticket,
              priority: nextPriority,
              updatedAt: new Date().toISOString(),
            }
          : ticket,
      ),
    );

    try {
      const updated = await updateTicket(
        ticketId,
        { priority: nextPriority },
        { simulateFail: shouldSimulateFail },
      );

      confirmedTickets.current.set(ticketId, updated);
      if (mutationVersions.current.get(ticketId) !== version) return;
      setTickets((prev) => prev.map((ticket) => (ticket.id === ticketId ? updated : ticket)));
    } catch (err: unknown) {
      if (mutationVersions.current.get(ticketId) !== version) return;
      const rollbackTicket = confirmedTickets.current.get(ticketId) ?? previous;
      setTickets((prev) =>
        prev.map((ticket) => (ticket.id === ticketId ? rollbackTicket : ticket)),
      );

      setMutationError(err instanceof Error ? err : new Error("Failed to update ticket priority"));
    } finally {
      endPending(ticketId);
    }
  };

  const handleStatusChange = async (ticketId: string, nextStatus: TicketStatus): Promise<void> => {
    const previous = tickets.find((ticket) => ticket.id === ticketId);
    if (!previous) return;

    const version = (mutationVersions.current.get(ticketId) ?? 0) + 1;
    mutationVersions.current.set(ticketId, version);

    setMutationError(null);
    beginPending(ticketId);

    setTickets((prev) =>
      prev.map((ticket) =>
        ticket.id === ticketId
          ? {
              ...ticket,
              status: nextStatus,
              updatedAt: new Date().toISOString(),
            }
          : ticket,
      ),
    );

    try {
      const updated = await updateTicket(
        ticketId,
        { status: nextStatus },
        { simulateFail: shouldSimulateFail },
      );

      confirmedTickets.current.set(ticketId, updated);
      if (mutationVersions.current.get(ticketId) !== version) return;
      setTickets((prev) => prev.map((ticket) => (ticket.id === ticketId ? updated : ticket)));
    } catch (err: unknown) {
      if (mutationVersions.current.get(ticketId) !== version) return;
      const rollbackTicket = confirmedTickets.current.get(ticketId) ?? previous;
      setTickets((prev) =>
        prev.map((ticket) => (ticket.id === ticketId ? rollbackTicket : ticket)),
      );

      setMutationError(err instanceof Error ? err : new Error("Failed to update ticket status"));
    } finally {
      endPending(ticketId);
    }
  };

  const openCreateModal = () => {
    setMutationError(null);
    setIsCreateOpen(true);
  };

  const closeCreateModal = () => {
    setIsCreateOpen(false);
  };

  const handleTicketCreated = (createdTicket: Ticket) => {
    confirmedTickets.current.set(createdTicket.id, createdTicket);
    setTickets((prevTickets) => [createdTicket, ...prevTickets]);
    setLoadResult({
      requestKey,
      status: "success",
    });
    setIsCreateOpen(false);
  };

  return (
    <AppShell
      activeView={activeView}
      onViewChange={handleViewChange}
      onCreateClick={openCreateModal}
      simulateFail={shouldSimulateFail}
      onToggleSimulateFail={() => setSimulateFail((prev) => !prev)}
    >
      <MetricsBar tickets={sortedTickets} />

      {mutationError && (
        <ErrorBanner error={mutationError} onDismiss={() => setMutationError(null)} />
      )}

      {/* main content states */}
      {loadState === "loading" && <TableSkeleton rows={5} />}

      {loadState === "error" && loadError && (
        <ErrorBanner error={loadError} onRetry={handleRetry} />
      )}

      {loadState === "success" && (
        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-64 flex-1">
            <label
              htmlFor="ticket-search"
              className="mb-1 block text-xs font-medium text-slate-300"
            >
              Search Tickets
            </label>
            <input
              id="ticket-search"
              type="text"
              value={search}
              onChange={(event) => setSearch(event.currentTarget.value)}
              placeholder="Search by ID, title, assignee, status, priority, or tag"
              className="w-full rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
            />
          </div>

          <div>
            <label
              htmlFor="filter-status"
              className="mb-1 block text-xs font-medium text-slate-300"
            >
              Status
            </label>
            <select
              id="filter-status"
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.currentTarget.value as StatusFilter)}
              className="rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2 text-sm text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
            >
              <option value="all">All statuses</option>
              {TICKET_STATUS.map((status) => (
                <option key={status} value={status}>
                  {STATUS_META[status].label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="filter-priority"
              className="mb-1 block text-xs font-medium text-slate-300"
            >
              Priority
            </label>
            <select
              id="filter-priority"
              value={priorityFilter}
              onChange={(event) => setPriorityFilter(event.currentTarget.value as PriorityFilter)}
              className="rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2 text-sm text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
            >
              <option value="all">All priorities</option>
              {TICKET_PRIORITY.map((priority) => (
                <option key={priority} value={priority}>
                  {PRIORITY_META[priority].label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="ticket-sort" className="mb-1 block text-xs font-medium text-slate-300">
              Sort by
            </label>
            <select
              id="ticket-sort"
              value={sortBy}
              onChange={(event) => setSortBy(event.currentTarget.value as SortOption)}
              className="rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2 text-sm text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
            >
              {SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="rounded-lg border border-slate-800 px-3 py-2 text-xs font-medium text-slate-300 hover:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
            >
              Clear filters
            </button>
          )}
        </div>
      )}

      {loadState === "success" && (
        <>
          {tickets.length === 0 && !hasActiveFilters && (
            <EmptyState variant="no-data" onCreateTicket={openCreateModal} />
          )}

          {hasActiveFilters && visibleTickets.length === 0 && (
            <EmptyState variant="no-result" onClearFilters={clearFilters} />
          )}

          {sortedTickets.length > 0 &&
            (activeView === "table" ? (
              <TriageTable
                tickets={sortedTickets}
                pendingIds={pendingIds}
                onStatusChange={handleStatusChange}
                onPriorityChange={handlePriorityChange}
              />
            ) : (
              <div className="rounded-xl border border-dashed border-slate-800 bg-slate-900/30 p-12 text-center text-sm text-slate-400">
                Sprint Board view will be implemented. Switch back to{" "}
                <button
                  type="button"
                  onClick={() => handleViewChange("table")}
                  className="font-medium text-indigo-400 underline hover:text-indigo-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
                >
                  Table View
                </button>
              </div>
            ))}
        </>
      )}

      <CreateTicketModal
        isOpen={isCreateOpen}
        onClose={closeCreateModal}
        onCreated={handleTicketCreated}
      />
    </AppShell>
  );
}

export default App;
