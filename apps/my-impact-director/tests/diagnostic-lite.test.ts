import assert from "node:assert/strict";
import test from "node:test";
import {
  result,
  notes,
  labels,
  type Answer,
  type Turn,
} from "../src/sie/lite/model";
import { followUp } from "../src/sie/lite/pinky";
import { PILLARS } from "../src/sie/lib/questions";
const sample = (score: number): Answer[] =>
  Array.from({ length: 25 }, (_, i) => ({
    score: i < 20 ? score : null,
    text: i < 20 ? "" : "Our case notes are digital.",
  }));
test("Build 55 completion, rounding and band boundaries", () => {
  for (const [n, b] of [1, 1.8, 2.6, 3.4, 4.2].entries()) {
    const a = sample(Math.floor(b));
    for (let i = 0; i < Math.round((b % 1) * 20); i++) a[i].score!++;
    assert.deepEqual(result(a), { score: b, maturity: labels[n] });
    a[24].text = " ";
    assert.equal(result(a), null);
  }
  const a = sample(3);
  a[0].score = 4;
  assert.equal(result(a)?.score, 3.1);
  a[2].score = 6;
  assert.equal(result(a), null);
  assert.equal(result(sample(4).slice(1)), null);
});
test("Only neutral follow-ups can be emitted, even on adversarial model output", () => {
  for (const { key } of PILLARS) {
    const answers = sample(3),
      turns: Turn[] = [];
    for (let i = 0; i < 10; i++) {
      const q = followUp(
        key,
        answers,
        turns,
        "__proto__",
        i ? "you should start a new KPI" : "case notes",
      );
      assert.match(q.question, /\?$/);
      if (!i) assert.match(q.question, /case notes/);
      assert.doesNotMatch(
        q.question,
        /should|KPI|verified|recommend|roadmap|blueprint/i,
      );
      assert.ok(!turns.some((t) => t.intent === q.intent));
      turns.push(q);
    }
  }
});
test("Unscored notes keep the participant's words and uncertainty", () => {
  const t = {
    intent: "limits",
    question: "Where?",
    field: 4,
    answer: "We don’t know.",
  };
  assert.deepEqual(notes([t]), ["", "", "", "", "We don’t know."]);
});
