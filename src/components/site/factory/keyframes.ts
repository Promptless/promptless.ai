// Keyframes for a loop whose parts come and go at moments given in seconds.
interface Span {
  loop: number;
  /** Null means from the beginning. */
  from: number | null;
  /** Null means until just before the loop starts over. */
  to?: number | null;
  /** Where it comes in from, as a transform. */
  enter?: string;
}

/** A part shows from one moment to another, and is gone the rest of the time. */
export function shows(name: string, { loop, from, to = null, enter }: Span): string {
  const at = (seconds: number) => `${((Math.min(seconds, loop) / loop) * 100).toFixed(2)}%`;
  const out = enter ? `opacity:0;transform:${enter}` : 'opacity:0';
  const on = enter ? 'opacity:1;transform:none' : 'opacity:1';
  const start = from === null ? `0%{${on}}` : `0%,${at(from)}{${out}}${at(from + 0.4)}{${on}}`;
  const end = to === null ? `${at(loop - 0.8)}{${on}}${at(loop - 0.3)},100%{${out}}` : `${at(to)}{${on}}${at(to + 0.3)},${at(loop - 0.3)}{${out}}100%{${from === null ? on : out}}`;
  return `@keyframes ${name}{${start}${end}}`;
}
