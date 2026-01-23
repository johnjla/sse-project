import { Observable, Subject, BehaviorSubject, retry, timer } from 'rxjs';
import type { SSEClientOptions, SSEConnectionState, SSEMessage } from './types';
import { defaultOptions, CONNECTING, DISCONNECTED, CONNECTED, ERROR } from './constants';

export function createSSEClient<T = unknown>(
	url: string,
	options: SSEClientOptions = {}
) {
	const config = { ...defaultOptions, ...options };
	const connectionState$ = new BehaviorSubject<SSEConnectionState>({
		status: DISCONNECTED,
	});

	const messages$ = new Observable<SSEMessage<T>>((subscriber) => {
		connectionState$.next({ status: CONNECTING });

		const eventSource = new EventSource(url, {
			withCredentials: config.withCredentials,
		});

		eventSource.onopen = () => {
			connectionState$.next({ status: CONNECTED });
		};

		eventSource.onmessage = (event) => {
			try {
				const data = JSON.parse(event.data) as T;
				subscriber.next({
					id: event.lastEventId,
					data,
				});
			} catch {
				subscriber.next({
					id: event.lastEventId,
					data: event.data as T,
				});
			}
		};

		eventSource.onerror = (error) => {
			connectionState$.next({
				status: ERROR,
				error: new Error('SSE connection error'),
			});
			subscriber.error(error);
		};

		return () => {
			eventSource.close();
			connectionState$.next({ status: 'disconnected' });
		};
	}).pipe(
		retry({
			count: config.retryAttempts,
			delay: (_, retryCount) => timer(config.retryDelay! * retryCount),
		})
	);

	return {
		messages$,
		connectionState$: connectionState$.asObservable(),
	};
}

export class SSEClient<T = unknown> {
	private eventSource: EventSource | null = null;
	private messagesSubject = new Subject<SSEMessage<T>>();
	private connectionStateSubject = new BehaviorSubject<SSEConnectionState>({
		status: DISCONNECTED,
	});
	private url: string;
	private options: SSEClientOptions;

	public messages$ = this.messagesSubject.asObservable();
	public connectionState$ = this.connectionStateSubject.asObservable();

	constructor(url: string, options: SSEClientOptions = {}) {
		this.url = url;
		this.options = { ...defaultOptions, ...options };
	}

	connect(): void {
		if (this.eventSource) {
			return;
		}

		this.connectionStateSubject.next({ status: CONNECTING });

		this.eventSource = new EventSource(this.url, {
			withCredentials: this.options.withCredentials,
		});

		this.eventSource.onopen = () => {
			this.connectionStateSubject.next({ status: CONNECTED });
		};

		this.eventSource.onmessage = (event) => {
			try {
				const data = JSON.parse(event.data) as T;

				this.messagesSubject.next({
					id: event.lastEventId,
					data,
				});
			} catch {
				this.messagesSubject.next({
					id: event.lastEventId,
					data: event.data as T,
				});
			}
		};

		this.eventSource.onerror = () => {
			this.connectionStateSubject.next({
				status: 'error',
				error: new Error('SSE connection error'),
			});
		};
	}

	disconnect(): void {
		if (this.eventSource) {
			this.eventSource.close();
			this.eventSource = null;
			this.connectionStateSubject.next({ status: DISCONNECTED });
		}
	}

	dispose(): void {
		this.disconnect();
		this.messagesSubject.complete();
		this.connectionStateSubject.complete();
	}
}
