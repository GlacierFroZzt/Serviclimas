type LogLevel = "info" | "warn" | "error";

interface LogPayload {
  level: LogLevel;
  event: string;
  timestamp: string;
  data?: Record<string, unknown>;
}

function writeLog(level: LogLevel, event: string, data?: Record<string, unknown>) {
  const entry: LogPayload = {
    level,
    event,
    timestamp: new Date().toISOString(),
    ...(data ? { data } : {}),
  };
  const line = JSON.stringify(entry);
  if (level === "error") {
    console.error(line);
  } else if (level === "warn") {
    console.warn(line);
  } else {
    console.info(line);
  }
}

export const logger = {
  info: (event: string, data?: Record<string, unknown>) =>
    writeLog("info", event, data),
  warn: (event: string, data?: Record<string, unknown>) =>
    writeLog("warn", event, data),
  error: (event: string, err?: unknown, data?: Record<string, unknown>) =>
    writeLog("error", event, {
      ...data,
      errorMessage: err instanceof Error ? err.message : String(err ?? "unknown"),
    }),
};
