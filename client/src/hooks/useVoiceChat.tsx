import { useEffect, useRef, useState } from 'react';
import { Socket } from 'socket.io-client';

// SSR Safe import
let SimplePeer: any;
if (typeof window !== 'undefined') {
    SimplePeer = require('simple-peer');
}

interface Peer {
    peerId: string;
    peer: any;
}

export const useVoiceChat = (socket: Socket | null, roomId: string, userId: string) => {
    const [peers, setPeers] = useState<Peer[]>([]);
    const peersRef = useRef<Peer[]>([]);
    const userStream = useRef<MediaStream | null>(null);

    useEffect(() => {
        if (!socket || !roomId || !userId || !SimplePeer) return; // Wait for Socket & SimplePeer

        // Get microphone
        navigator.mediaDevices.getUserMedia({ video: false, audio: true })
            .then(stream => {
                userStream.current = stream;

                socket.on('user-joined', (payload: any) => {
                    const peer = createPeer(payload.id, socket.id, stream);
                    peersRef.current.push({ peerId: payload.id, peer });
                    setPeers(prev => [...prev, { peerId: payload.id, peer }]);
                });

                socket.on('signal', (payload: any) => {
                    const item = peersRef.current.find(p => p.peerId === payload.senderId);
                    if (item) {
                        item.peer.signal(payload.signal);
                    } else {
                        const peer = addPeer(payload.signal, payload.senderId, stream);
                        peersRef.current.push({ peerId: payload.senderId, peer });
                        setPeers(prev => [...prev, { peerId: payload.senderId, peer }]);
                    }
                });

                socket.on('user-left', (payload: any) => {
                    const peerObj = peersRef.current.find(p => p.peerId === payload.userId);
                    if (peerObj) {
                        peerObj.peer.destroy();
                    }
                    const newPeers = peersRef.current.filter(p => p.peerId !== payload.userId);
                    peersRef.current = newPeers;
                    setPeers(newPeers);
                });

            })
            .catch(err => console.error("Failed to get local stream", err));

        return () => {
            socket.off('user-joined');
            socket.off('signal');
            socket.off('user-left');
            userStream.current?.getTracks().forEach(track => track.stop());
            peersRef.current.forEach(p => p.peer.destroy());
        };

    }, [socket, roomId, userId]);

    function createPeer(userToSignal: string, callerID: string, stream: MediaStream) {
        const peer = new SimplePeer({
            initiator: true,
            trickle: false,
            stream,
        });

        peer.on('signal', (signal: any) => {
            socket?.emit('signal', { peerId: userToSignal, signal, roomId });
        });

        return peer;
    }

    function addPeer(incomingSignal: any, callerID: string, stream: MediaStream) {
        const peer = new SimplePeer({
            initiator: false,
            trickle: false,
            stream,
        });

        peer.on('signal', (signal: any) => {
            socket?.emit('signal', { peerId: callerID, signal, roomId });
        });

        peer.signal(incomingSignal);

        return peer;
    }

    return { peers };
};

export const AudioPlayer = ({ peer }: { peer: any }) => {
    const ref = useRef<HTMLAudioElement>(null);

    useEffect(() => {
        peer.on('stream', (stream: MediaStream) => {
            if (ref.current) ref.current.srcObject = stream;
        });
    }, [peer]);

    return <audio playsInline autoPlay ref={ref} />;
};
