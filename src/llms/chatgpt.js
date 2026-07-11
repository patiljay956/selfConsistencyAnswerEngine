import dotenv from "dotenv";
dotenv.config();
import OpenAI from "openai";
import { WORKER_SYSTEM_PROMPT } from "../prompts/index.js";
import { runWorkerLoop } from "./workerLoop.js";

const client = new OpenAI();

export async function callChatGPT(userPrompt, options = {}) {
  return runWorkerLoop(
    async (history) => {
      const result = await client.chat.completions.create({
        model: process.env.OPENAI_MODEL,
        max_tokens: 1000,
        response_format: {
          type: "json_object",
        },
        messages: [
          {
            role: "system",
            content: WORKER_SYSTEM_PROMPT,
          },
          ...history,
        ],
      });

      return result.choices[0].message.content;
    },
    userPrompt,
    { provider: "CHATGPT", ...options },
  );
}
