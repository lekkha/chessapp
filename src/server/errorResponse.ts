import type { ErrorCode, ErrorReply } from "@/shared/chatApi";

const STATUS_BY_CODE: Record<ErrorCode, number> = {
  emptyMessage: 400,
  messageTooLong: 413,
  invalidRequest: 400,
  tooManyMessages: 429,
  freeLimitReached: 503,
  serverError: 500,
  countryNotServed: 451,
};

export function errorResponse(code: ErrorCode, tryAgainAt?: Date): Response {
  const body: ErrorReply = { error: { code, tryAgainAt: tryAgainAt?.toISOString() } };
  return Response.json(body, { status: STATUS_BY_CODE[code] });
}
