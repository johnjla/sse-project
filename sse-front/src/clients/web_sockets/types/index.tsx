export interface WSMessage<T = unknown> {
    type?: string;
    data: T;
    timestamp?: Date;
}

export type ConnectionStatus = 'connecting' | 'connected' | 'disconnected' | 'error' | 'reconnecting';

export interface WSConnectionState {
    status: ConnectionStatus;
    error?: Error;
}

export interface WSClientOptions {
    retryAttempts?: number;
    retryDelay?: number;
    protocols?: string | string[];
}
