import { Observable, from, scan, shareReplay, startWith } from 'rxjs';
import { map, switchMap } from 'rxjs/operators';
import { createSSEClient } from '../../clients/sse';
import type { SSEConnectionState } from '../../clients/sse/types';

export interface Message {
    id: number;
    content: string;
    timestamp: string;
}

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

async function fetchMessages(): Promise<Message[]> {
    const response = await fetch(`${API_BASE_URL}/messages`);
    if (!response.ok) {
        throw new Error('Failed to fetch messages');
    }
    return response.json();
}

export async function addMessage(content: string): Promise<Message> {
    const formData = new FormData();
    formData.append('content', content);

    const response = await fetch(`${API_BASE_URL}/add`, {
        method: 'POST',
        body: formData,
    });

    if (!response.ok) {
        throw new Error('Failed to add message');
    }
    return response.json();
}

export function createNotificationsService() {
    const { messages$: sseMessages$, connectionState$ } = createSSEClient<Message>(
        `${API_BASE_URL}/stream`
    );

    const initialMessages$ = from(fetchMessages());

    const messages$: Observable<Message[]> = initialMessages$.pipe(
        switchMap((initial) =>
            sseMessages$.pipe(
                map((sse) => sse.data),
                scan((messages, newMessage) => [...messages, newMessage], initial),
                startWith(initial)
            )
        ),
        shareReplay(1)
    );

    return {
        messages$,
        connectionState$,
        addMessage,
    };
}

// Singleton instance
let serviceInstance: ReturnType<typeof createNotificationsService> | null = null;

export function getNotificationsService() {
    if (!serviceInstance) {
        serviceInstance = createNotificationsService();
    }
    return serviceInstance;
}
