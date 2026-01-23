import { useEffect, useState, useCallback, useRef } from 'react';
import { WSClient, type WSMessage, type WSConnectionState, DISCONNECTED } from '@/clients/web_sockets';

export function useWebSocket<T = unknown>(url: string) {
	const [messages, setMessages] = useState<WSMessage<T>[]>([]);
	const [lastMessage, setLastMessage] = useState<WSMessage<T> | null>(null);
	const [connectionState, setConnectionState] = useState<WSConnectionState>({
		status: DISCONNECTED,
	});

	const clientRef = useRef<WSClient<T> | null>(null);

	useEffect(() => {
		const client = new WSClient<T>(url);
		clientRef.current = client;

		const messagesSub = client.messages$.subscribe({
			next: (msg) => {
				setLastMessage(msg);
				setMessages((prev) => [...prev, msg]);
			},
			error: (err) => console.error('WebSocket error:', err),
		});

		const connectionSub = client.connectionState$.subscribe({
			next: setConnectionState,
			error: (err) => console.error('Connection error:', err),
		});

		client.connect();

		return () => {
			messagesSub.unsubscribe();
			connectionSub.unsubscribe();
			client.dispose();
		};
	}, [url]);

	const send = useCallback((data: unknown) => {
		clientRef.current?.send(data);
	}, []);

	const clearMessages = useCallback(() => {
		setMessages([]);
		setLastMessage(null);
	}, []);

	return {
		messages,
		lastMessage,
		connectionState,
		send,
		clearMessages,
	};
}
