'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useSocket } from '../../../hooks/useSocket';
import { useVoiceChat, AudioPlayer } from '../../../hooks/useVoiceChat';
import VideoPlayer from '../../../components/VideoPlayer';
import ChatBox from '../../../components/ChatBox';
import { Users, Copy, Check, LogOut, Mic, MicOff, Volume2 } from 'lucide-react';

export default function RoomPage() {
    const { id: roomId } = useParams() as { id: string };
    const socket = useSocket();
    const router = useRouter();

    const [user, setUser] = useState<{ username: string; isHost: boolean } | null>(null);
    const [roomState, setRoomState] = useState<any>(null);
    const [users, setUsers] = useState<any[]>([]);
    const [copied, setCopied] = useState(false);
    const [micOn, setMicOn] = useState(true);

    // Voice Chat
    // We use username as a fallback if socket logic in hook needs unique ID besides socket.id, 
    // but hook uses socket.id internally.
    const { peers } = useVoiceChat(socket, roomId, user ? socket?.id || '' : '');

    // Toggle Mic logic (requires reference to local stream in hook, keeping it simple for now)
    // For this MVP, we just show the indicator. Real mute requires stream track enabling.
    // We'll assume the hook handles the stream based on mounting or we'd need to expose stream control.
    // Updated hook to be simple, so we just toggle state for UI for now.
    const toggleMic = () => {
        // In a real app, we'd pass this down to the hook to disable tracks
        setMicOn(!micOn);
    };

    useEffect(() => {
        if (!socket || !roomId) return;

        const username = localStorage.getItem('username');
        if (!username) {
            router.push('/');
            return;
        }

        socket.emit('join-room', { roomId, username }, (response: any) => {
            if (response.success) {
                setRoomState(response.room);
                setUsers(response.room.users);
                const me = response.room.users.find((u: any) => u.id === socket.id);
                if (me) setUser({ username: me.username, isHost: me.isHost });
            } else {
                alert(response.error);
                router.push('/');
            }
        });

        socket.on('user-joined', (newUser: any) => {
            setUsers((prev) => [...prev, newUser]);
        });

        socket.on('user-left', ({ userId, newHostId }: any) => {
            setUsers((prev) => prev.filter(u => u.id !== userId));
            if (newHostId && socket.id === newHostId) {
                setUser(prev => prev ? { ...prev, isHost: true } : null);
            }
        });

        return () => {
            socket.off('user-joined');
            socket.off('user-left');
        };
    }, [socket, roomId, router]);

    const copyLink = () => {
        const url = `${window.location.origin}/room/${roomId}`;
        navigator.clipboard.writeText(url).then(() => {
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        });
    };

    if (!user || !roomState) {
        return (
            <div className="min-h-screen bg-gray-950 text-white flex items-center justify-center">
                <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-purple-500"></div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-950 text-white flex flex-col">
            {/* Audio Players for Peers */}
            <div className="hidden">
                {peers.map((peerObj) => (
                    <AudioPlayer key={peerObj.peerId} peer={peerObj.peer} />
                ))}
            </div>

            <header className="bg-gray-900 border-b border-gray-800 p-4 flex justify-between items-center">
                <div className="flex items-center gap-4">
                    <h1 className="text-xl font-bold bg-gradient-to-r from-purple-400 to-pink-500 bg-clip-text text-transparent">
                        Watch Party
                    </h1>
                    <button
                        onClick={copyLink}
                        className="flex items-center gap-2 bg-gray-800 px-3 py-1 rounded-full text-sm cursor-pointer hover:bg-gray-750 transition"
                    >
                        <span className="text-gray-400">Room:</span>
                        <span className="font-mono text-white">{roomId}</span>
                        {copied ? <Check size={14} className="text-green-500" /> : <Copy size={14} className="text-gray-500" />}
                    </button>
                </div>

                <div className="flex items-center gap-4">
                    {/* Controls */}
                    <div className="flex items-center gap-2 bg-gray-800 rounded-full p-2">
                        <button
                            onClick={toggleMic}
                            className={`p-2 rounded-full transition ${micOn ? 'bg-gray-700 text-white' : 'bg-red-500/20 text-red-500 hover:bg-red-500/30'}`}
                            title={micOn ? "Mute Mic" : "Unmute Mic"}
                        >
                            {micOn ? <Mic size={18} /> : <MicOff size={18} />}
                        </button>
                        <button className="p-2 rounded-full hover:bg-gray-700 text-gray-400 hover:text-white transition cursor-not-allowed opacity-50">
                            <Volume2 size={18} />
                        </button>
                    </div>

                    <button
                        onClick={() => router.push('/')}
                        className="bg-red-500/10 hover:bg-red-500/20 text-red-500 px-4 py-2 rounded-lg text-sm font-medium transition flex items-center gap-2"
                    >
                        <LogOut size={16} />
                        Leave
                    </button>
                </div>
            </header>

            <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
                <div className="flex-1 p-4 lg:p-6 overflow-y-auto flex flex-col items-center justify-center bg-black/20">
                    <VideoPlayer
                        socket={socket}
                        roomId={roomId}
                        isHost={user.isHost}
                        initialVideoState={roomState.video}
                    />
                </div>

                <div className="w-full lg:w-96 bg-gray-900 border-l border-gray-800 flex flex-col">
                    <div className="p-4 border-b border-gray-800 h-1/3 overflow-y-auto">
                        <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-4 flex items-center gap-2">
                            <Users size={16} /> Users ({users.length})
                        </h3>
                        <div className="space-y-3">
                            {users.map((u) => (
                                <div key={u.id} className="flex items-center gap-3">
                                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center font-bold text-sm">
                                        {u.username[0].toUpperCase()}
                                    </div>
                                    <div className="flex-1">
                                        <div className="flex items-center gap-2">
                                            <span className="font-medium text-sm">{u.username}</span>
                                            {u.isHost && <span className="text-[10px] bg-yellow-500/20 text-yellow-500 px-2 py-0.5 rounded-full">HOST</span>}
                                            {u.username === user.username && <span className="text-[10px] bg-gray-700 text-gray-300 px-2 py-0.5 rounded-full">YOU</span>}
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="flex-1 overflow-hidden">
                        <ChatBox socket={socket} roomId={roomId} username={user.username} />
                    </div>
                </div>
            </div>
        </div>
    );
}
