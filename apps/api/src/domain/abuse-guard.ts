export const MAX_MESSAGE_LENGTH = 1000;
export const REPEATED_RUN_LENGTH = 20;
export const REPETITION_MIN_LENGTH = 10;
export const REPETITION_RATIO = 0.8;
export const MAX_MESSAGES_PER_MINUTE = 10;

export type RateCounter = Readonly<{ increment(key: string, expiresAt: Date): Promise<number> }>;
export type AbuseResult = Readonly<{ kind: "allow" }> | Readonly<{ kind: "block"; reason: "too_long" | "repeated_chars" | "rate_limited"; reply: string }> | Readonly<{ kind: "drop"; reason: "rate_limited" }>;

export const tooLongReply = "Please send a shorter message.\nSila hantar mesej yang lebih pendek.";
export const repeatedCharsReply = "Please send a normal text message.\nSila hantar mesej teks biasa.";
export const slowDownReply = "Please slow down and try again in a moment.\nSila perlahankan mesej dan cuba lagi sebentar.";

function masked(sender: string) { return sender.length <= 4 ? "****" : `${"*".repeat(sender.length - 4)}${sender.slice(-4)}`; }
function hasRepeatedCharacters(text: string) {
  let run = 1;
  for (let index = 1; index < text.length; index++) { run = text[index] === text[index - 1] ? run + 1 : 1; if (run >= REPEATED_RUN_LENGTH) return true; }
  if (text.length < REPETITION_MIN_LENGTH) return false;
  const counts = new Map<string, number>();
  for (const character of text) counts.set(character, (counts.get(character) ?? 0) + 1);
  return Math.max(...counts.values()) / text.length >= REPETITION_RATIO;
}

export async function guardInbound(sender: string, text: string, now: Date, counter: RateCounter, logger: { info(event: Readonly<Record<string, unknown>>): void }): Promise<AbuseResult> {
  const window = new Date(now); window.setSeconds(0, 0);
  const key = `${sender}:${window.toISOString().slice(0, 16).replace(/[-T:]/g, "")}`;
  const count = await counter.increment(key, new Date(window.getTime() + 60_000));
  if (count > MAX_MESSAGES_PER_MINUTE) { if (count === MAX_MESSAGES_PER_MINUTE + 1) { logger.info({ reason: "rate_limited", sender: masked(sender) }); return { kind: "block", reason: "rate_limited", reply: slowDownReply }; } return { kind: "drop", reason: "rate_limited" }; }
  if (text.length > MAX_MESSAGE_LENGTH) { logger.info({ reason: "too_long", sender: masked(sender) }); return { kind: "block", reason: "too_long", reply: tooLongReply }; }
  if (hasRepeatedCharacters(text)) { logger.info({ reason: "repeated_chars", sender: masked(sender) }); return { kind: "block", reason: "repeated_chars", reply: repeatedCharsReply }; }
  return { kind: "allow" };
}
