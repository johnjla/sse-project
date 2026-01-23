import type { WSConnectionState } from '@/clients/web_sockets';
import { useState, useRef, useEffect } from 'react';
import { Button } from '../Button';

interface ChatMessage {
    type: string;
    content: string;
    timestamp: string;
    sender?: string;
}

interface ChatProps {
    connectionState: WSConnectionState;
    send: (data: unknown) => void;
    username: string;
    messages: ChatMessage[];
}

export function Chat({ connectionState, send, username = 'User', messages = [] }: ChatProps) {
    const [inputValue, setInputValue] = useState('');
    const messagesEndRef = useRef<HTMLDivElement>(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!inputValue.trim()) return;

        send({
            type: 'message',
            content: inputValue,
            sender: username,
            timestamp: new Date().toISOString(),
        });

        setInputValue('');
    };

    const getStatusColor = () => {
        switch (connectionState.status) {
            case 'connected':
                return 'bg-green-500';
            case 'connecting':
                return 'bg-yellow-500';
            case 'error':
                return 'bg-red-500';
            default:
                return 'bg-gray-500';
        }
    };

    return (
        <div className="flex flex-col h-[500px] w-full max-w-md border border-gray-300 rounded-lg overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3 bg-gray-100 border-b border-gray-300">
                <h2 className="font-semibold text-gray-800">Chat</h2>
                <div className="flex items-center gap-2">
                    <span className={`w-2 h-2 rounded-full ${getStatusColor()}`} />
                    <span className="text-sm text-gray-600 capitalize">
                        {connectionState.status}
                    </span>
                </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-white">
                {messages.length === 0 ? (
                    <p className="text-center text-gray-500 text-sm">No messages yet</p>
                ) : (
                    messages.map((message, index) => (
                        <div
                            key={index}
                            className={`flex flex-col ${message.sender === username ? 'items-end' : 'items-start'
                                }`}
                        >
                            <div
                                className={`max-w-[80%] px-3 py-2 rounded-lg ${message.sender === username
                                    ? 'bg-blue-500 text-white'
                                    : 'bg-gray-200 text-gray-800'
                                    }`}
                            >
                                {message.sender && message.sender !== username && (
                                    <p className="text-xs font-semibold mb-1">{message.sender}</p>
                                )}
                                <p className="text-sm">{message.content}</p>
                            </div>
                            <span className="text-xs text-gray-400 mt-1">
                                {message.timestamp
                                    ? new Date(message.timestamp).toLocaleTimeString()
                                    : ''}
                            </span>
                        </div>
                    ))
                )}
                <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            <form
                onSubmit={handleSubmit}
                className="flex gap-2 p-3 bg-gray-100 border-t border-gray-300"
            >
                <input
                    type="text"
                    value={inputValue}
                    onChange={(e) => setInputValue(e.target.value)}
                    placeholder="Type a message..."
                    disabled={connectionState.status !== 'connected'}
                    className="flex-1 px-3 py-2 rounded-lg border border-gray-300 focus:outline-none focus:border-blue-500 disabled:bg-gray-200 disabled:cursor-not-allowed"
                />
                <Button
                    type="submit"
                    disabled={connectionState.status !== 'connected' || !inputValue.trim()}
                >
                    Send
                </Button>
            </form>
        </div>
    );
}
