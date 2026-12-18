import type { Ticket, CreateTicketParsed, UpdateTicketInput } from "../src/shared/schema.ts";

// realistic seed data to work with
const INITIAL_TICKETS: Ticket[] = [
  {
    id: "INC-1001",
    title: "Checkout webhook timing out on Stripe payment_intent.succeeded",
    description:
      "Production webhook workers are hitting 30s timeouts during peak traffic windows, causing delayed order fulfillment emails.",
    status: "triage",
    priority: "critical",
    assignee: "Maya Lin",
    tags: ["payments", "webhooks", "prod"],
    createdAt: "2026-12-05T08:15:00.000Z",
    updatedAt: "2026-12-05T08:15:00.000Z",
  },
  {
    id: "INC-1002",
    title: "Memory leak in PDF invoice generator worker",
    description:
      "RSS memory climbs steadily after 500 consecutive invoice renders; container OOM-kills every 4 hours.",
    status: "in_progress",
    priority: "high",
    assignee: "Devon Brooks",
    tags: ["billing", "memory", "node"],
    createdAt: "2026-12-04T16:40:00.000Z",
    updatedAt: "2026-12-05T09:10:00.000Z",
  },
  {
    id: "INC-1003",
    title: "SSO SAML assertion fails when user has >15 Okta groups",
    description:
      "Enterprise customers with large group memberships receive a 431 Request Header Fields Too Large error on callback.",
    status: "blocked",
    priority: "high",
    assignee: "Elena Rostova",
    tags: ["auth", "enterprise", "sso"],
    createdAt: "2026-12-03T11:20:00.000Z",
    updatedAt: "2026-12-04T14:05:00.000Z",
  },
  {
    id: "INC-1004",
    title: "CSV export truncates UTF-8 characters in customer names",
    description:
      "Accented characters and CJK glyphs appear garbled when opened in Excel due to missing UTF-8 BOM header.",
    status: "triage",
    priority: "medium",
    assignee: null,
    tags: ["export", "encoding"],
    createdAt: "2026-12-05T07:50:00.000Z",
    updatedAt: "2026-12-05T07:50:00.000Z",
  },
  {
    id: "INC-1005",
    title: "Rate limiter returns 500 instead of 429 when Redis briefly disconnects",
    description:
      "Fail-open behavior is missing in the API gateway middleware when the Redis cluster performs a failover.",
    status: "in_progress",
    priority: "critical",
    assignee: "Marcus Vance",
    tags: ["infra", "redis", "gateway"],
    createdAt: "2026-12-05T06:00:00.000Z",
    updatedAt: "2026-12-05T08:45:00.000Z",
  },
  {
    id: "INC-1006",
    title: "Update dark mode contrast ratio on secondary table badges",
    description:
      "Audit flagged low contrast (3.2:1) on muted status pills; bump text luminance to meet WCAG AA 4.5:1.",
    status: "resolved",
    priority: "low",
    assignee: "Maya Lin",
    tags: ["ui", "a11y"],
    createdAt: "2026-12-01T09:30:00.000Z",
    updatedAt: "2026-12-02T17:15:00.000Z",
  },
  {
    id: "INC-1007",
    title: "Search indexer skips newly created workspaces for 10 minutes",
    description:
      "CDC consumer lag spiked after schema migration; verify offset commit interval on partition 3.",
    status: "triage",
    priority: "medium",
    assignee: null,
    tags: ["search", "kafka"],
    createdAt: "2026-12-05T09:05:00.000Z",
    updatedAt: "2026-12-05T09:05:00.000Z",
  },
  {
    id: "INC-1008",
    title: "Mobile Safari keyboard covers modal submit button on iOS 18",
    description:
      "Viewport height calculation uses 100vh instead of 100dvh inside the ticket creation drawer.",
    status: "triage",
    priority: "low",
    assignee: "Devon Brooks",
    tags: ["mobile", "css"],
    createdAt: "2026-12-04T19:12:00.000Z",
    updatedAt: "2026-12-04T19:12:00.000Z",
  },
  {
    id: "INC-1009",
    title: "Database connection pool exhaustion during nightly analytics cron",
    description:
      "Long-running read queries hold primary pool connections instead of routing to the read replica.",
    status: "blocked",
    priority: "high",
    assignee: "Marcus Vance",
    tags: ["postgres", "performance"],
    createdAt: "2026-12-02T22:00:00.000Z",
    updatedAt: "2026-12-04T10:30:00.000Z",
  },
  {
    id: "INC-1010",
    title: "Add audit log entry when API keys are rotated or revoked",
    description:
      "Compliance requires immutable actor IP and timestamp records whenever workspace API keys change state.",
    status: "resolved",
    priority: "medium",
    assignee: "Elena Rostova",
    tags: ["security", "compliance"],
    createdAt: "2026-11-30T14:20:00.000Z",
    updatedAt: "2026-12-03T16:00:00.000Z",
  },
  {
    id: "INC-1011",
    title: "Stale cache served after user updates avatar image",
    description:
      "CDN cache-control max-age is set to 24h without cache-busting query hash on profile photo URLs.",
    status: "triage",
    priority: "low",
    assignee: null,
    tags: ["cdn", "profile"],
    createdAt: "2026-12-04T12:10:00.000Z",
    updatedAt: "2026-12-04T12:10:00.000Z",
  },
  {
    id: "INC-1012",
    title: "Password reset token expires in 2 minutes instead of 15 minutes",
    description:
      "Environment variable RESET_TTL_SECONDS was misconfigured as 120 in production secrets.",
    status: "resolved",
    priority: "high",
    assignee: "Marcus Vance",
    tags: ["auth", "config"],
    createdAt: "2026-12-04T08:00:00.000Z",
    updatedAt: "2026-12-04T08:45:00.000Z",
  },
];

const globalForStore = globalThis as unknown as {
  ticketStore?: Map<string, Ticket>;
  nextTicketNumber?: number;
};

globalForStore.ticketStore ??= new Map(INITIAL_TICKETS.map((ticket) => [ticket.id, ticket]));

globalForStore.nextTicketNumber ??= 1013;

const store = globalForStore.ticketStore;

// simulate real-world network latency
export function simulateLatency(ms = 300): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function listTickets(): Ticket[] {
  return Array.from(store.values(), (ticket) => ({
    ...ticket,
    tags: [...ticket.tags],
  }));
}

export function createTicket(input: CreateTicketParsed): Ticket {
  const currentTicketNum = globalForStore.nextTicketNumber!;
  globalForStore.nextTicketNumber = currentTicketNum + 1;

  const now = new Date().toISOString();

  const newTicket: Ticket = {
    id: `INC-${currentTicketNum}`,
    title: input.title,
    description: input.description,
    status: input.status,
    priority: input.priority,
    assignee: input.assignee,
    tags: [...input.tags],
    createdAt: now,
    updatedAt: now,
  };

  store.set(newTicket.id, newTicket);
  return {
    ...newTicket,
    tags: [...newTicket.tags],
  };
}

// update parts of existing ticket
export function updateTicket(id: string, patch: UpdateTicketInput): Ticket | null {
  const existing = store.get(id);
  if (!existing) {
    return null;
  }

  const updated: Ticket = {
    ...existing,
    ...removeUndefined(patch),
    tags: patch.tags ? [...patch.tags] : existing.tags,
    updatedAt: new Date().toISOString(),
  };

  store.set(id, updated);

  return updated;
}

// helper to remove undefined properties
function removeUndefined<T extends object>(
  value: T,
): { [K in keyof T]?: Exclude<T[K], undefined> } {
  return Object.fromEntries(Object.entries(value).filter(([, item]) => item !== undefined)) as {
    [K in keyof T]?: Exclude<T[K], undefined>;
  };
}

export function deleteTicket(id: string): boolean {
  return store.delete(id);
}
