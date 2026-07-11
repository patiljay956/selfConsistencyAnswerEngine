import dotenv from "dotenv";
dotenv.config();
import { distribute } from "./services/distributor.js";
import { judge } from "./services/judge.js";

export async function answerEngine(userPrompt) {
  console.log(
    `\n[Answer Engine] Dispatching question to 3 models: "${userPrompt}"...\n`,
  );
  const startTime = Date.now();

  const distributedResults = await distribute(userPrompt);

  console.log(`[Distributor] Results received in ${Date.now() - startTime}ms:`);
  for (const r of distributedResults) {
    if (r.status === "fulfilled") {
      console.log(`  ✓ ${r.provider.toUpperCase()}: Success`);
    } else {
      console.log(`  ✗ ${r.provider.toUpperCase()}: Failed (${r.error})`);
    }
  }

  console.log(`\n[Judge] Synthesizing consensus with Claude Sonnet...\n`);
  const finalJudgment = await judge(userPrompt, distributedResults);

  console.log("=".repeat(60));
  console.log("FINAL SYNTHESIZED JUDGMENT:");
  console.log("=".repeat(60));
  console.log(finalJudgment);
  console.log("=".repeat(60));

  return {
    prompt: userPrompt,
    distributedResults,
    finalJudgment,
  };
}

import readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";

async function startInteractivePrompt() {
  console.log("\n============================================================");
  console.log("🚀 Self-Consistency Answer Engine Interactive CLI");
  console.log("Type your question below and press Enter.");
  console.log("Type 'exit' or 'quit' at any prompt to terminate.");
  console.log("============================================================\n");

  const rl = readline.createInterface({ input, output });

  try {
    while (true) {
      const question = (await rl.question("❓ Enter your question: ")).trim();
      if (!question) continue;
      if (
        question.toLowerCase() === "exit" ||
        question.toLowerCase() === "quit"
      ) {
        console.log("\n👋 Exiting Answer Engine. Goodbye!\n");
        break;
      }

      try {
        await answerEngine(question);
      } catch (err) {
        console.error("\n[Error] Pipeline failed:", err.message || err);
      }
      console.log(
        "\n------------------------------------------------------------\n",
      );
    }
  } finally {
    rl.close();
  }
}

if (process.argv[1] && process.argv[1].endsWith("index.js")) {
  const cliArgs = process.argv.slice(2).join(" ").trim();
  if (cliArgs) {
    answerEngine(cliArgs).catch((err) => {
      console.error("\n[Error] Pipeline failed:", err);
      process.exit(1);
    });
  } else {
    startInteractivePrompt().catch((err) => {
      console.error("\n[Fatal Error]:", err);
      process.exit(1);
    });
  }
}
