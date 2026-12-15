import {
  TICKET_STATUS,
  TICKET_PRIORITY,
  type Ticket,
  type TicketStatus,
  type TicketPriority,
} from "../shared/schema.ts";
import { STATUS_META, PRIORITY_META, formatRelativeTime } from "../utils/format.ts";

interface TriageTableProps {
  tickets: Ticket[];
  pendingIds: Set<string>;
  onStatusChange: (ticketId: string, nextStatus: TicketStatus) => void;
  onPriorityChange: (ticketId: string, nextPriority: TicketPriority) => void;
}

export function TriageTable({
  tickets,
  pendingIds,
  onStatusChange,
  onPriorityChange,
}: TriageTableProps) {
  return (
    <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-900/50 shadow-sm">
      <table className="w-full min-w-195 border-collapse text-left text-sm">
        <caption className="sr-only">
          Engineering tickets with priority, status, assignee, and last updated time
        </caption>
        <thead>
          <tr className="border-b border-slate-800 bg-slate-900/90 text-xs font-medium uppercase tracking-wider text-slate-400">
            <th scope="col" className="px-4 py-3">
              ID
            </th>
            <th scope="col" className="px-4 py-3">
              Issue
            </th>
            <th scope="col" className="px-4 py-3">
              Priority
            </th>
            <th scope="col" className="px-4 py-3">
              Status
            </th>
            <th scope="col" className="px-4 py-3">
              Assignee
            </th>
            <th scope="col" className="px-4 py-3">
              Updated
            </th>
          </tr>
        </thead>

        <tbody className="divide-y divide-slate-800/70">
          {tickets.map((ticket) => {
            const priorityMeta = PRIORITY_META[ticket.priority];
            const isUpdating = pendingIds.has(ticket.id);
            return (
              <tr key={ticket.id} className="transition-colors hover:bg-slate-800/40">
                {/* Ticket ID*/}
                <td className="whitespace-nowrap px-4 py-3.5 font-mono text-xs font-medium text-slate-400">
                  {ticket.id}
                </td>
                {/*Title and tags*/}
                <td className="max-w-md px-4 py-3.5">
                  <p className="truncate font-medium text-slate-100" title={ticket.title}>
                    {ticket.title}
                  </p>

                  {ticket.tags.length > 0 && (
                    <div className="mt-1 flex flex-wrap gap-1.5">
                      {ticket.tags.map((tag, index) => (
                        <span
                          key={`${tag}-${index}`}
                          className="rounded bg-slate-800 px-1.5 py-0.5 text-[11px] text-slate-400"
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>
                  )}
                </td>

                {/* Priority */}
                <td className="whitespace-nowrap px-4 py-3.5">
                  <select
                    aria-label={`Priority for ${ticket.id}`}
                    value={ticket.priority}
                    disabled={isUpdating}
                    onChange={(event) => {
                      const nextPriority = TICKET_PRIORITY.find(
                        (priority) => priority === event.currentTarget.value,
                      );

                      if (nextPriority !== undefined) {
                        onPriorityChange(ticket.id, nextPriority);
                      }
                    }}
                    className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition focus-visible:border-indigo-500 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-indigo-500 ${
                      priorityMeta.badgeClass
                    } ${isUpdating ? "cursor-wait opacity-50" : "cursor-pointer"}`}
                  >
                    {TICKET_PRIORITY.map((priority) => (
                      <option key={priority} value={priority}>
                        {PRIORITY_META[priority].label}
                      </option>
                    ))}
                  </select>

                  {isUpdating && (
                    <span className="sr-only" role="status">
                      Updating priority for {ticket.id}
                    </span>
                  )}
                </td>

                {/* Status */}
                <td className="whitespace-nowrap px-4 py-3.5">
                  <select
                    aria-label={`Status for ${ticket.id}`}
                    value={ticket.status}
                    disabled={isUpdating}
                    onChange={(event) => {
                      const nextStatus = TICKET_STATUS.find(
                        (status) => status === event.currentTarget.value,
                      );

                      if (nextStatus !== undefined) {
                        onStatusChange(ticket.id, nextStatus);
                      }
                    }}
                    className={`rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs font-medium text-slate-200 transition focus-visible:border-indigo-500 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-indigo-500 ${
                      isUpdating ? "cursor-wait opacity-50" : "cursor-pointer"
                    }`}
                  >
                    {TICKET_STATUS.map((status) => (
                      <option key={status} value={status}>
                        {STATUS_META[status].label}
                      </option>
                    ))}
                  </select>

                  {isUpdating && (
                    <span className="sr-only" role="status">
                      Updating status for {ticket.id}
                    </span>
                  )}
                </td>

                {/* Assignee */}
                <td className="whitespace-nowrap px-4 py-3.5 text-xs text-slate-300">
                  {ticket.assignee ?? <span className="italic text-slate-500">Unassigned</span>}
                </td>

                {/* Updated */}
                <td className="whitespace-nowrap px-4 py-3.5 text-right text-xs text-slate-400">
                  <time
                    dateTime={ticket.updatedAt}
                    title={new Date(ticket.updatedAt).toLocaleString()}
                  >
                    {formatRelativeTime(ticket.updatedAt)}
                  </time>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
