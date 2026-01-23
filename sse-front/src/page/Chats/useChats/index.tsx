import { useWebSocket } from "@/hooks/useWebSocket";

interface ChatMessage {
    type: string;
    content: string;
    timestamp: string;
    sender?: string;
}

export const useChats = () => {
    const { connectionState, send, messages: messagesWS } = useWebSocket<ChatMessage>(import.meta.env.VITE_WS_URL);
    const messages = messagesWS.map((msg) => msg.data)

    return {
        connectionState,
        send,
        messages,
    }
}