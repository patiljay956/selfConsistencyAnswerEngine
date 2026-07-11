import dotenv from "dotenv";
dotenv.config();
import Anthropic from "@anthropic-ai/sdk";
import { JUDGE_SYSTEM_PROMPT, buildJudgePrompt } from "../prompts/index.js";

const client = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

async function callClaudeSonnet(prompt, systemInstruction) {
  const model =
    process.env.JUDGE_MODEL ||
    process.env.ANTHROPIC_MODEL ||
    "claude-haiku-4-5";

  const res = await client.messages.create({
    model,
    max_tokens: 1500,
    system: systemInstruction,
    messages: [
      {
        role: "user",
        content: prompt,
      },
    ],
  });

  const textBlocks = res.content
    .filter((block) => block.type === "text")
    .map((block) => block.text);

  return (
    textBlocks.join("\n").trim() ||
    res.content[0]?.text ||
    JSON.stringify(res.content)
  );
}

export async function judge(userPrompt, distributedResults) {
  const successful = distributedResults.filter((r) => r.status === "fulfilled");

  if (successful.length === 0) {
    throw new Error("All providers failed — cannot judge");
  }

  const prompt = buildJudgePrompt(userPrompt, successful);
  return callClaudeSonnet(prompt, JUDGE_SYSTEM_PROMPT);
}
