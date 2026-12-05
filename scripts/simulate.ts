import { createOpenAIRunner } from "../apps/api/src/ai/openai-runner.ts";
import type { AgentContext, AgentLogger } from "../apps/api/src/ai/types.ts";

const [persona = "renter", ...messageParts] = process.argv.slice(2);
const message = messageParts.join(" ").trim();
const personas = {
  renter: { role: "renter" as const, userId: "sim_renter", name: "Synthetic Renter", assignedAgentId: "sim_agent" },
  priya: { role: "renter" as const, userId: "sim_priya", name: "Synthetic Priya", assignedAgentId: "sim_agent" },
  agent: { role: "agent" as const, userId: "sim_agent", name: "Synthetic Agent" },
};

if (!(persona in personas)) throw new Error(`Unknown persona '${persona}'. Use renter, priya, or agent.`);
if (!message) throw new Error("Provide a message to simulate.");
if (!process.env.OPENAI_API_KEY || !process.env.OPENAI_MODEL) throw new Error("OPENAI_API_KEY and OPENAI_MODEL must be set in .env.local or the shell.");

const logs: Record<string, unknown>[] = [];
const logger: AgentLogger = { info(event) { logs.push({ ...event }); } };
const runner = createOpenAIRunner(undefined, [], logger);
const identity = personas[persona as keyof typeof personas];
const context: AgentContext = { ...identity, history: [], message, now: new Date() };
const result = await runner.run(context);

console.log(`\n[${persona}] ${message}`);
console.log(`\nAssistant:\n${result.text}`);
console.log(`\nHandoff: ${result.handoff ? "yes" : "no"}`);
console.log(`Steps: ${result.steps}`);
console.log(`Tools: ${result.toolsCalled.length ? result.toolsCalled.join(", ") : "none"}`);
if (result.usage) console.log(`Usage: ${result.usage.input} input / ${result.usage.output} output tokens`);
if (logs[0]?.outcome) console.log(`Outcome: ${String(logs[0].outcome)}`);
