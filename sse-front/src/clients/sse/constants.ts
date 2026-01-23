import type { SSEClientOptions, ConnectionStatus } from './types';

export const CONNECTING: ConnectionStatus = 'connecting';
export const CONNECTED: ConnectionStatus = 'connected';
export const DISCONNECTED: ConnectionStatus = 'disconnected';
export const ERROR: ConnectionStatus = 'error';

export const defaultOptions: SSEClientOptions = {
  retryAttempts: 3,
  retryDelay: 1000,
  withCredentials: false,
};
