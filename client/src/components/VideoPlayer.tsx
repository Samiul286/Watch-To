'use client';

import React, { useEffect, useRef, useState } from 'react';
import ReactPlayer from 'react-player';
import { Socket } from 'socket.io-client';
import { Play, Pause, Volume2, VolumeX, Maximize } from 'lucide-react';

interface VideoPlayerProps {
    socket: Socket | null;
    roomId: string;
    isHost: boolean;
    initialVideoState?: {
        url: string;
        isPlaying: boolean;
        timestamp: number;
        lastUpdated: number;
    };
}

export default function VideoPlayer({ socket, roomId, isHost, initialVideoState }: VideoPlayerProps) {
    const playerRef = useRef<ReactPlayer>(null);
    const [url, setUrl] = useState(initialVideoState?.url || 'https://www.youtube.com/watch?v=lx617M79gJs'); // Default video
    const [playing, setPlaying] = useState(false);
    const [volume, setVolume] = useState(0.8);
    const [muted, setMuted] = useState(false);
    const [played, setPlayed] = useState(0); // 0 to 1
    const [duration, setDuration] = useState(0);
    const [seeking, setSeeking] = useState(false);
    const [isReady, setIsReady] = useState(false);

    // Sync logic helper to prevent loops
    const ignoreNextUpdate = useRef(false);

    useEffect(() => {
        if (!socket) return;

        socket.on('video-update', (data: any) => {
            // If we are dragging the slider, don't update from server to avoid jitter
            if (seeking) return;

            if (data.url && data.url !== url) {
                setUrl(data.url);
            }

            setPlaying(data.isPlaying);

            // Smart sync: only seek if drift is significant (> 1s)
            const currentTime = playerRef.current?.getCurrentTime() || 0;
            const drift = Math.abs(currentTime - data.timestamp);

            if (drift > 1.5) {
                playerRef.current?.seekTo(data.timestamp, 'seconds');
            }
        });

        socket.on('sync-state', (data: any) => {
            if (data.url) setUrl(data.url);
            setPlaying(data.isPlaying);
            playerRef.current?.seekTo(data.timestamp, 'seconds');
        });

        return () => {
            socket.off('video-update');
            socket.off('sync-state');
        };
    }, [socket, url, seeking]);

    const handlePlayPause = () => {
        const newPlaying = !playing;
        setPlaying(newPlaying);
        emitUpdate({ isPlaying: newPlaying });
    };

    const handleProgress = (state: { played: number; playedSeconds: number; loaded: number; loadedSeconds: number }) => {
        if (!seeking) {
            setPlayed(state.played);
        }
    };

    const handleSeekChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setPlayed(parseFloat(e.target.value));
    };

    const handleSeekMouseDown = () => {
        setSeeking(true);
    };

    const handleSeekMouseUp = (e: React.MouseEvent<HTMLInputElement>) => {
        setSeeking(false);
        const time = parseFloat((e.target as HTMLInputElement).value) * duration;
        playerRef.current?.seekTo(time);
        emitUpdate({ timestamp: time, isPlaying: true }); // auto-play on seek often nice
        setPlaying(true);
    };

    const emitUpdate = (update: any) => {
        if (!socket) return;
        const currentState = {
            url,
            isPlaying: playing,
            timestamp: playerRef.current?.getCurrentTime() || 0,
            ...update
        };
        socket.emit('update-video', { roomId, videoState: currentState });
    };

    const handleUrlSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        emitUpdate({ url: url, timestamp: 0 }); // reset to start
    };

    // Prevent hydration issues with ReactPlayer (client-only)
    const [hasMounted, setHasMounted] = useState(false);
    useEffect(() => { setHasMounted(true); }, []);

    if (!hasMounted) return <div className="aspect-video bg-black rounded-xl animate-pulse" />;

    return (
        <div className="flex flex-col gap-4 w-full max-w-5xl mx-auto">
            {/* Video Container */}
            <div className="relative aspect-video bg-black rounded-xl overflow-hidden shadow-2xl group">
                <ReactPlayer
                    ref={playerRef}
                    url={url}
                    width="100%"
                    height="100%"
                    playing={playing}
                    volume={volume}
                    muted={muted}
                    onProgress={handleProgress}
                    onDuration={setDuration}
                    onReady={() => setIsReady(true)}
                    controls={false} // Custom controls
                    style={{ position: 'absolute', top: 0, left: 0 }}
                />

                {/* Custom Overlay Controls */}
                <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-4 opacity-0 group-hover:opacity-100 transition-opacity duration-300">

                    {/* Progress Bar */}
                    <input
                        type="range"
                        min={0}
                        max={0.999999}
                        step="any"
                        value={played}
                        onMouseDown={handleSeekMouseDown}
                        onChange={handleSeekChange}
                        onMouseUp={handleSeekMouseUp}
                        className="w-full h-1 bg-gray-600 rounded-full appearance-none cursor-pointer accent-purple-500 hover:h-2 transition-all mb-4"
                    />

                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                            <button onClick={handlePlayPause} className="text-white hover:text-purple-400 transition">
                                {playing ? <Pause size={24} /> : <Play size={24} />}
                            </button>

                            <div className="flex items-center gap-2 group/vol">
                                <button onClick={() => setMuted(!muted)} className="text-white hover:text-purple-400">
                                    {muted ? <VolumeX size={20} /> : <Volume2 size={20} />}
                                </button>
                                <input
                                    type="range"
                                    min={0}
                                    max={1}
                                    step={0.1}
                                    value={volume}
                                    onChange={(e) => setVolume(parseFloat(e.target.value))}
                                    className="w-0 overflow-hidden group-hover/vol:w-24 transition-all h-1 bg-gray-500 accent-white"
                                />
                            </div>

                            <span className="text-sm text-gray-300 font-mono">
                                {new Date(played * duration * 1000).toISOString().substr(14, 5)} /
                                {new Date(duration * 1000).toISOString().substr(14, 5)}
                            </span>
                        </div>

                        <div className="flex items-center gap-2">
                            {/* Fullscreen button placeholder */}
                            <Maximize size={20} className="text-white cursor-pointer hover:text-purple-400" />
                        </div>
                    </div>
                </div>
            </div>

            {/* URL Input (Host only or shared) */}
            <form onSubmit={handleUrlSubmit} className="flex gap-2">
                <input
                    type="text"
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    placeholder="Paste YouTube or MP4 link here"
                    className="flex-1 bg-gray-800 border border-gray-700 text-white px-4 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
                <button type="submit" className="bg-purple-600 px-6 py-2 rounded-lg font-medium text-white hover:bg-purple-700 transition">
                    Load
                </button>
            </form>
        </div>
    );
}
