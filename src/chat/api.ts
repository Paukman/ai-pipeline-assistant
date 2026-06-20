import { buildRagContext } from "../rag/rag";

const ANTHROPIC_API_KEY = import.meta.env.VITE_ANTHROPIC_API_KEY;

export interface Message {
  role: "user" | "assistant";
  content: string;
}

export interface ContentBlock {
  type: "text" | "tool_use" | "tool_result";
  text?: string;
  id?: string;
  name?: string;
  input?: Record<string, string>;
  tool_use_id?: string;
  content?: string;
}

export interface ApiMessage {
  role: "user" | "assistant";
  content: string | ContentBlock[];
}

const PIPELINE_DB: Record<string, object> = {
  P001: {
    id: "P001",
    name: "Alberta Mainline Segment 1",
    status: "operational",
    pressure_kpa: 6800,
    flow_rate_m3h: 1240,
    temperature_c: 12,
    last_inspection: "2026-03-15",
    alerts: [],
  },
  P002: {
    id: "P002",
    name: "BC Southern Corridor",
    status: "maintenance",
    pressure_kpa: 0,
    flow_rate_m3h: 0,
    temperature_c: 8,
    last_inspection: "2025-11-20",
    alerts: ["Scheduled maintenance until Jun 22 2026"],
  },
  P003: {
    id: "P003",
    name: "Saskatchewan East Loop",
    status: "warning",
    pressure_kpa: 7200,
    flow_rate_m3h: 980,
    temperature_c: 15,
    last_inspection: "2026-01-08",
    alerts: ["Pressure above nominal threshold", "Inspection recommended"],
  },
};

export const tools = [
  {
    name: "get_pipeline_data",
    description:
      "Retrieves real-time operational data for a pipeline segment including status, pressure, flow rate, temperature, last inspection date, and any active alerts. Use this when the user asks about a specific pipeline segment.",
    input_schema: {
      type: "object",
      properties: {
        segment_id: {
          type: "string",
          description: "The pipeline segment ID e.g. P001, P002, P003",
        },
      },
      required: ["segment_id"],
    },
  },
];

export function executeTool(name: string, input: { segment_id: string }): string {
  if (name === "get_pipeline_data") {
    const data = PIPELINE_DB[input.segment_id.toUpperCase()];
    if (!data) {
      return JSON.stringify({
        error: `No data found for segment ${input.segment_id}. Available segments: P001, P002, P003`,
      });
    }
    return JSON.stringify(data);
  }
  return JSON.stringify({ error: "Unknown tool" });
}

const BASE_SYSTEM_PROMPT =
  "You are a pipeline operations assistant for Enbridge Gas Transmission. You have access to real-time pipeline data. When users ask about pipeline segments, always use the get_pipeline_data tool to fetch current data before responding. Available segments are P001, P002, and P003.";

function extractUserQuery(msgs: ApiMessage[]): string {
  const last = [...msgs].reverse().find((m) => m.role === "user");
  if (!last) return "";
  if (typeof last.content === "string") return last.content;
  const textBlock = last.content.find((b) => b.type === "text");
  return textBlock?.text ?? "";
}

export async function callApi(msgs: ApiMessage[]): Promise<{ stop_reason: string; content: ContentBlock[] }> {
  const query = extractUserQuery(msgs);
  const ragContext = buildRagContext(query);
  const system = ragContext ? `${BASE_SYSTEM_PROMPT}\n\n${ragContext}` : BASE_SYSTEM_PROMPT;

  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": ANTHROPIC_API_KEY,
      "anthropic-version": "2023-06-01",
      "anthropic-dangerous-direct-browser-access": "true",
    },
    body: JSON.stringify({
      model: "claude-sonnet-4-6",
      max_tokens: 1024,
      system,
      tools,
      messages: msgs,
    }),
  });
  return response.json();
}
