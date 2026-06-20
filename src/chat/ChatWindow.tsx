import { Button, Input, Layout, Tag, Typography, theme } from "antd";
import { LoadingOutlined, SettingOutlined } from "@ant-design/icons";
import { useChat } from "./useChat";

const { Header, Content, Footer } = Layout;
const { Text, Title } = Typography;

export function ChatWindow() {
  const { token } = theme.useToken();
  const { messages, input, setInput, loading, toolCallInfo, bottomRef, sendMessage, handleKeyDown } =
    useChat();

  return (
    <Layout
      style={{
        height: "100vh",
        maxWidth: 800,
        margin: "0 auto",
        borderInline: `1px solid ${token.colorBorder}`,
      }}
    >
      <Header
        style={{
          height: "auto",
          lineHeight: "normal",
          padding: "16px 24px",
          borderBottom: `1px solid ${token.colorBorder}`,
          background: token.colorBgContainer,
        }}
      >
        <Title level={4} style={{ margin: 0 }}>
          Enbridge Pipeline Assistant
        </Title>
        <Text type="secondary" style={{ fontSize: 12 }}>
          Gas Transmission Operations
        </Text>
      </Header>

      <Content
        style={{
          overflowY: "auto",
          padding: 24,
          display: "flex",
          flexDirection: "column",
          gap: 16,
          background: token.colorBgLayout,
        }}
      >
        {messages.length === 0 && (
          <div style={{ textAlign: "center", marginTop: 60 }}>
            <Text type="secondary">
              Ask about pipeline segments P001, P002, or P003
            </Text>
            <br />
            <Text type="secondary" style={{ fontSize: 12, fontStyle: "italic" }}>
              Try: "What is the status of pipeline P003?"
            </Text>
          </div>
        )}

        {messages.map((msg, i) => (
          <div
            key={i}
            style={{
              display: "flex",
              flexDirection: "column",
              alignSelf: msg.role === "user" ? "flex-end" : "flex-start",
              alignItems: msg.role === "user" ? "flex-end" : "flex-start",
              maxWidth: "85%",
              gap: 4,
            }}
          >
            <Text
              style={{
                fontSize: 11,
                textTransform: "uppercase",
                letterSpacing: "0.5px",
                color: token.colorTextTertiary,
              }}
            >
              {msg.role === "user" ? "You" : "Assistant"}
            </Text>
            <div
              style={{
                padding: "10px 14px",
                borderRadius: 12,
                borderBottomRightRadius: msg.role === "user" ? 4 : 12,
                borderBottomLeftRadius: msg.role === "user" ? 12 : 4,
                background:
                  msg.role === "user" ? token.colorPrimary : token.colorBgElevated,
                color: msg.role === "user" ? "#fff" : token.colorText,
                border:
                  msg.role === "user" ? "none" : `1px solid ${token.colorBorder}`,
                fontSize: 14,
                lineHeight: 1.6,
                whiteSpace: "pre-wrap",
              }}
            >
              {msg.content}
            </div>
          </div>
        ))}

        {toolCallInfo && (
          <Tag
            icon={<SettingOutlined spin />}
            color="success"
            style={{
              alignSelf: "flex-start",
              maxWidth: "85%",
              fontFamily: "monospace",
              whiteSpace: "normal",
              padding: "6px 10px",
            }}
          >
            {toolCallInfo}
          </Tag>
        )}

        {loading && !toolCallInfo && (
          <div
            style={{
              alignSelf: "flex-start",
              display: "flex",
              flexDirection: "column",
              gap: 4,
            }}
          >
            <Text
              style={{
                fontSize: 11,
                textTransform: "uppercase",
                letterSpacing: "0.5px",
                color: token.colorTextTertiary,
              }}
            >
              Assistant
            </Text>
            <div
              style={{
                padding: "10px 14px",
                borderRadius: 12,
                borderBottomLeftRadius: 4,
                background: token.colorBgElevated,
                border: `1px solid ${token.colorBorder}`,
                fontSize: 14,
                color: token.colorTextTertiary,
                fontStyle: "italic",
                display: "flex",
                alignItems: "center",
                gap: 8,
              }}
            >
              <LoadingOutlined />
              Thinking…
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </Content>

      <Footer
        style={{
          padding: "12px 24px",
          borderTop: `1px solid ${token.colorBorder}`,
          background: token.colorBgContainer,
          display: "flex",
          gap: 12,
          alignItems: "flex-end",
        }}
      >
        <Input.TextArea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder='Try: "What is the status of P001?" or "Are there any alerts?"'
          autoSize={{ minRows: 2, maxRows: 4 }}
          disabled={loading}
          style={{ flex: 1 }}
        />
        <Button
          type="primary"
          onClick={sendMessage}
          disabled={loading || !input.trim()}
          style={{ height: "auto", minHeight: 38 }}
        >
          {loading ? <LoadingOutlined /> : "Send"}
        </Button>
      </Footer>
    </Layout>
  );
}
