import {
	Observable,
	Subject,
	BehaviorSubject,
	timer,
	fromEvent,
	merge,
} from 'rxjs';
import {
	map,
	tap,
	filter,
	takeUntil,
	switchMap,
	retry,
	share,
	distinctUntilChanged,
	finalize,
} from 'rxjs/operators';
import type { WSClientOptions, WSConnectionState, WSMessage } from './types';
import { defaultOptions, CONNECTING, DISCONNECTED, CONNECTED, ERROR, RECONNECTING } from './constants';

/**
 * Class-based wrapper for the reactive WebSocket client.
 * Provides the same API as before but delegates to the functional implementation.
 */
export class WSClient<T = unknown> {
	private client: ReturnType<typeof createWSClient<T>>;
	private destroy$ = new Subject<void>();

	public messages$: Observable<WSMessage<T>>;
	public connectionState$: Observable<WSConnectionState>;

	constructor(url: string, options: WSClientOptions = {}) {
		this.client = createWSClient<T>(url, options);
		this.messages$ = this.client.messages$.pipe(takeUntil(this.destroy$));
		this.connectionState$ = this.client.connectionState$.pipe(takeUntil(this.destroy$));
	}

	connect(): void {
		this.client.connect();
	}

	send(data: unknown): void {
		this.client.send(data);
	}

	disconnect(): void {
		this.client.disconnect();
	}

	dispose(): void {
		this.disconnect();
		this.destroy$.next();
		this.destroy$.complete();
	}
}

/**
 * Creates a reactive WebSocket client using RxJS.
 *
 * Design decisions:
 * - Uses switchMap for connection management to ensure only one active connection
 * - Uses share() to multicast the WebSocket messages to multiple subscribers
 * - Connection state is derived from WebSocket events, not manually tracked
 * - Retry logic uses exponential backoff via the retry operator
 */
export function createWSClient<T = unknown>(
	url: string,
	options: WSClientOptions = {}
) {
	const config = { ...defaultOptions, ...options };

	// Control subjects for imperative actions
	const connect$ = new Subject<void>();
	const disconnect$ = new Subject<void>();
	const send$ = new Subject<unknown>();

	// Connection state stream - BehaviorSubject to always have current state
	const connectionState$ = new BehaviorSubject<WSConnectionState>({
		status: DISCONNECTED,
	});

	/**
	 * Creates a WebSocket connection and returns an observable of messages.
	 * The observable completes when the socket closes and errors on socket error.
	 */
	const createSocket$ = (): Observable<WSMessage<T>> => {
		return new Observable<WSMessage<T>>((subscriber) => {
			connectionState$.next({ status: CONNECTING });

			const socket = new WebSocket(url, config.protocols);

			// Handle successful connection
			const open$ = fromEvent(socket, 'open').pipe(
				tap(() => {
					connectionState$.next({ status: CONNECTED });
				})
			);

			// Handle incoming messages - parse JSON or pass raw data
			const message$ = fromEvent<MessageEvent>(socket, 'message').pipe(
				map((event): WSMessage<T> => {
					try {
						return {
							data: JSON.parse(event.data) as T,
							timestamp: new Date(),
						};
					} catch {
						return {
							data: event.data as T,
							timestamp: new Date(),
						};
					}
				})
			);

			// Handle errors
			const error$ = fromEvent(socket, 'error').pipe(
				tap(() => {
					connectionState$.next({
						status: ERROR,
						error: new Error('WebSocket connection error'),
					});
				})
			);

			// Handle close
			const close$ = fromEvent<CloseEvent>(socket, 'close');

			// Subscribe to send requests - only when socket is open
			const sendSubscription = send$
				.pipe(
					filter(() => socket.readyState === WebSocket.OPEN),
					map((data) => (typeof data === 'string' ? data : JSON.stringify(data)))
				)
				.subscribe((message) => socket.send(message));

			// Wait for open, then emit messages until close/error
			const socketSubscription = open$
				.pipe(
					switchMap(() => message$),
					takeUntil(merge(error$, close$))
				)
				.subscribe({
					next: (msg) => subscriber.next(msg),
					error: (err) => subscriber.error(err),
				});

			// Handle close event to complete or error the observable
			const closeSubscription = close$.subscribe((event) => {
				// Normal closure (code 1000) completes, abnormal closure errors for retry
				if (event.wasClean) {
					subscriber.complete();
				} else {
					subscriber.error(new Error(`WebSocket closed: ${event.code}`));
				}
			});

			// Cleanup function
			return () => {
				sendSubscription.unsubscribe();
				socketSubscription.unsubscribe();
				closeSubscription.unsubscribe();

				if (socket.readyState === WebSocket.OPEN || socket.readyState === WebSocket.CONNECTING) {
					socket.close();
				}
			};
		});
	};

	/**
	 * Main message stream with automatic reconnection.
	 *
	 * Uses switchMap because we only want one active connection at a time.
	 * When a new connect$ emission occurs, the previous connection is torn down.
	 */
	const messages$: Observable<WSMessage<T>> = connect$.pipe(
		// switchMap ensures only one connection is active
		// New connect$ emissions cancel previous connection attempts
		switchMap(() =>
			createSocket$().pipe(
				retry({
					count: config.retryAttempts,
					delay: (_error, attempt) => {
						const backoffDelay = (config.retryDelay ?? 1000) * attempt;
						connectionState$.next({ status: RECONNECTING });
						return timer(backoffDelay);
					},
					resetOnSuccess: true,
				}),
				finalize(() => {
					// Only set disconnected if we're not retrying
					if (connectionState$.value.status !== RECONNECTING) {
						connectionState$.next({ status: DISCONNECTED });
					}
				})
			)
		),
		// Handle final error after all retries exhausted
		tap({
			error: () => {
				connectionState$.next({
					status: ERROR,
					error: new Error(`Failed to connect after ${config.retryAttempts} attempts`),
				});
			},
		}),
		// Disconnect signal tears down the connection
		takeUntil(disconnect$.pipe(tap(() => connectionState$.next({ status: DISCONNECTED })))),
		// Share the stream so multiple subscribers don't create multiple connections
		share()
	);

	// Public API
	const connect = () => connect$.next();
	const disconnect = () => disconnect$.next();
	const send = (data: unknown) => send$.next(data);

	return {
		messages$,
		connectionState$: connectionState$.asObservable().pipe(distinctUntilChanged((a, b) => a.status === b.status)),
		connect,
		disconnect,
		send,
	};
}


export * from './types';
export * from './constants';

