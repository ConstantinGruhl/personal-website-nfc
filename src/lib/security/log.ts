import "server-only";

type SecurityEvent = {
  event: string;
  outcome: "success" | "rejected" | "error";
  subjectId?: string;
  reason?: string;
};

export function securityLog(entry: SecurityEvent): void {
  const safe = {
    timestamp: new Date().toISOString(),
    event: entry.event.replace(/[^a-z0-9:_-]/gi, "").slice(0, 80),
    outcome: entry.outcome,
    ...(entry.subjectId ? { subjectId: entry.subjectId.slice(0, 80) } : {}),
    ...(entry.reason ? { reason: entry.reason.replace(/[^a-z0-9:_-]/gi, "").slice(0, 80) } : {}),
  };
  if (entry.outcome === "error") console.error(JSON.stringify(safe));
  else console.info(JSON.stringify(safe));
}
