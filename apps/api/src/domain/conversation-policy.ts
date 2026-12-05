export function isStopCommand(text: string): boolean {
  const normalized = text.normalize("NFKC").trim().toUpperCase();
  return normalized === "STOP" || normalized === "UNSUBSCRIBE";
}

export async function processBeforeAi<T>(input: { kind: "text"; text: string } | { kind: "action" } | { kind: "opt_out" },
  persistAndInvalidate: () => Promise<"applied" | "duplicate" | "conflict">, continueTurn: () => Promise<T>) {
  if (input.kind === "opt_out" || (input.kind === "text" && isStopCommand(input.text))) {
    const outcome = await persistAndInvalidate();
    return { kind: outcome === "conflict" ? "conflict" : "opted_out" } as const;
  }
  return { kind: "continue", value: await continueTurn() } as const;
}

export function isCurrentWork(current: Readonly<{ optedOut: boolean; generation: number; revision: number }>,
  queued: Readonly<{ generation: number; revision: number }>): boolean {
  return !current.optedOut && current.generation === queued.generation && current.revision === queued.revision;
}
