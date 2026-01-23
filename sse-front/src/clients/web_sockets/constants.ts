import type { WSClientOptions, ConnectionStatus } from './types';

export const CONNECTING: ConnectionStatus = 'connecting';
export const CONNECTED: ConnectionStatus = 'connected';
export const DISCONNECTED: ConnectionStatus = 'disconnected';
export const ERROR: ConnectionStatus = 'error';
export const RECONNECTING: ConnectionStatus = 'reconnecting';

export const defaultOptions: WSClientOptions = {
  retryAttempts: 3,
  retryDelay: 1000,
};
