# convo-trim

[![CI](https://github.com/forjoa/convo-trim/actions/workflows/ci.yml/badge.svg)](https://github.com/forjoa/convo-trim/actions/workflows/ci.yml)

Trim an LLM chat history to a token budget **without producing a request the API rejects**.

Naively slicing `messages.slice(-n)` breaks in agent loops: you can cut between an assistant `tool_use` and the user
turn that carries its `tool_result`, or start the history on an assistant turn. `convo-trim` drops whole units instead.

- An assistant turn with `tool_use` blocks and the following `tool_result` turn are kept or dropped **together**.
- The kept history always starts on a plain user turn (never an orphaned `tool_result`).
- Optionally pin the first N messages (the task statement) and insert a marker where history was removed.
- Same-role neighbours created by the marker are merged, so roles keep alternating.
- Pluggable token counter (defaults to ~4 chars/token; pass a real tokenizer or the API's `count_tokens` result).

## Install

```bash
npm i github:forjoa/convo-trim
```

Ships compiled ESM with type declarations (`dist/`), so it works in plain Node 18+ as well as Vite, Next.js,
Expo/Metro and Bun. No install scripts run. Try it in the [playground](https://llm-toolkit-playground.vercel.app).

```ts
import { trim } from "convo-trim";

const { messages, dropped, tokens } = trim(history, {
  budget: 50_000,
  keepFirst: 1,
  marker: (n) => ({ role: "user", content: `[${n} earlier messages omitted]` }),
});
```

Zero dependencies, fully typed, tested with Vitest. MIT.
