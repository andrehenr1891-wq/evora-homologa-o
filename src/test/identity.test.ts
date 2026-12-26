import { describe, it, expect } from "vitest";
import { createOrganizationSchema, renameOrganizationSchema } from "@/modules/identity/schemas";
describe("Organization input rules", () => {
  it("rejects an empty name", () => {
    expect(createOrganizationSchema.safeParse({ name: " " }).success).toBe(false);
  });
  it("normalizes surrounding whitespace", () => {
    expect(createOrganizationSchema.parse({ name: " EVORA " }).name).toBe("EVORA");
  });
  it("rejects invalid organization identifiers", () => {
    expect(
      renameOrganizationSchema.safeParse({ id: "other-organization", name: "EVORA" }).success,
    ).toBe(false);
  });
});
