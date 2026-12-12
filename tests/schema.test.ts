import { describe, it, expect } from "vitest";
import { UpdateTicketSchema } from "../src/shared/schema.ts";

describe("test UpdateTicketSchema", () => {
  it("updating status does not default omitted fileds", () => {
    const result = UpdateTicketSchema.parse({
      status: "blocked",
    });

    expect(result).toEqual({
      status: "blocked",
    });
  });

  it("empty update will be rejected", () => {
    expect(() => UpdateTicketSchema.parse({})).toThrow();
  });

  it("allow explicitly clearing assignees", () => {
    const result = UpdateTicketSchema.parse({
      assignee: null,
    });

    expect(result).toEqual({
      assignee: null,
    });
  });

  it("allow explicitly clearing tags", () => {
    const result = UpdateTicketSchema.parse({
      tags: [],
    });

    expect(result).toEqual({
      tags: [],
    });
  });
});
