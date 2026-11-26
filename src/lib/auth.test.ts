import { describe, expect, it } from "vitest";
import { pickRole, toLoginEmail } from "./auth";

describe("auth helpers", () => {
  it("maps a bare user name to the internal login email", () => {
    expect(toLoginEmail(" ADMIN ")).toBe("admin@inventario.local");
  });
  it("keeps a full email as typed (lowercased)", () => {
    expect(toLoginEmail("Ana@Empresa.com")).toBe("ana@empresa.com");
  });
  it("admin wins when an account has both roles", () => {
    expect(pickRole(["armador", "admin"])).toBe("admin");
  });
  it("an account without a role gets no access", () => {
    expect(pickRole([])).toBeNull();
  });
});
