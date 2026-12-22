/** One line per thing worth knowing. Names of files and players stay out of it: ids are enough to look them up. */
export interface Log {
  info(message: string): void
  error(message: string, error?: unknown): void
}

export const consoleLog: Log = {
  info: (message) => console.log(`${new Date().toISOString()} ${message}`),
  error: (message, error) => console.error(`${new Date().toISOString()} ${message}`, error ?? ''),
}

export const silentLog: Log = { info: () => {}, error: () => {} }
