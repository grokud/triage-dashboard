import z from "zod";
import {
  SingleTicketResponseSchema,
  TicketListResponseSchema,
  type CreateTicketInput,
  type Ticket,
  type UpdateTicketInput,
} from "../src/shared/schema.ts";

// Schema for DELETE
const DeleteTicketResponseSchema = z.object({
  deletedId: z.string(),
});

const ApiErrorBodySchema = z.object({
  error: z.string(),
  details: z.unknown().optional(),
});

type ApiErrorKind = "network" | "http" | "contract";

// Normalized error shape thrown by all API client functions
export class ApiError extends Error {
  public readonly status: number;
  public readonly details?: unknown;
  public readonly kind: ApiErrorKind;
  public readonly isNetworkError: boolean;

  constructor(
    message: string,
    options: {
      status: number;
      kind: ApiErrorKind;
      details?: unknown;
    },
  ) {
    super(message);
    this.name = "ApiError";
    this.status = options.status;
    this.kind = options.kind;
    this.details = options.details;
    this.isNetworkError = options.kind === "network";
  }

  // Transient error
  public get isRetryable() {
    if (this.kind === "network") {
      return true;
    }

    if (this.kind == "http") {
      return false;
    }

    return this.status === 408 || this.status === 429 || this.status >= 500;
  }
}

// Abort handling
function isAbortError(error: unknown): boolean {
  return error instanceof Error && error.name === "AbortError";
}

// Generic request helper
async function request<Schema extends z.ZodType>(
  url: string,
  schema: Schema,
  init?: RequestInit,
): Promise<z.output<Schema>> {
  const headers = new Headers(init?.headers);
  headers.set("Accept", "application/json");

  if (init?.body !== null && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  let response: Response;

  try {
    response = await fetch(url, {
      ...init,
      headers,
    });
  } catch (error) {
    if (isAbortError(error)) {
      throw error;
    }

    throw new ApiError(
      "Unable to reach the server. Check your connection and try again.",
      {
        status: 0,
        kind: "network",
      },
    );
  }

  let rawBody: unknown;

  try {
    rawBody = await response.json();
  } catch (error) {
    if (isAbortError(error)) {
      throw error;
    }

    rawBody = null;
  }

  // Handle HTTP status codes
  if (!response.ok) {
    const parsedError = ApiErrorBodySchema.safeParse(rawBody);

    throw new ApiError(
      parsedError.success
        ? parsedError.data.error
        : `Request failed with status ${response.status}`,
      {
        status: response.status,
        kind: "http",
        details: parsedError.success ? parsedError.data.details : undefined,
      },
    );
  }

  const parsedData = schema.safeParse(rawBody);
  if (!parsedData.success) {
    const details = z.flattenError(parsedData.error);

    if (import.meta.env.DEV) {
      console.error("API contract violation", details);
    }

    throw new ApiError("Received unexpected data format from the server.", {
      status: 502,
      kind: "contract",
      details,
    });
  }

  return parsedData.data;
}

// Fetch all tickets
export async function fetchTickets(options?: {
  signal?: AbortSignal;
  simulateFail?: boolean;
}): Promise<Ticket[]> {
  const query =
    options?.simulateFail && import.meta.env.DEV ? "?fail=true" : "";

  const data = await request(`/api/tickets${query}`, TicketListResponseSchema, {
    method: "GET",
    signal: options?.signal,
  });

  return data.tickets;
}

// Create a ticket
export async function createTicket(input: CreateTicketInput): Promise<Ticket> {
  const data = await request("api/tickets", SingleTicketResponseSchema, {
    method: "POST",
    body: JSON.stringify(input),
  });

  return data.tickets;
}

// Partially update a ticket
export async function updateTicket(
  id: string,
  patch: UpdateTicketInput,
  options?: { simulateFail?: boolean },
): Promise<Ticket> {
  const query =
    options?.simulateFail && import.meta.env.DEV ? "?fail=true" : "";

  const data = await request(
    `/api/tickets/${encodeURIComponent(id)}${query}`,
    SingleTicketResponseSchema,
    {
      method: "PATCH",
      body: JSON.stringify(patch),
    },
  );

  return data.tickets;
}

// Delete a ticket
export async function deleteTicket(id: string): Promise<string> {
  const data = await request(
    `api/tickets/${encodeURIComponent(id)}`,
    DeleteTicketResponseSchema,
    {
      method: "DELETE",
    },
  );

  return data.deletedId;
}
