export function mediaStatus({ source, failed }) {
  if (failed) return "error";
  return source ? "ready" : "unavailable";
}
