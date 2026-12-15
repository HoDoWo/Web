export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export function getBackendUrl(): string {
  return (
    process.env.HODOWO_BACKEND_URL || "http://localhost:8000"
  ).replace(/\/+$/, "");
}

export function isDynamicServerError(error: unknown): boolean {
  return (
    isRecord(error) &&
    (error.digest === "DYNAMIC_SERVER_USAGE" ||
      error.digest === "HANGING_PROMISE_REJECTION")
  );
}
