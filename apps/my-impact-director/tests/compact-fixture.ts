import assert from "node:assert/strict";
export function compactFixture(body: any, invalid = false) {
  const { messages, model } = body;
  assert.ok(["gpt-6-astra", "gpt-6.1-sol"].includes(model));
  assert.equal(
    body.reasoning_effort,
    model === "gpt-6.1-sol" ? "medium" : "high",
  );
  const { tests, principles, inspected } = JSON.parse(
    messages.at(-1).content[0].text,
  );
  const fields = body.response_format.json_schema.schema.properties;
  const imagePages = messages
    .at(-1)
    .content.filter((m: any) => m.type === "image_url").length;
  assert.equal(imagePages, inspected.length);
  const design = tests[0]?.id.startsWith("report.");
  if (design) assert.ok(imagePages > 0);
  const answer = {
    findings: Object.fromEntries(
      tests.map(({ id }: { id: string }, index: number) => [
        id,
        {
          status: "assessed",
          score: 2,
          rationale:
            "The supplied evidence shows attendance but leaves room for improvement.",
          improvement:
            "Follow up with attendees to document changes after the event.",
          limitation: null,
          evidenceIds: invalid && !index ? [999999] : [1],
          visualPages: design ? [1] : [],
        },
      ]),
    ),
    sections: Object.fromEntries(
      principles.map((name: string) => [
        name,
        {
          finding: "Attendance was tracked in the report.",
          uncertainty: "The baseline is not available.",
          action: "Add evidence to the section on " + name,
          challenge: "Attendance alone cannot show outcomes.",
          example: "Report outcomes alongside attendance.",
        },
      ]),
    ),
    recoveredPages: [],
    summary:
      fields.summary.type === "null"
        ? null
        : {
            priorities: principles,
            summary: "The report records attendance.",
            headline: "Clear attendance measures",
            strength: "The data is well structured.",
            weakness: "Report the underlying baseline.",
          },
    audit:
      fields.audit.type === "null"
        ? null
        : {
            observations: inspected.map((page: number) => ({
              page,
              readable: true,
              description:
                "The headline identifies a clear attendance measure.",
            })),
            editorial: {
              verdict:
                "The attendance figures are clearly presented but need a baseline.",
              attention: "The leading heading draws attention to results.",
              scoreConsistency: "consistent",
              scoreExplanation: "The score reflects missing comparison data.",
              readerTest: Object.fromEntries(
                ["outcomes", "scale", "limitations", "nextSteps"].map((key) => [
                  key,
                  {
                    finding: "Attendance is described in the report.",
                    page: 1,
                    access: "effortful",
                  },
                ]),
              ),
            },
          },
  };
  assert.equal(body.stream, true);
  assert.deepEqual(body.stream_options, { include_usage: true });
  const stream = [
    { choices: [{ index: 0, delta: { role: "assistant", content: "" } }] },
    { choices: [{ index: 0, delta: { content: JSON.stringify(answer) } }] },
    { choices: [{ index: 0, delta: {}, finish_reason: "stop" }] },
    { choices: [], usage: { prompt_tokens: 150, completion_tokens: 50 } },
  ]
    .map(
      (data) =>
        "data: " +
        JSON.stringify({ model, id: "synthetic-compact", ...data }) +
        "\n\n",
    )
    .join("");
  return new Response(stream + "data: [DONE]\n\n", {
    headers: { "content-type": "text/event-stream" },
  });
}
