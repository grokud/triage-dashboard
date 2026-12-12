import z from "zod";

export const TicketStatusSchema = z.enum(["triage", "in_progress", "blocked", "resolved"]);

export const TicketPrioritySchema = z.enum(["low", "medium", "high", "critical"]);

export const TICKET_STATUS = TicketStatusSchema.options;
export const TICKET_PRIORITY = TicketPrioritySchema.options;

export const TicketSchema = z.object({
  id: z.string().min(1),
  title: z
    .string()
    .trim()
    .min(5, "Title must be at least 5 characters")
    .max(120, "Title cannot exceed 120 characters"),

  description: z
    .string()
    .trim()
    .min(20, "Description must be at least 20 characters")
    .max(5000, "Description cannot exceed 5000 characters"),

  status: TicketStatusSchema,
  priority: TicketPrioritySchema,

  assignee: z.string().trim().min(1).nullable(),
  tags: z.array(z.string().trim().min(1).max(24)).max(8),

  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});

// reusable field schema
const ticketFields = {
  title: TicketSchema.shape.title,
  description: TicketSchema.shape.description,
  status: TicketStatusSchema,
  priority: TicketPrioritySchema,
  assignee: z.string().trim().min(1).nullable(),
  tags: z.array(z.string().trim().min(1).max(24)).max(8),
};

export const CreateTicketSchema = z.object({
  ...ticketFields,
  // defaults assigned to the rest
  status: TicketStatusSchema.default("triage"),
  priority: TicketPrioritySchema.default("medium"),
  assignee: z.string().trim().min(1).nullable().default(null),
  tags: z.array(z.string().trim().min(1).max(24)).max(8).default([]),
});

export const UpdateTicketSchema = z
  .object({
    title: ticketFields.title,
    description: ticketFields.description,
    status: ticketFields.status,
    priority: ticketFields.priority,
    assignee: ticketFields.assignee,
    tags: ticketFields.tags,
  })
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided for update",
  });

export const TicketListResponseSchema = z.object({
  tickets: z.array(TicketSchema),
});

export const SingleTicketResponseSchema = z.object({
  ticket: TicketSchema,
});

// types infered from zod schemas
export type TicketStatus = z.infer<typeof TicketStatusSchema>;
export type TicketPriority = z.infer<typeof TicketPrioritySchema>;
export type Ticket = z.infer<typeof TicketSchema>;
export type CreateTicketInput = z.input<typeof CreateTicketSchema>;
export type CreateTicketParsed = z.output<typeof CreateTicketSchema>;
export type UpdateTicketInput = z.infer<typeof UpdateTicketSchema>;
export type TicketListResponse = z.infer<typeof TicketListResponseSchema>;
export type SingleTicketResponse = z.infer<typeof SingleTicketResponseSchema>;
