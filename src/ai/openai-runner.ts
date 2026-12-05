import OpenAI from "openai";
import { readOpenAIConfig } from "../infrastructure/env";
import { cleanReply } from "./format";
import { systemPrompt } from "./prompt";
import { executeTool, toolsForRole, toolSchema } from "./tools";
import type { AgentContext, AgentLogger, AgentResult, AgentRunner } from "./types";
import { toolRegistry } from "./tools";

type ResponseItem = Readonly<{ type: string; call_id?: string; name?: string; arguments?: string; output_text?: string }>;
type ModelResponse = Readonly<{ output: readonly ResponseItem[]; output_text?: string; usage?: { input_tokens?: number; output_tokens?: number } }>;
export type ResponsesClient = { responses: { create(input: Record<string, unknown>, options?: { signal?: AbortSignal }): Promise<ModelResponse> } };

const fallback = "I’m unable to complete that right now. I’ll hand this to a human agent.";

export function createOpenAIRunner(client?: ResponsesClient, registry = toolRegistry, logger: AgentLogger = { info: (event) => console.info(JSON.stringify(event)) }): AgentRunner {
  const config = readOpenAIConfig();
  const resolvedClient = client ?? (new OpenAI({ apiKey: config.apiKey }) as unknown as ResponsesClient);
  return { run: (context) => runLoop(resolvedClient, config, context, registry, logger) };
}

function maskedUserId(userId: string) { return /^\d+$/.test(userId) ? `${"*".repeat(Math.max(0, userId.length - 4))}${userId.slice(-4)}` : userId; }

async function runLoop(client: ResponsesClient, config: { model: string; maxSteps: number; timeoutMs: number }, context: AgentContext, registry: typeof toolRegistry, logger: AgentLogger): Promise<AgentResult> {
  const started = Date.now();
  const tools = toolsForRole(context.role, registry);
  const input: unknown[] = [...context.history.map((item) => ({ role: item.role, content: item.text })), { role: "user", content: context.message }];
  const called: string[] = [];
  let steps = 0;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), config.timeoutMs);
  const finish = (result: AgentResult, outcome: string): AgentResult => {
    logger.info({ role: context.role, userId: maskedUserId(context.userId), tools: called, steps: result.steps, latencyMs: Date.now() - started, usage: result.usage ?? null, outcome });
    return result;
  };
  try {
    for (let step = 1; step <= config.maxSteps; step++) {
      steps = step;
      const response = await client.responses.create({ model: config.model, instructions: systemPrompt(context), input, tools: tools.map((tool) => ({ type: "function", name: tool.name, description: tool.description, parameters: toolSchema(tool) })) }, { signal: controller.signal });
      input.push(...response.output);
      const calls = response.output.filter((item) => item.type === "function_call" && item.call_id && item.name);
      if (calls.length === 0) return finish({ text: cleanReply(response.output_text ?? fallback).join("\n\n"), handoff: response.output_text === undefined, toolsCalled: called, steps: step, usage: response.usage ? { input: response.usage.input_tokens ?? 0, output: response.usage.output_tokens ?? 0 } : undefined }, "final");
      for (const call of calls) {
        called.push(call.name as string);
        const tool = tools.find((candidate) => candidate.name === call.name);
        const result = tool ? await executeTool(tool, { role: context.role, userId: context.userId }, call.arguments ?? "{}").catch(() => ({ ok: false as const, error: "Tool failed" })) : { ok: false as const, error: "Unknown tool" };
        input.push({ type: "function_call_output", call_id: call.call_id, output: JSON.stringify(result.ok ? result.value : { error: result.error }) });
      }
    }
    return finish({ text: fallback, handoff: true, toolsCalled: called, steps: config.maxSteps }, "step_cap");
  } catch {
    return finish({ text: fallback, handoff: true, toolsCalled: called, steps }, controller.signal.aborted ? "timeout" : "error");
  } finally {
    clearTimeout(timer);
  }
}
