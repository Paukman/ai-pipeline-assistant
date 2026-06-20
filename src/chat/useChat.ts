import { useState, useRef, useEffect } from "react";
import { callApi, executeTool } from "./api";
import type { Message, ApiMessage, ContentBlock } from "./api";

export function useChat() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [apiMessages, setApiMessages] = useState<ApiMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [toolCallInfo, setToolCallInfo] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, toolCallInfo]);

  const sendMessage = async () => {
    if (!input.trim() || loading) return;

    setMessages((prev) => [...prev, { role: "user", content: input }]);

    const newApiMessages: ApiMessage[] = [
      ...apiMessages,
      { role: "user", content: input },
    ];
    setApiMessages(newApiMessages);
    setInput("");
    setLoading(true);
    setToolCallInfo(null);

    try {
      let currentApiMessages = newApiMessages;
      let data = await callApi(currentApiMessages);

      while (data.stop_reason === "tool_use") {
        const toolUseBlock = data.content.find(
          (b: ContentBlock) => b.type === "tool_use",
        );
        if (!toolUseBlock) break;

        setToolCallInfo(
          `Calling tool: ${toolUseBlock.name}(${JSON.stringify(toolUseBlock.input)})`,
        );

        const toolResult = executeTool(
          toolUseBlock.name!,
          toolUseBlock.input as { segment_id: string },
        );

        currentApiMessages = [
          ...currentApiMessages,
          { role: "assistant", content: data.content },
          {
            role: "user",
            content: [
              {
                type: "tool_result",
                tool_use_id: toolUseBlock.id,
                content: toolResult,
              },
            ],
          },
        ];

        data = await callApi(currentApiMessages);
      }

      const textBlock = data.content.find((b: ContentBlock) => b.type === "text");
      const assistantText = textBlock?.text ?? "No response";

      setMessages((prev) => [...prev, { role: "assistant", content: assistantText }]);
      setApiMessages(currentApiMessages);
      setToolCallInfo(null);
    } catch (error) {
      console.error("API error:", error);
      setToolCallInfo(null);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return { messages, input, setInput, loading, toolCallInfo, bottomRef, sendMessage, handleKeyDown };
}
