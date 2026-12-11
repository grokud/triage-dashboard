import type { Ticket, TicketStatus } from "../shared/schema.ts";

interface MetricsBarProps {
  tickets: Ticket[];
}

export function MetricsBar({ tickets }: MetricsBarProps) {
  // calculate all metrics in a single pass
  const counts: Record<TicketStatus, number> = {
    triage: 0,
    in_progress: 0,
    blocked: 0,
    resolved: 0,
  };

  let criticalOpenCount = 0;
  for (const ticket of tickets) {
    counts[ticket.status] += 1;
    if (ticket.priority === "critical" && ticket.status !== "resolved") {
      criticalOpenCount += 1;
    }
  }

  const cards = [
    {
      id: "total",
      label: "Total tickets",
      value: tickets.length,
      accent: "text-slate-100",
    },
    {
      id: "triage",
      label: "Needs Triage",
      value: counts.triage,
      accent: "text-sky-300",
    },
    {
      id: "progress",
      label: "In Progress",
      value: counts.in_progress,
      accent: "text-indigo-300",
    },
    {
      id: "blocked",
      label: "Blocked",
      value: counts.blocked,
      accent: "text-amber-300",
    },
    {
      id: "resolved",
      label: "Resolved",
      value: counts.resolved,
      accent: "text-emerald-300",
    },
    {
      id: "critical",
      label: "Open Critical",
      value: criticalOpenCount,
      accent: criticalOpenCount > 0 ? "text-rose-400" : "text-slate-400",
    },
  ];

  return (
    <section
      aria-label="Queue summary metrics"
      className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6"
    >
      <dl className="contents">
        {cards.map((card) => (
          <div
            key={card.id}
            className="rounded-xl border border-slate-800/80 bg-slate-900/50 px-4 py-3"
          >
            <dt className="text-xs font-medium text-slate-400">{card.label}</dt>

            <dd className={`mt-1 text-2xl font-semibold tabular-nums ${card.accent}`}>
              {card.value}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
