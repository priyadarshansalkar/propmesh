import { beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
vi.mock("server-only", () => ({}));
import { executeTool } from "./tools";
import { createOpenAIRunner, type ResponsesClient } from "./openai-runner";
import type { AgentContext, AgentLogger, AgentTool } from "./types";

const context: AgentContext = { role: "renter", userId: "60123456789", history: [], message: "Find a home", now: new Date("2026-12-05T00:00:00Z") };
const logger: AgentLogger = { info: vi.fn() };
const textResponse = (text: string) => ({ output: [{ type: "message" }], output_text: text });
const fakeClient = (...responses: readonly object[]): ResponsesClient => {
  let index = 0;
  return { responses: { create: vi.fn(async () => responses[Math.min(index++, responses.length - 1)] as never) } };
};
const tool: AgentTool = { name: "search", description: "Search properties", role: "renter", input: z.strictObject({ area: z.string() }), output: z.strictObject({ count: z.number() }), parameters: { type: "object", properties: { area: { type: "string" } }, required: ["area"], additionalProperties: false }, execute: vi.fn(async () => ({ count: 2 })) };

beforeEach(() => {
  process.env.OPENAI_API_KEY = "test-key";
  process.env.OPENAI_MODEL = "test-model";
  delete process.env.MAX_AGENT_STEPS;
  delete process.env.AGENT_TIMEOUT_MS;
  vi.clearAllMocks();
});

describe("OpenAI agent runner", () => {
  it("returns a no-tool response and logs privacy-safe metadata", async () => {
    const result = await createOpenAIRunner(fakeClient(textResponse("Hello")), [], logger).run(context);
    expect(result.text).toBe("Hello");
    expect(result.handoff).toBe(false);
    expect(logger.info).toHaveBeenCalledWith(expect.objectContaining({ userId: "*******6789", outcome: "final", tools: [] }));
    expect(JSON.stringify((logger.info as ReturnType<typeof vi.fn>).mock.calls)).not.toContain("Find a home");
  });

  it("feeds a tool result back using the same call id", async () => {
    const client = fakeClient({ output: [{ type: "function_call", call_id: "call-1", name: "search", arguments: '{"area":"Bangsar"}' }] }, textResponse("Two homes"));
    const result = await createOpenAIRunner(client, [tool], logger).run(context);
    expect(result.text).toBe("Two homes");
    const secondInput = (client.responses.create as ReturnType<typeof vi.fn>).mock.calls[1][0] as { input: readonly { call_id?: string }[] };
    expect(secondInput.input.some((item) => item.call_id === "call-1")).toBe(true);
    expect(tool.execute).toHaveBeenCalledOnce();
  });

  it("supports sequential calls within the cap", async () => {
    const client = fakeClient({ output: [{ type: "function_call", call_id: "a", name: "search", arguments: '{"area":"Bangsar"}' }] }, { output: [{ type: "function_call", call_id: "b", name: "search", arguments: '{"area":"TTDI"}' }] }, textResponse("Done"));
    const result = await createOpenAIRunner(client, [tool], logger).run(context);
    expect(result.steps).toBe(3);
    expect(tool.execute).toHaveBeenCalledTimes(2);
  });

  it("returns a handoff at the step cap", async () => {
    process.env.MAX_AGENT_STEPS = "2";
    const client = fakeClient({ output: [{ type: "function_call", call_id: "a", name: "search", arguments: '{"area":"Bangsar"}' }] });
    const result = await createOpenAIRunner(client, [tool], logger).run(context);
    expect(result.handoff).toBe(true);
    expect(result.steps).toBe(2);
    expect(logger.info).toHaveBeenCalledWith(expect.objectContaining({ outcome: "step_cap" }));
  });

  it("falls back on timeout and API errors", async () => {
    process.env.AGENT_TIMEOUT_MS = "1000";
    const timeoutClient: ResponsesClient = { responses: { create: (_input, options) => new Promise<never>((_resolve, reject) => options?.signal?.addEventListener("abort", () => reject(new Error("aborted")))) } };
    await expect(createOpenAIRunner(timeoutClient, [], logger).run(context)).resolves.toMatchObject({ handoff: true });
    await expect(createOpenAIRunner({ responses: { create: vi.fn(async () => { throw new Error("provider"); }) } }, [], logger).run(context)).resolves.toMatchObject({ handoff: true });
  });

  it("refuses invalid arguments, forbidden roles, and unsafe output", async () => {
    const agentTool: AgentTool = { ...tool, role: "agent", execute: vi.fn(async () => ({ count: 1 })) };
    expect((await executeTool(tool, { role: "renter", userId: "u" }, "bad-json")).ok).toBe(false);
    expect((await executeTool(agentTool, { role: "renter", userId: "u" }, '{"area":"Bangsar"}'))).toEqual({ ok: false, error: "Tool is not available for this role" });
    const unsafe: AgentTool = { ...tool, output: z.strictObject({ title: z.string() }), execute: vi.fn(async () => ({ title: "A", phone: "60123456789" })) };
    expect((await executeTool(unsafe, { role: "renter", userId: "u" }, '{"area":"Bangsar"}')).ok).toBe(false);
  });
});
