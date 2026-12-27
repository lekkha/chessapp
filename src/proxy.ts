import { type NextRequest, NextResponse } from "next/server";
import { errorResponse } from "@/server/errorResponse";
import { isCountryServed } from "@/server/servedCountries";

/**
 * Runs before every page and API request, so no AI call can be made from a blocked country. It skips
 * the engine's files, because they make no AI calls.
 */
export function proxy(request: NextRequest) {
  if (isCountryServed(request.headers.get("x-vercel-ip-country"))) return NextResponse.next();
  if (request.nextUrl.pathname.startsWith("/api/")) return errorResponse("countryNotServed");
  return NextResponse.rewrite(new URL("/unavailable", request.url));
}

export const config = { matcher: "/((?!_next/|engine/|icon.svg).*)" };
