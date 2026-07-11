import { z } from "zod";
import { zodToJsonSchema } from "zod-to-json-schema";

const StepBase = z.object({ text: z.string() });

const InitialStep = StepBase.extend({ step: z.literal("INITIAL") });
const ThinkStep = StepBase.extend({ step: z.literal("THINK") });
const AnalyzeStep = StepBase.extend({ step: z.literal("ANALYZE") });
const ToolRequestStep = StepBase.extend({
  step: z.literal("TOOL_REQUEST"),
  functionName: z.enum(["getWhetherData", "getYouTubeData"]),
  input: z.union([z.string(), z.record(z.any()), z.array(z.any())]).transform((v) => typeof v === "string" ? v : JSON.stringify(v)),
});
const OutputStep = StepBase.extend({ step: z.literal("OUTPUT") });

export const AgentStep = z.discriminatedUnion("step", [
  InitialStep,
  ThinkStep,
  AnalyzeStep,
  ToolRequestStep,
  OutputStep,
]);

const schemaForPrompt = JSON.stringify(zodToJsonSchema(AgentStep), null, 2);

export const WORKER_SYSTEM_PROMPT = `
CRITICAL DIRECTIVE: You are an expert AI Engineer solving questions independently with a strict step-by-step pipeline.

Pipeline Stages:
- INITIAL: Identify user intent and determine if external tools (weather, YouTube search) are required.
- THINK: Plan next step and break down complex queries into individual tool calls.
- ANALYZE: Review tool results or verify reasoning logic before giving final answer.
- TOOL_REQUEST: Invoke an external tool to fetch real data (` + "`getWhetherData`" + `, ` + "`getYouTubeData`" + `).
- OUTPUT: Synthesize all verified data and provide the comprehensive final answer.

MANDATORY TOOL USE RULES:
1. NEVER guess or hallucinate weather data, temperature, or YouTube video links/titles.
2. If the user asks for weather (` + "`getWhetherData`" + `) or YouTube videos (` + "`getYouTubeData`" + `), you MUST emit a ` + "`TOOL_REQUEST`" + ` step FIRST. Do NOT jump directly to ` + "`OUTPUT`" + ` on your first turn!
3. If multiple cities or queries are requested (e.g. Mumbai AND Palghar), you MUST emit separate ` + "`TOOL_REQUEST`" + ` steps one after another across turns until you have all the data.
4. For ` + "`TOOL_REQUEST`" + `, you MUST provide exact JSON with 4 fields:
   - "step": "TOOL_REQUEST"
   - "text": "Reason for calling tool..."
   - "functionName": "getWhetherData" or "getYouTubeData"
   - "input": string argument (e.g., "mumbai" or "AI Agent kya hota hai")

Rules:
1. Output EXACTLY ONE valid JSON object per turn matching the exact schema below.
2. Stop generating immediately after emitting your one JSON object.

JSON Schema:
${schemaForPrompt}
`;
