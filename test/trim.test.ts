import { describe, expect, it } from "vitest";
import { trim, units, type Message } from "../src/index.js";

const u = (t: string): Message => ({ role: "user", content: t });
const a = (t: string): Message => ({ role: "assistant", content: t });
const toolCall = (id: string): Message => ({ role: "assistant", content: [{ type: "tool_use", id, name: "x", input: {} }] });
const toolResult = (id: string): Message => ({ role: "user", content: [{ type: "tool_result", tool_use_id: id, content: "ok" }] });
const one = () => 1;

describe("units", () => {
  it("binds tool calls to their results", () => {
    expect(units([u("q"), toolCall("t1"), toolResult("t1"), a("done")]).map((x) => x.length)).toEqual([1, 2, 1]);
  });
});

describe("trim", () => {
  it("returns everything when it fits", () => {
    const msgs = [u("a"), a("b")];
    expect(trim(msgs, { budget: 10, count: one })).toEqual({ messages: msgs, dropped: 0, tokens: 2 });
  });

  it("keeps the newest turns and starts on a user turn", () => {
    const msgs = [u("1"), a("2"), u("3"), a("4"), u("5")];
    const r = trim(msgs, { budget: 2, count: one });
    expect(r.messages).toEqual([u("5")]);
    expect(r.dropped).toBe(4);
  });

  it("never splits a tool_use from its tool_result", () => {
    const msgs = [u("q"), toolCall("t1"), toolResult("t1"), a("answer"), u("next")];
    const r = trim(msgs, { budget: 3, count: one });
    // [toolCall, toolResult] doesn't fit with the tail, and an orphan result is never kept
    expect(r.messages).toEqual([u("next")]);
    expect(r.messages.some((m) => typeof m.content !== "string" && m.content[0]!.type === "tool_result")).toBe(false);
  });

  it("keeps the first messages and inserts a marker where history was dropped", () => {
    const msgs = [u("task"), a("ok"), u("old"), a("old answer"), u("latest")];
    const r = trim(msgs, {
      budget: 4,
      count: one,
      keepFirst: 2,
      marker: (n) => ({ role: "user", content: `[${n} earlier messages omitted]` }),
    });
    expect(r.messages).toEqual([u("task"), a("ok"), { role: "user", content: [
      { type: "text", text: "[2 earlier messages omitted]" },
      { type: "text", text: "latest" },
    ] }]);
    expect(r.dropped).toBe(2);
  });

  it("uses the default estimator", () => {
    const r = trim([u("x".repeat(400)), a("y".repeat(40)), u("z")], { budget: 30 });
    expect(r.messages).toEqual([u("z")]);
  });
});
