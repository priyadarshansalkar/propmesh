import "server-only";
import { getDatabase } from "./mongo";
import { readServerConfig } from "./env";
import { guardInbound, type RateCounter } from "../domain/abuse-guard";
import { resolvePersona, type KnownUser, type PendingPersonaStore, type PersonaRepository } from "../domain/persona-resolver";
import type { AgentLogger, AgentRunner } from "../ai/types";
import type { WhatsAppOutboxPort, WhatsAppOutboxRecord, WhatsAppProcessor } from "../channels/whatsapp";
import { MongoWhatsAppOutbox } from "./whatsapp-outbox";
import { createOpenAIRunner } from "../ai/openai-runner";

type UserDocument = Partial<KnownUser> & { _id: string; waId: string; role: "renter" | "agent"; assignedAgentId?: string; status?: "active" | "blocked" };

function masked(sender: string) { return sender.length <= 4 ? "****" : `${"*".repeat(sender.length - 4)}${sender.slice(-4)}`; }
function staticPayload(text: string, buttons?: readonly { id: string; title: string }[]): WhatsAppOutboxRecord["payload"] {
  return buttons?.length ? { kind: "reply_buttons", text, buttons } : { kind: "text", text };
}

class MongoUserRepository implements PersonaRepository {
  async findByWaId(waId: string): Promise<KnownUser | null> {
    const user = await (await getDatabase()).collection<UserDocument>("users").findOne({ waId, status: "active" });
    return user ? { id: user._id, waId: user.waId, role: user.role, assignedAgentId: user.assignedAgentId } : null;
  }
  async createRenterOnce(waId: string, assignedAgentId: string): Promise<KnownUser> {
    const collection = (await getDatabase()).collection<UserDocument>("users");
    const user: UserDocument = { _id: `usr_${waId}`, id: `usr_${waId}`, waId, role: "renter", assignedAgentId };
    await collection.updateOne({ waId }, { $setOnInsert: { ...user, status: "active" } }, { upsert: true });
    const created = await collection.findOne({ waId });
    if (!created) throw new Error("renter_creation_failed");
    return { id: created._id, waId: created.waId, role: created.role, assignedAgentId: created.assignedAgentId };
  }
}

class MongoPendingPersonaStore implements PendingPersonaStore {
  async read(waId: string) { return Boolean(await (await getDatabase()).collection<{ _id: string }>("pending_personas").findOne({ _id: waId })); }
  async mark(waId: string, messageId: string) { const result = await (await getDatabase()).collection<{ _id: string; messageId: string; createdAt: Date }>("pending_personas").updateOne({ _id: waId }, { $setOnInsert: { _id: waId, messageId, createdAt: new Date() } }, { upsert: true }); return result.upsertedCount === 1; }
}

class MongoRateCounter implements RateCounter {
  async increment(key: string, expiresAt: Date) {
    const result = await (await getDatabase()).collection<{ _id: string; count: number }>("rate_limits").findOneAndUpdate({ _id: key }, { $inc: { count: 1 }, $setOnInsert: { expiresAt } }, { upsert: true, returnDocument: "after" });
    return result?.count ?? 1;
  }
}

export type InboundProcessorDependencies = Readonly<{
  users: PersonaRepository;
  pending: PendingPersonaStore;
  counter: RateCounter;
  outbox: WhatsAppOutboxPort;
  runner: AgentRunner;
  defaultAgentId: string;
  logger: AgentLogger;
  now?: () => Date;
}>;

export function createWhatsAppInboundProcessor(dependencies: InboundProcessorDependencies): WhatsAppProcessor {
  const now = dependencies.now ?? (() => new Date());
  return async (message) => {
    const input = message.input;
    const enqueue = async (payload: WhatsAppOutboxRecord["payload"], suffix: string) => {
      await dependencies.outbox.enqueueOnce({ idempotencyKey: `wa:${message.providerMessageId}:${suffix}`, recipient: message.sender, payload, status: "pending", attempts: 0, lastError: null, createdAt: now() });
    };
    if (input.kind === "unsupported") {
      await enqueue(staticPayload("I can only read text messages.\nSaya hanya boleh membaca mesej teks."), "unsupported");
      return;
    }
    const text = input.kind === "text" ? input.text : input.title;
    const abuse = await guardInbound(message.sender, text, now(), dependencies.counter, dependencies.logger);
    if (abuse.kind !== "allow") {
      if (abuse.kind === "block") await enqueue(staticPayload(abuse.reply), `abuse:${abuse.reason}`);
      return;
    }
    const persona = await resolvePersona({ waId: message.sender, messageId: message.providerMessageId, actionId: input.kind === "action" ? input.actionId : undefined, defaultAgentId: dependencies.defaultAgentId }, { users: dependencies.users, pending: dependencies.pending });
    if (persona.reply.text || persona.reply.buttons) {
      await enqueue(staticPayload(persona.reply.text, persona.reply.buttons), "persona");
      if (!persona.user || !persona.reply.continue) return;
    }
    const user = persona.user;
    if (!user) return;
    const result = await dependencies.runner.run({ role: user.role, userId: user.waId, history: [], message: text, now: now(), assignedAgentId: user.assignedAgentId });
    await enqueue(staticPayload(result.text), "assistant");
    dependencies.logger.info({ event: "whatsapp_inbound_processed", sender: masked(message.sender), role: user.role, handoff: result.handoff });
  };
}

export function createDefaultWhatsAppInboundProcessor(): WhatsAppProcessor {
  const config = readServerConfig();
  return createWhatsAppInboundProcessor({ users: new MongoUserRepository(), pending: new MongoPendingPersonaStore(), counter: new MongoRateCounter(), outbox: new MongoWhatsAppOutbox(), runner: createOpenAIRunner(), defaultAgentId: config.DEFAULT_AGENT_ID, logger: { info: (event) => console.info(JSON.stringify(event)) } });
}
