import type { z } from "zod";

export type AgentRole = "renter" | "agent";
export type AgentContext = Readonly<{ role: AgentRole; userId: string; history: readonly { role: "user" | "assistant"; text: string }[]; message: string; name?: string; criteria?: string; openViewing?: string; assignedAgentId?: string; now: Date }>;
export type ToolContext = Readonly<{ role: AgentRole; userId: string; assignedAgentId?: string }>;
export type JsonSchema = Readonly<Record<string, unknown>>;

export type AgentResult = Readonly<{ text: string; handoff: boolean; toolsCalled: readonly string[]; steps: number; usage?: Readonly<{ input: number; output: number }> }>;
export interface AgentLogger { info(event: Readonly<Record<string, unknown>>): void; }

export interface AgentTool<I extends z.ZodType = z.ZodType, O extends z.ZodType = z.ZodType> {
  name: string;
  description: string;
  role: AgentRole;
  input: I;
  output: O;
  parameters: JsonSchema;
  execute(context: ToolContext, input: z.output<I>): Promise<unknown>;
}

export interface AgentRunner {
  run(context: AgentContext): Promise<AgentResult>;
}
