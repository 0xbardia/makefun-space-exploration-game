// log.js — the ship's log: the running record of what was found. One job:
// keep the entries the player (and the judge) reads, newest first.

export function createLog() {
  return { entries: [] };
}

export function logEntry(log, text, kind = 'info') {
  log.entries.unshift({ text, kind, at: performance.now() });
  if (log.entries.length > 7) log.entries.length = 7;
}

export function logLines(log) {
  return log.entries.map((e) => e.text);
}
