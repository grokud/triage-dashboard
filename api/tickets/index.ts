import type { VercelRequest, VercelResponse } from "@vercel/node";
import z from "zod";
import { CreateTicketSchema } from "../../src/shared/schema.ts";
import { createTicket, listTickets, simulateLatency } from "../_store.ts";

export default async function handler(
  req: VercelRequest,
  res: VercelResponse,
): Promise<void> {
  // Reject unsupposted HTTP methods
  if (req.method !== "GET" && req.method !== "POST") {
    res.setHeader("Allow", "GET, POST");

    res.status(405).json({
      error: `Method ${req.method ?? "UNKNOWN"} Not Allowed`,
    });

    return;
  }

  // simulate network latency
  await simulateLatency(300);

  // chaos testing hook
  if (req.query.fail === "true") {
    res.status(500).json({
      error: "Simulated server failure (?fail=true)",
    });
    return;
  }

  // GET endpoint
  if (req.method === "GET") {
    const tickets = listTickets();

    res.status(200).json({ tickets });
    return;
  }

  // POST endpoint
  if (req.method === "POST") {
    const parsed = CreateTicketSchema.safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({
        error: "Validation error",
        details: z.flattenError(parsed.error).fieldErrors,
      });

      return;
    }

    const ticket = createTicket(parsed.data);

    res.status(201).json({ ticket });
    return;
  }
}
