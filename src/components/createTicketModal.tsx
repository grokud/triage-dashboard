import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { useForm, type SubmitHandler } from "react-hook-form";
import { ApiError, createTicket } from "../lib/client.ts";
import {
  CreateTicketSchema,
  type CreateTicketInput,
  type CreateTicketParsed,
  type Ticket,
} from "../shared/schema.ts";

interface CreateTicketModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreated: (newTicket: Ticket) => void;
}

export function CreateTicketModal({ isOpen, onClose, onCreated }: CreateTicketModalProps) {
  const [submitError, setSubmitError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<CreateTicketInput, unknown, CreateTicketParsed>({
    resolver: zodResolver(CreateTicketSchema),
    defaultValues: {
      title: "",
      description: "",
      status: "triage",
      priority: "medium",
      assignee: null,
      tags: [],
    },
  });

  useEffect(() => {
    if (!isOpen) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const parseTags = (tags: unknown): string[] => {
    if (Array.isArray(tags)) {
      return tags.filter((tag: unknown): tag is string => typeof tag === "string");
    }
    if (typeof tags !== "string") {
      return [];
    }
    return tags
      .split(",")
      .map((tag) => tag.trim())
      .filter((tag) => tag !== "");
  };

  const onSubmit: SubmitHandler<CreateTicketParsed> = async (data) => {
    setSubmitError(null);

    try {
      const ticket = await createTicket(data);
      reset();
      onCreated(ticket);
      onClose();
    } catch (error) {
      if (error instanceof ApiError && error.details && typeof error.details === "object") {
        const fieldErrors = error.details as Record<string, string[] | undefined>;
        for (const [field, messages] of Object.entries(fieldErrors)) {
          if (messages?.length) {
            setError(field as keyof CreateTicketParsed, {
              type: "server",
              message: messages[0],
            });
          }
        }
      }

      setSubmitError(error instanceof Error ? error.message : "Failed to create ticket");
    }
  };

  const inputClass =
    "w-full rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400";
  const labelClass = "block text-xs font-medium text-slate-300";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="new-ticket"
        className="w-full max-w-lg space-y-4 rounded-xl border border-slate-800 bg-slate-900 p-6 shadow-xl"
      >
        <header className="flex items-center justify-between">
          <h2 id="new-ticket" className="text-base font-semibold text-slate-100">
            New Ticket
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="rounded-lg px-2 py-1 text-slate-400 hover:text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
          >
            Close
          </button>
        </header>

        <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className={labelClass} htmlFor="ticket-title">
              Title
            </label>
            <input
              id="ticket-title"
              {...register("title")}
              aria-invalid={!!errors.title}
              className={inputClass}
            />
            {errors.title && (
              <p role="alert" className="mt-1 text-xs text-rose-300">
                {errors.title.message}
              </p>
            )}
          </div>

          <div>
            <label className={labelClass} htmlFor="ticket-description">
              Description
            </label>
            <textarea
              id="ticket-description"
              {...register("description")}
              rows={4}
              aria-invalid={!!errors.description}
              className={inputClass}
            />
            {errors.description && (
              <p role="alert" className="mt-1 text-xs text-rose-300">
                {errors.description.message}
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelClass} htmlFor="ticket-status">
                Status
              </label>
              <select
                id="ticket-status"
                {...register("status")}
                aria-invalid={!!errors.status}
                className={inputClass}
              >
                <option value="triage">Triage</option>
                <option value="in_progress">In Progress</option>
                <option value="blocked">Blocked</option>
                <option value="resolved">Resolved</option>
              </select>
              {errors.status && (
                <p role="alert" className="mt-1 text-xs text-rose-300">
                  {errors.status.message}
                </p>
              )}
            </div>

            <div>
              <label className={labelClass} htmlFor="ticket-priority">
                Priority
              </label>
              <select
                id="ticket-priority"
                {...register("priority")}
                aria-invalid={!!errors.priority}
                className={inputClass}
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="critical">Critical</option>
              </select>
              {errors.priority && (
                <p role="alert" className="mt-1 text-xs text-rose-300">
                  {errors.priority.message}
                </p>
              )}
            </div>
          </div>

          <div>
            <label className={labelClass} htmlFor="ticket-assignee">
              Assignee (optional)
            </label>
            <input
              id="ticket-assignee"
              type="text"
              {...register("assignee", {
                setValueAs: (assignee: unknown) => {
                  if (typeof assignee !== "string") return null;
                  const trimmed = assignee.trim();
                  return trimmed === "" ? null : trimmed;
                },
              })}
              aria-invalid={!!errors.assignee}
              className={inputClass}
            />
            {errors.assignee && (
              <p role="alert" className="mt-1 text-xs text-rose-300">
                {errors.assignee.message}
              </p>
            )}
          </div>

          <div>
            <label className={labelClass} htmlFor="ticket-tags">
              Tags (comma separated, optional)
            </label>
            <input
              id="ticket-tags"
              type="text"
              {...register("tags", {
                setValueAs: parseTags,
              })}
              aria-invalid={!!errors.tags}
              className={inputClass}
            />
            {errors.tags && (
              <p role="alert" className="mt-1 text-xs text-rose-300">
                {errors.tags.message}
              </p>
            )}
          </div>

          {submitError && (
            <p
              role="alert"
              className="rounded-lg border border-rose-500/30 bg-rose-950/30 px-3 py-2 text-sm text-rose-200"
            >
              {submitError}
            </p>
          )}

          <footer className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="rounded-lg border border-slate-800 px-3.5 py-1.5 text-xs font-medium text-slate-300 hover:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSubmitting ? "Creating..." : "Create ticket"}
            </button>
          </footer>
        </form>
      </div>
    </div>
  );
}
