import { AgentStep } from "../prompts/index.js";
import { executeTool } from "../services/tools.js";

export async function runWorkerLoop(executeTurnFn, userPrompt, options = {}) {
  const {
    maxSteps = 6,
    maxRetries = 2,
    provider = "MODEL",
    silent = false,
  } = options;
  const history = [{ role: "user", content: userPrompt }];

  let stepsTaken = 0;

  while (stepsTaken < maxSteps) {
    stepsTaken++;
    let parsedStep = null;
    let retries = 0;

    while (retries <= maxRetries) {
      const rawResponse = await executeTurnFn(history);
      const cleaned = rawResponse.replace(/```json|```/g, "").trim();

      let json;
      try {
        json = JSON.parse(cleaned);
      } catch (err) {
        if (retries === maxRetries) {
          throw new Error(
            `Model returned invalid JSON syntax after ${maxRetries} retries: ${cleaned}`,
          );
        }
        retries++;
        if (!silent)
          console.log(
            `  ⚠️ [${provider.padEnd(7)} #${stepsTaken}] Auto-Repair (${retries}/${maxRetries}): Fixing JSON syntax...`,
          );
        history.push({ role: "assistant", content: rawResponse });
        history.push({
          role: "user",
          content:
            'Your output was not valid JSON. You must return exactly ONE valid JSON object matching the required schema: {"step": "INITIAL" | "THINK" | "ANALYZE" | "TOOL_REQUEST" | "OUTPUT", "text": "..."}.',
        });
        continue;
      }

      const result = AgentStep.safeParse(json);
      if (!result.success) {
        if (retries === maxRetries) {
          throw new Error(
            `Validation Error: ${JSON.stringify(result.error.issues)}`,
          );
        }
        retries++;
        if (!silent)
          console.log(
            `  ⚠️ [${provider.padEnd(7)} #${stepsTaken}] Auto-Repair (${retries}/${maxRetries}): Fixing schema mismatch...`,
          );
        history.push({ role: "assistant", content: rawResponse });
        history.push({
          role: "user",
          content: `Validation failed: ${result.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join(", ")}. If step is "TOOL_REQUEST", you MUST include: "step" ("TOOL_REQUEST"), "text" (string), "functionName" ("getWhetherData" or "getYouTubeData"), and "input" (string). For all other steps ("INITIAL", "THINK", "ANALYZE", "OUTPUT"), include "step" and "text" (string). Return ONE corrected JSON object.`,
        });
        continue;
      }

      parsedStep = result.data;
      history.push({ role: "assistant", content: JSON.stringify(parsedStep) });

      if (!silent) {
        const icons = {
          INITIAL: "🎯",
          THINK: "🤔",
          ANALYZE: "🔍",
          TOOL_REQUEST: "🛠️ ",
          OUTPUT: "🏁",
        };
        const icon = icons[parsedStep.step] || "⚡";
        let shortText = parsedStep.text
          ? parsedStep.text.replace(/\r?\n|\r/g, " ").trim()
          : "";
        if (shortText.length > 75)
          shortText = shortText.substring(0, 75) + "...";
        if (parsedStep.step === "TOOL_REQUEST") {
          shortText = `Tool: ${parsedStep.functionName}(${parsedStep.input}) -> ${shortText}`;
        }
        console.log(
          `  [${provider.padEnd(7)} #${stepsTaken}] ${icon} ${parsedStep.step.padEnd(12)} : ${shortText}`,
        );
      }
      break;
    }

    if (!parsedStep) {
      throw new Error("Failed to get valid step from model");
    }

    if (parsedStep.step === "OUTPUT") {
      return parsedStep.text;
    } else if (stepsTaken >= maxSteps - 1) {
      history.push({
        role: "user",
        content: `You are on the final step. You MUST now return the final synthesized answer right now in valid JSON format with step set exactly to "OUTPUT" and text containing your complete final answer.`,
      });
    } else if (parsedStep.step === "TOOL_REQUEST") {
      const toolResult = await executeTool(parsedStep.functionName, parsedStep.input);
      history.push({
        role: "user",
        content: `Tool ${parsedStep.functionName} result: ${toolResult}. Now continue with the next step (THINK, ANALYZE, or OUTPUT) in valid JSON format.`,
      });
    } else {
      history.push({
        role: "user",
        content: `Step ${parsedStep.step} received and verified. Now proceed directly to the next step (THINK, ANALYZE, or OUTPUT) in valid JSON format matching the schema.`,
      });
    }
  }

  throw new Error(
    `Max steps (${maxSteps}) reached without producing OUTPUT step.`,
  );
}
