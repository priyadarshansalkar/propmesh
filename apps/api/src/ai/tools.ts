import type { AgentRole, AgentTool, JsonSchema, ToolContext } from "./types";
import { z } from "zod";
import type { PropertyVisibilityService } from "../domain/property-visibility";

const emptySchema: JsonSchema = { type: "object", properties: {}, additionalProperties: false };

export const toolRegistry: readonly AgentTool[] = [];

export function toolsForRole(role: AgentRole, registry: readonly AgentTool[] = toolRegistry): readonly AgentTool[] {
  return registry.filter((tool) => tool.role === role);
}

export function toolSchema(tool: AgentTool): JsonSchema { return tool.parameters ?? emptySchema; }

export async function executeTool(tool: AgentTool, context: ToolContext, rawArguments: string) {
  let input: unknown;
  try { input = JSON.parse(rawArguments); } catch { return { ok: false as const, error: "Invalid tool arguments" }; }
  const parsed = tool.input.safeParse(input);
  if (!parsed.success) return { ok: false as const, error: "Invalid tool arguments" };
  if (tool.role !== context.role) return { ok: false as const, error: "Tool is not available for this role" };
  const output = await tool.execute(context, parsed.data);
  const checked = tool.output.safeParse(output);
  return checked.success ? { ok: true as const, value: checked.data } : { ok: false as const, error: "Tool returned an invalid result" };
}

const propertySearchInput = z.strictObject({ area: z.string().min(1).max(80).optional(), budgetMax: z.number().int().positive().max(100000).optional(), bedrooms: z.number().int().min(0).max(20).optional() });
const propertySearchOutput = z.strictObject({ properties: z.array(z.object({ detail_ref: z.string(), title: z.string(), area: z.string(), rent: z.number(), bedrooms: z.number() })).max(10) });

export function createRenterPropertyTools(service: PropertyVisibilityService): readonly AgentTool[] {
  return [{
    name: "search_properties",
    description: "Search properties visible to the authenticated renter.",
    role: "renter",
    input: propertySearchInput,
    output: propertySearchOutput,
    parameters: { type: "object", properties: { area: { type: "string" }, budgetMax: { type: "number" }, bedrooms: { type: "integer" } }, additionalProperties: false },
    async execute(context, input) {
      if (!context.assignedAgentId) return { properties: [] };
      const properties = await service.visibleProperties({ renterId: context.userId, assignedAgentId: context.assignedAgentId }, input);
      return { properties: properties.slice(0, 10).map(({ detail_ref, title, area, rent, bedrooms }) => ({ detail_ref, title, area, rent, bedrooms })) };
    },
  } satisfies AgentTool<typeof propertySearchInput, typeof propertySearchOutput>];
}
