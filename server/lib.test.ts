import { describe, expect, it } from "vitest";
import { access, decrypt, encrypt, idTokenPayload } from "./lib";

const now = new Date("2026-12-15T00:00:00Z");
const later = (days: number) => new Date(now.getTime() + days * 864e5).toISOString();

describe("access (trial and plan rules)", () => {
  it("allows a running trial and counts days left", () => {
    expect(access({ plan: "trial", trial_ends: later(3.2), paid_until: null }, now)).toEqual({ allowed: true, status: "trial", daysLeft: 4 });
  });
  it("locks an ended trial", () => {
    expect(access({ plan: "trial", trial_ends: later(-1), paid_until: null }, now)).toMatchObject({ allowed: false, status: "expired" });
  });
  it("allows a paid account until paid_until, then locks it", () => {
    expect(access({ plan: "active", trial_ends: later(-30), paid_until: later(10) }, now)).toMatchObject({ allowed: true, status: "active", daysLeft: 10 });
    expect(access({ plan: "active", trial_ends: later(-30), paid_until: later(-1) }, now)).toMatchObject({ allowed: false, status: "expired" });
  });
  it("allows a paid account with no end date", () => {
    expect(access({ plan: "active", trial_ends: later(-30), paid_until: null }, now)).toMatchObject({ allowed: true, daysLeft: null });
  });
  it("always locks a disabled account", () => {
    expect(access({ plan: "disabled", trial_ends: later(5), paid_until: later(30) }, now).allowed).toBe(false);
  });
});

describe("token encryption", () => {
  it("round-trips and uses a fresh IV each time", async () => {
    const a = await encrypt("secret-1", "1//refresh-token");
    const b = await encrypt("secret-1", "1//refresh-token");
    expect(a).not.toBe(b);
    expect(await decrypt("secret-1", a)).toBe("1//refresh-token");
    await expect(decrypt("wrong-secret", a)).rejects.toThrow();
  });
});

describe("idTokenPayload", () => {
  it("reads the Google id_token payload", () => {
    const payload = Buffer.from(JSON.stringify({ sub: "123", email: "a@b.co", name: "Añ" })).toString("base64url");
    expect(idTokenPayload(`x.${payload}.y`)).toMatchObject({ sub: "123", email: "a@b.co", name: "Añ" });
  });
});
