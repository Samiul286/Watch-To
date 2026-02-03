'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useSocket } from '../hooks/useSocket';
import { motion } from 'framer-motion';

export default function Home() {
    const [username, setUsername] = useState('');
    const [roomId, setRoomId] = useState('');
    const router = useRouter();
    const socket = useSocket();

    const handleCreateRoom = () => {
        if (!username || !socket) return;
        socket.emit('create-room', { username }, ({ roomId, user }: any) => {
            // Store user info safely? For now just route
            localStorage.setItem('username', username); // Simple persistence
            router.push(`/room/${roomId}`);
        });
    };

    const handleJoinRoom = () => {
        if (!username || !roomId || !socket) return;
        localStorage.setItem('username', username);
        router.push(`/room/${roomId}`);
    };

    return (
        <main className="min-h-screen bg-gray-950 text-white flex flex-col items-center justify-center p-4">
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="max-w-md w-full space-y-8 text-center"
            >
                <h1 className="text-5xl font-bold tracking-tight bg-gradient-to-r from-purple-400 to-pink-600 bg-clip-text text-transparent">
                    Watch Party
                </h1>
                <p className="text-gray-400">Watch videos together in real-time.</p>

                <div className="space-y-4 bg-gray-900 p-8 rounded-2xl border border-gray-800 shadow-xl">
                    <input
                        type="text"
                        placeholder="Enter your name"
                        className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-purple-500 transition-all"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                    />

                    <div className="h-px bg-gray-800 my-6" />

                    <button
                        onClick={handleCreateRoom}
                        disabled={!username}
                        className="w-full bg-purple-600 hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-medium py-3 rounded-lg transition-colors"
                    >
                        Create New Room
                    </button>

                    <div className="flex items-center gap-4">
                        <div className="h-px bg-gray-800 flex-1" />
                        <span className="text-gray-500 text-sm">OR</span>
                        <div className="h-px bg-gray-800 flex-1" />
                    </div>

                    <div className="flex gap-2">
                        <input
                            type="text"
                            placeholder="Room ID"
                            className="flex-1 bg-gray-800 border border-gray-700 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-purple-500 transition-all"
                            value={roomId}
                            onChange={(e) => setRoomId(e.target.value)}
                        />
                        <button
                            onClick={handleJoinRoom}
                            disabled={!username || !roomId}
                            className="bg-gray-700 hover:bg-gray-600 disabled:opacity-50 text-white px-6 rounded-lg transition-colors"
                        >
                            Join
                        </button>
                    </div>
                </div>
            </motion.div>
        </main>
    );
}
