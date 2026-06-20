import { ConfigProvider, theme } from "antd";
import { ChatWindow } from "./chat/ChatWindow";

function App() {
  return (
    <ConfigProvider theme={{ algorithm: theme.darkAlgorithm }}>
      <ChatWindow />
    </ConfigProvider>
  );
}

export default App;
