export const estimateTokens = (m) => Math.ceil((typeof m.content === "string" ? m.content : JSON.stringify(m.content)).length / 4) + 4;
const blocks = (m) => (typeof m.content === "string" ? [] : m.content);
const toolUseIds = (m) => blocks(m).filter((b) => b.type === "tool_use").map((b) => b.id);
const isToolResultTurn = (m) => blocks(m).some((b) => b.type === "tool_result");
/**
 * Groups messages into units that must be kept or dropped together: an assistant turn
 * with tool_use blocks and the user turn carrying their tool_results form one unit.
 */
export function units(messages) {
    const out = [];
    for (let i = 0; i < messages.length; i++) {
        const m = messages[i];
        const next = messages[i + 1];
        if (m.role === "assistant" && toolUseIds(m).length && next && isToolResultTurn(next)) {
            out.push([m, next]);
            i++;
        }
        else {
            out.push([m]);
        }
    }
    return out;
}
/**
 * Keeps the newest messages that fit the budget (plus the first `keepFirst`), dropping
 * whole tool units from the middle, and makes sure the result starts with a user turn
 * that is not an orphaned tool_result, as the API requires.
 */
export function trim(messages, opts) {
    const count = opts.count ?? estimateTokens;
    const all = units(messages);
    const headCount = Math.min(opts.keepFirst ?? 0, messages.length);
    const head = [];
    let taken = 0;
    while (all.length && taken < headCount) {
        const u = all.shift();
        head.push(u);
        taken += u.length;
    }
    const cost = (u) => u.reduce((s, m) => s + count(m), 0);
    let tokens = head.reduce((s, u) => s + cost(u), 0);
    const markerCost = opts.marker ? count(opts.marker(1)) : 0;
    const tail = [];
    for (let i = all.length - 1; i >= 0; i--) {
        const u = all[i];
        const dropping = i > 0;
        const extra = dropping && opts.marker ? markerCost : 0;
        if (tokens + cost(u) + extra > opts.budget)
            break;
        tail.unshift(u);
        tokens += cost(u);
    }
    // The kept tail must start with a plain user turn (not an assistant turn or a tool_result).
    while (tail.length && (tail[0][0].role !== "user" || isToolResultTurn(tail[0][0]))) {
        tokens -= cost(tail.shift());
    }
    const keptCount = [...head, ...tail].reduce((s, u) => s + u.length, 0);
    const dropped = messages.length - keptCount;
    const result = head.flat();
    if (dropped > 0 && opts.marker) {
        const marker = opts.marker(dropped);
        result.push(marker);
        tokens += count(marker);
    }
    result.push(...tail.flat());
    return { messages: mergeAdjacent(result), dropped, tokens };
}
/** Consecutive same-role turns (e.g. head + marker) are merged to keep roles alternating. */
function mergeAdjacent(messages) {
    const out = [];
    for (const m of messages) {
        const prev = out.at(-1);
        if (prev && prev.role === m.role) {
            const toBlocks = (c) => (typeof c === "string" ? [{ type: "text", text: c }] : c);
            out[out.length - 1] = { role: m.role, content: [...toBlocks(prev.content), ...toBlocks(m.content)] };
        }
        else {
            out.push(m);
        }
    }
    return out;
}
//# sourceMappingURL=index.js.map