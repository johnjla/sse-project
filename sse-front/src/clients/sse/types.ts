export interface SSEMessage<T = unknown> {
  id?: string;
  event?: string;
  data: T;
}

export type ConnectionStatus = 'connecting' | 'connected' | 'disconnected' | 'error';

export interface SSEConnectionState {
  status: ConnectionStatus;
  error?: Error;
}

export interface SSEClientOptions {
  retryAttempts?: number;
  retryDelay?: number;
  withCredentials?: boolean;
}
