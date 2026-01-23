import type { DISCONNECTED, CONNECTED, CONNECTING, ERROR } from "../constants";

export interface SSEMessage<T = unknown> {
  id?: string;
  event?: string;
  data: T;
}

export interface SSEConnectionState {
  status: typeof DISCONNECTED | typeof CONNECTED | typeof CONNECTING | typeof ERROR;
  error?: Error;
}

export interface SSEClientOptions {
  retryAttempts?: number;
  retryDelay?: number;
  withCredentials?: boolean;
}