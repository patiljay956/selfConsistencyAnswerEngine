import { callChatGPT } from "../llms/chatgpt.js";
import { callClaude } from "../llms/claude.js";
import { callGemini } from "../llms/gemini.js";

const PROVIDER_TIMEOUT_MS = 15000;

function withTimeout(promise, ms, label) {
  return Promise.race([
    promise,
    new Promise((_, reject) =>
      setTimeout(
        () => reject(new Error(`${label} timed out after ${ms}ms`)),
        ms,
      ),
    ),
  ]);
}

export async function distribute(userPrompt, options = {}) {
  const tasks = [
    {
      name: "gemini",
      fn: () =>
        withTimeout(
          callGemini(userPrompt, options),
          PROVIDER_TIMEOUT_MS,
          "gemini",
        ),
    },
    {
      name: "claude",
      fn: () =>
        withTimeout(
          callClaude(userPrompt, options),
          PROVIDER_TIMEOUT_MS,
          "claude",
        ),
    },
    {
      name: "chatgpt",
      fn: () =>
        withTimeout(
          callChatGPT(userPrompt, options),
          PROVIDER_TIMEOUT_MS,
          "chatgpt",
        ),
    },
  ];

  const results = await Promise.allSettled(tasks.map((t) => t.fn()));

  return tasks.map((t, i) => ({
    provider: t.name,
    status: results[i].status,
    value: results[i].status === "fulfilled" ? results[i].value : null,
    error:
      results[i].status === "rejected"
        ? results[i].reason?.message || String(results[i].reason)
        : null,
  }));
}
