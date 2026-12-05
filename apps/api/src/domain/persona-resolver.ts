export type Persona = "renter" | "agent";
export type KnownUser = Readonly<{ id: string; waId: string; role: Persona; assignedAgentId?: string }>;
export type PersonaReply = Readonly<{ text: string; buttons?: readonly { id: string; title: string }[]; continue: boolean }>;
export interface PersonaRepository { findByWaId(waId: string): Promise<KnownUser | null>; createRenterOnce(waId: string, assignedAgentId: string): Promise<KnownUser>; }
export interface PendingPersonaStore { read(waId: string): Promise<boolean>; mark(waId: string, messageId: string): Promise<boolean>; }

export const personaQuestion: PersonaReply = { text: "How can I help?\nBagaimana saya boleh membantu?", buttons: [{ id: "persona:renter", title: "Rent a home" }, { id: "persona:agent", title: "I'm an agent/owner" }], continue: false };
export const agentHandoff: PersonaReply = { text: "Please contact the broker directly.\nSila hubungi broker secara terus.", continue: false };
export const renterGreeting: PersonaReply = { text: "Great, I can help you find a home. What area are you looking for?\nBaik, saya boleh bantu mencari rumah. Kawasan mana yang anda cari?", continue: true };

export async function resolvePersona(input: Readonly<{ waId: string; messageId: string; actionId?: string; defaultAgentId: string }>, repositories: Readonly<{ users: PersonaRepository; pending: PendingPersonaStore }>): Promise<{ user: KnownUser | null; reply: PersonaReply }> {
  const known = await repositories.users.findByWaId(input.waId);
  if (known) return { user: known, reply: renterGreeting };
  const pending = await repositories.pending.read(input.waId);
  if (!pending) { await repositories.pending.mark(input.waId, input.messageId); return { user: null, reply: personaQuestion }; }
  if (input.actionId === "persona:renter") return { user: await repositories.users.createRenterOnce(input.waId, input.defaultAgentId), reply: renterGreeting };
  if (input.actionId === "persona:agent") return { user: null, reply: agentHandoff };
  return { user: null, reply: personaQuestion };
}
