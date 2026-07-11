import dotenv from "dotenv";
dotenv.config();
import Anthropic from "@anthropic-ai/sdk";
import { WORKER_SYSTEM_PROMPT } from "../prompts/index.js";
import { runWorkerLoop } from "./workerLoop.js";

const client = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

export async function callClaude(userPrompt, options = {}) {
  return runWorkerLoop(
    async (history) => {
      const res = await client.messages.create({
        model: process.env.ANTHROPIC_MODEL,
        max_tokens: 1000,
        system: WORKER_SYSTEM_PROMPT,
        messages: history,
      });

      const textBlocks = res.content
        .filter((block) => block.type === "text")
        .map((block) => block.text);

      return textBlocks.join("\n").trim() || res.content[0]?.text || "";
    },
    userPrompt,
    { provider: "CLAUDE", ...options },
  );
}
