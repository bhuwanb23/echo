/** Structured JSON logging (stack spec §11) — picked up by Forge log pipeline. */

export type LogLevel = 'debug' | 'info' | 'warn' | 'error'

export function log(
  level: LogLevel,
  message: string,
  context?: Record<string, unknown>,
): void {
  const entry = {
    level,
    message,
    timestamp: new Date().toISOString(),
    ...context,
  }
  const line = JSON.stringify(entry)
  if (level === 'error') {
    // eslint-disable-next-line no-console -- structured logger is the console boundary
    console.error(line)
  } else if (level === 'warn') {
    // eslint-disable-next-line no-console -- structured logger is the console boundary
    console.warn(line)
  } else {
    // eslint-disable-next-line no-console -- structured logger is the console boundary
    console.log(line)
  }
}
