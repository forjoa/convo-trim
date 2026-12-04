/** A message in the Anthropic Messages API shape (string or content blocks). */
export interface Block {
    type: string;
    text?: string;
    id?: string;
    tool_use_id?: string;
    [key: string]: unknown;
}
export interface Message {
    role: "user" | "assistant";
    content: string | Block[];
}
export interface TrimOptions {
    /** Maximum tokens for the kept messages. */
    budget: number;
    /** Token estimator; defaults to ~4 characters per token. */
    count?: (m: Message) => number;
    /** Always keep the first N messages (e.g. the task statement). Default 0. */
    keepFirst?: number;
    /** Inserted where messages were dropped, so the model knows history is missing. */
    marker?: (dropped: number) => Message;
}
export interface TrimResult {
    messages: Message[];
    dropped: number;
    tokens: number;
}
export declare const estimateTokens: (m: Message) => number;
/**
 * Groups messages into units that must be kept or dropped together: an assistant turn
 * with tool_use blocks and the user turn carrying their tool_results form one unit.
 */
export declare function units(messages: Message[]): Message[][];
/**
 * Keeps the newest messages that fit the budget (plus the first `keepFirst`), dropping
 * whole tool units from the middle, and makes sure the result starts with a user turn
 * that is not an orphaned tool_result, as the API requires.
 */
export declare function trim(messages: Message[], opts: TrimOptions): TrimResult;
