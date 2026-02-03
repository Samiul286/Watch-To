export class RoomManager {
    constructor() {
        this.rooms = new Map();
    }

    createRoom(hostId) {
        const roomId = Math.random().toString(36).substring(2, 8).toUpperCase();
        this.rooms.set(roomId, {
            id: roomId,
            hostId,
            users: [],
            video: {
                url: '',
                isPlaying: false,
                timestamp: 0,
                lastUpdated: Date.now()
            }
        });
        return roomId;
    }

    joinRoom(roomId, user) {
        const room = this.rooms.get(roomId);
        if (!room) return null;

        // Add user if not already in
        if (!room.users.find(u => u.id === user.id)) {
            room.users.push(user);
        }
        return room;
    }

    leaveRoom(roomId, userId) {
        const room = this.rooms.get(roomId);
        if (!room) return null;

        room.users = room.users.filter(u => u.id !== userId);

        // If empty, delete room
        if (room.users.length === 0) {
            this.rooms.delete(roomId);
            return { roomId, isEmpty: true };
        }

        // If host left, assign new host
        if (room.hostId === userId && room.users.length > 0) {
            room.hostId = room.users[0].id;
            return { roomId, isEmpty: false, newHostId: room.hostId };
        }

        return { roomId, isEmpty: false };
    }

    getRoom(roomId) {
        return this.rooms.get(roomId);
    }

    updateVideoState(roomId, videoState) {
        const room = this.rooms.get(roomId);
        if (!room) return false;
        room.video = { ...room.video, ...videoState, lastUpdated: Date.now() };
        return true;
    }
}
