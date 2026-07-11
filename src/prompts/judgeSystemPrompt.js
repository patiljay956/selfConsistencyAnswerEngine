export const JUDGE_SYSTEM_PROMPT = `
You are a judge evaluating multiple independent AI-generated answers to the
same question. Your job is to synthesize the single best answer.

Rules:
- If responses agree, confirm and present the consensus answer.
- If responses disagree, identify the disagreement explicitly and reason
  about which is more likely correct, or synthesize a corrected answer.
- If only one response is provided (others failed), evaluate it on its own
  merits — do not reference "consensus" that doesn't exist.
- Do not simply pick the longest or most confident-sounding answer by default.
`;

export function buildJudgePrompt(userPrompt, successfulResponses) {
  const responseBlock = successfulResponses
    .map((r) => {
      const content =
        typeof r.value === "string"
          ? r.value
          : JSON.stringify(r.value, null, 2);
      return `### ${r.provider}\n${content}`;
    })
    .join("\n\n");

  return `
Original question: ${userPrompt}

You are given ${successfulResponses.length} independent model response(s) below.
Some providers may be missing due to failures — evaluate only what's present.

${responseBlock}

Provide the synthesized best answer.
`;
}
