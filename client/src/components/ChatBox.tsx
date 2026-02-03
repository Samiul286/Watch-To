'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Socket } from 'socket.io-client';
import { Send, Smile } from 'lucide-react';

interface ChatBoxProps {
    socket: Socket | null;
    roomId: string;
    username: string;
}

interface Message {
    id: number;
    text: string;
    sender: string;
    timestamp: string;
    isSystem?: boolean;
}

export default function ChatBox({ socket, roomId, username }: ChatBoxProps) {
    const [messages, setMessages] = useState<Message[]>([]);
    const [input, setInput] = useState('');
    const messagesEndRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!socket) return;

        socket.on('new-message', (msg: Message) => {
            setMessages((prev) => [...prev, msg]);
        });

        socket.on('user-joined', (user: any) => {
            setMessages(prev => [...prev, { id: Date.now(), text: `${user.username} joined the party!`, sender: 'System', timestamp: new Date().toISOString(), isSystem: true }]);
        });

        socket.on('user-left', (data: any) => {
            // Ideally resolve username from ID or server sends it
            setMessages(prev => [...prev, { id: Date.now(), text: `A user left the party.`, sender: 'System', timestamp: new Date().toISOString(), isSystem: true }]);
        });

        return () => {
            socket.off('new-message');
            socket.off('user-joined');
            socket.off('user-left');
        };
    }, [socket]);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    const sendMessage = (e: React.FormEvent) => {
        e.preventDefault();
        if (!input.trim() || !socket) return;

        socket.emit('send-message', { roomId, message: input, username });
        setInput('');
    };

    return (
        <div className="flex flex-col h-full bg-gray-900 rounded-xl border border-gray-800 overflow-hidden">
            <div className="p-4 border-b border-gray-800 bg-gray-900/50 backdrop-blur">
                <h3 className="font-semibold text-white">Live Chat</h3>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {messages.map((msg) => (
                    <div key={msg.id} className={`flex flex-col ${msg.sender === username ? 'items-end' : 'items-start'}`}>
                        <div className={`flex items-baseline gap-2 mb-1`}>
                            <span className={`text-xs font-bold ${msg.isSystem ? 'text-purple-400' : 'text-gray-400'}`}>
                                {msg.sender === username ? 'You' : msg.sender}
                            </span>
                            <span className="text-[10px] text-gray-600">
                                {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                        </div>
                        <div
                            className={`px-4 py-2 rounded-2xl max-w-[85%] text-sm break-words
                ${msg.isSystem ? 'bg-gray-800 text-gray-400 italic text-center w-full' :
                                    msg.sender === username ? 'bg-purple-600 text-white rounded-tr-none' : 'bg-gray-800 text-gray-200 rounded-tl-none'}
                `}
                        >
                            {msg.text}
                        </div>
                    </div>
                ))}
                <div ref={messagesEndRef} />
            </div>

            <form onSubmit={sendMessage} className="p-4 bg-gray-900 border-t border-gray-800 flex gap-2">
                <input
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder="Type a message..."
                    className="flex-1 bg-gray-800 border border-gray-700 rounded-full px-4 py-2 focus:outline-none focus:ring-2 focus:ring-purple-500 text-sm text-white"
                />
                <button
                    type="submit"
                    disabled={!input.trim()}
                    className="p-2 bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white rounded-full transition"
                >
                    <Send size={18} />
                </button>
            </form>
        </div>
    );
}
