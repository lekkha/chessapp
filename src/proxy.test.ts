// @vitest-environment node
import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { proxy } from "./proxy";

function visit(path: string, country?: string) {
  const headers = country ? { "x-vercel-ip-country": country } : undefined;
  return proxy(new NextRequest(`http://localhost${path}`, { headers }));
}

describe("country check", () => {
  it.each(["FR", "NO", "CH", "GB", "RE"])("shows the message to visitors from %s", (country) => {
    expect(visit("/", country).headers.get("x-middleware-rewrite")).toMatch(/\/unavailable$/);
  });

  it("refuses API requests from a blocked country", async () => {
    const response = visit("/api/chat", "FR");
    expect(response.status).toBe(451);
    expect(await response.json()).toEqual({ error: { code: "countryNotServed" } });
  });

  it.each(["IN", "US", undefined])("lets visitors from %s in", (country) => {
    expect(visit("/", country).headers.get("x-middleware-next")).toBe("1");
  });
});
