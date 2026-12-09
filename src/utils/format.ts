import type { TicketPriority, TicketStatus } from "../shared/schema.ts";

interface BadgeMeta {
  readonly label: string;
  readonly badgeClass: string;
  readonly dotClass: string;
}

// Lookup map for TicketStatus display metadata
export const STATUS_META: Record<TicketStatus, BadgeMeta> = {
  triage: {
    label: "Triage",
    badgeClass: "bg-sky-500/15 text-sky-300 border-sky-500/30",
    dotClass: "bg-sky-400",
  },
  in_progress: {
    label: "In Progress",
    badgeClass: "bg-indigo-500/15 text-indigo-300 border-indigo-500/30",
    dotClass: "bg-indigo-400",
  },
  blocked: {
    label: "Blocked",
    badgeClass: "bg-amber-500/15 text-amber-300 border-amber-500/30",
    dotClass: "bg-amber-400",
  },
  resolved: {
    label: "Resolved",
    badgeClass: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
    dotClass: "bg-emerald-400",
  },
};

// Lookup map for TicketPriority display metadata
export const PRIORITY_META: Record<TicketPriority, BadgeMeta> = {
  low: {
    label: "Low",
    badgeClass: "bg-slate-500/15 text-slate-300 border-slate-500/30",
    dotClass: "bg-slate-400",
  },
  medium: {
    label: "Medium",
    badgeClass: "bg-blue-500/15 text-blue-300 border-blue-500/30",
    dotClass: "bg-blue-400",
  },
  high: {
    label: "High",
    badgeClass: "bg-orange-500/15 text-orange-300 border-orange-500/30",
    dotClass: "bg-orange-400",
  },
  critical: {
    label: "Critical",
    badgeClass: "bg-rose-500/20 text-rose-300 border-rose-500/40",
    dotClass: "bg-rose-400",
  },
};

// Reuse a single Intl.RelativeTimeFormat instance
const rtf = new Intl.RelativeTimeFormat("en", {
  numeric: "auto",
});

const TIME_DIVISIONS: readonly {
  amount: number;
  unit: Intl.RelativeTimeFormatUnit;
}[] = [
  { amount: 60, unit: "seconds" },
  { amount: 60, unit: "minutes" },
  { amount: 24, unit: "hours" },
  { amount: 7, unit: "days" },
  { amount: 4.34524, unit: "weeks" },
  { amount: 12, unit: "months" },
  { amount: Number.POSITIVE_INFINITY, unit: "years" },
];

// Convert ISO timestamps to human-friendly strings
export function formatRelativeTime(isoString: string, nowMs = Date.now()): string {
  const targetMs = Date.parse(isoString);

  if (!Number.isFinite(targetMs) || !Number.isFinite(nowMs)) {
    return "Unknown time";
  }

  let duration = (targetMs - nowMs) / 1000;

  for (const division of TIME_DIVISIONS) {
    if (Math.abs(duration) < division.amount) {
      return rtf.format(Math.round(duration), division.unit);
    }

    duration /= division.amount;
  }

  return "Unknown time";
}
