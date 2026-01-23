import { useEffect, useState } from "react";
import { DISCONNECTED } from "../../clients/sse/constants";
import type { Message } from "../../services/notifications";
import type { SSEConnectionState } from "../../clients/sse/types";
import { addMessage, getNotificationsService } from "../../services/notifications";


export function useNotifications() {
    const [messages, setMessages] = useState<Message[]>([]);
    const [connectionState, setConnectionState] = useState<SSEConnectionState>({
        status: DISCONNECTED,
    });

    useEffect(() => {
        const service = getNotificationsService();

        const messagesSub = service.messages$.subscribe({
            next: setMessages,
            error: (err) => console.error('Messages error:', err),
        });

        const connectionSub = service.connectionState$.subscribe({
            next: setConnectionState,
            error: (err) => console.error('Connection error:', err),
        });

        return () => {
            messagesSub.unsubscribe();
            connectionSub.unsubscribe();
        };
    }, []);

    return {
        messages,
        connectionState,
        addMessage,
    };
}
