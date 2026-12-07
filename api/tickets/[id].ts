import type { VercelRequest, VercelResponse } from "@vercel/node";
import z from "zod";
import { UpdateTicketSchema } from "../../src/shared/schema.ts";
import { deleteTicket, simulateLatency, updateTicket } from "../_store.ts";

export default async function handler(
  req: VercelRequest,
  res: VercelResponse,
): Promise<void> {
  // Reject unsupported HTTP methods
  if (req.method !== "PATCH" && req.method !== "DELETE") {
    res.setHeader("Allow", "PATCH, DELETE");

    res.status(405).json({
      error: `Method ${req.method ?? "UNKNOWN"} Not Allowed`,
    });

    return;
  }

  // simulated latency
  await simulateLatency(300);

  // chaos testing hook
  if (req.query.fail === "true") {
    res.status(500).json({
      error: "Simulated server failure (?fail=true)",
    });
    return;
  }

  const rawId = req.query.id;
  if (typeof rawId !== "string" || rawId.trim().length === 0) {
    res.status(400).json({
      error: "Invalid or missing ticket ID",
    });
    return;
  }

  const id = rawId.trim();

  // PATCH endpoint
  if (req.method === "PATCH") {
    const parsed = UpdateTicketSchema.safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({
        error: "Validation failed",
        details: z.flattenError(parsed.error).fieldErrors,
      });

      return;
    }

    const updated = updateTicket(id, parsed.data);

    if (!updated) {
      res.status(404).json({
        error: `Ticket ${id} Not Found`,
      });

      return;
    }

    res.status(200).json({
      ticket: updated,
    });
    return;
  }

  // DELETE endpoint
  if (req.method == "DELETE") {
    const deleted = deleteTicket(id);

    if (!deleted) {
      res.status(404).json({
        error: `Ticket ${id} Not Found`,
      });

      return;
    }

    res.status(200).json({ deletedId: id });
    return;
  }
}
