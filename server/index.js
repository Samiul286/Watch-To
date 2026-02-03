import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import { RoomManager } from './roomManager.js';

const app = express();
app.use(cors());

const httpServer = createServer(app);
const io = new Server(httpServer, {
    cors: {
        origin: "*", // Allow all origins for now
        methods: ["GET", "POST"]
    }
});

const roomManager = new RoomManager();

io.on('connection', (socket) => {
    console.log('User connected:', socket.id);

    socket.on('create-room', ({ username }, callback) => {
        const roomId = roomManager.createRoom(socket.id);
        const user = { id: socket.id, username, isHost: true };
        roomManager.joinRoom(roomId, user);
        socket.join(roomId);
        callback({ roomId, user });
    });

    socket.on('join-room', ({ roomId, username }, callback) => {
        const room = roomManager.getRoom(roomId);
        if (room) {
            const user = { id: socket.id, username, isHost: false };
            roomManager.joinRoom(roomId, user);
            socket.join(roomId);
            // Notify others
            socket.to(roomId).emit('user-joined', user);
            // Return room state to joiner
            callback({ success: true, room });
        } else {
            callback({ success: false, error: 'Room not found' });
        }
    });

    socket.on('update-video', ({ roomId, videoState }) => {
        const room = roomManager.getRoom(roomId);
        if (room) {
            // Here we could validate if sender is host, but for now we trust the client or allow open control
            roomManager.updateVideoState(roomId, videoState);
            socket.to(roomId).emit('video-update', videoState);
        }
    });

    socket.on('request-sync', ({ roomId }) => {
        const room = roomManager.getRoom(roomId);
        if (room) {
            socket.emit('sync-state', room.video);
        }
    });

    socket.on('send-message', ({ roomId, message, username }) => {
        io.to(roomId).emit('new-message', {
            id: Date.now(),
            text: message,
            sender: username,
            timestamp: new Date().toISOString()
        });
    });

    // WebRTC Signaling
    socket.on('signal', ({ peerId, signal, roomId }) => {
        // Direct routing to the specific peer
        io.to(peerId).emit('signal', {
            senderId: socket.id,
            signal
        });
    });

    socket.on('disconnect', () => {
        console.log('User disconnected:', socket.id);
        // Naive room cleanup for now - iterating all rooms (ok for small scale)
        for (const [roomId, room] of roomManager.rooms) {
            if (room.users.find(u => u.id === socket.id)) {
                const { isEmpty, newHostId } = roomManager.leaveRoom(roomId, socket.id);
                if (isEmpty) {
                    // Room already deleted by manager
                } else {
                    io.to(roomId).emit('user-left', { userId: socket.id, newHostId });
                }
            }
        }
    });
});

const PORT = process.env.PORT || 3001;
httpServer.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
