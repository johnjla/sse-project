import type { SSEClientOptions } from "../types";

export const defaultOptions: SSEClientOptions = {
    retryAttempts: 3,
    retryDelay: 1000,
    withCredentials: false,
};

export const DISCONNECTED = 'disconnected';
export const CONNECTED = 'connected';
export const CONNECTING = 'connecting';
export const ERROR = 'error';