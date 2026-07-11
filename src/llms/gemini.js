import dotenv from "dotenv";
dotenv.config();
import { GoogleGenAI } from "@google/genai";
import { WORKER_SYSTEM_PROMPT } from "../prompts/index.js";
import { runWorkerLoop } from "./workerLoop.js";

const client = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function callGemini(userPrompt, options = {}) {
  return runWorkerLoop(
    async (history) => {
      const formattedContents = history.map((m) => ({
        role: m.role === "assistant" ? "model" : "user",
        parts: [{ text: m.content }],
      }));

      const res = await client.models.generateContent({
        model: process.env.GEMINI_MODEL,
        config: {
          systemInstruction: WORKER_SYSTEM_PROMPT,
          responseMimeType: "application/json",
        },
        contents: formattedContents,
      });

      return res.text;
    },
    userPrompt,
    { provider: "GEMINI", ...options },
  );
}
