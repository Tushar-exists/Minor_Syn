import { io, Socket } from 'socket.io-client';

let socket: Socket | null = null;

export function getSocket(): Socket | null {
  if (typeof window === 'undefined') return null;
  
  if (!socket) {
    const token = localStorage.getItem('token');
    if (!token) return null;
    
    const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';
    socket = io(API_URL, {
      transports: ['websocket', 'polling'],
    });
    
    socket.on('connect', () => {
      socket?.emit('authenticate', token);
    });
  }
  
  return socket;
}

export function disconnectSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}

