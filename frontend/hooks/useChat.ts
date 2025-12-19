import { useState, useEffect, useRef } from 'react';
import { useSocket } from '@/contexts/SocketContext';
import { messagesApi } from '@/lib/api';
import { formatRelativeTime } from '@/lib/utils';

export interface Message {
  id: number;
  sender_id: number;
  receiver_id: number;
  message: string;
  created_at: string;
  sender_name?: string;
}

export interface User {
  id: number;
  name: string;
  email: string;
  online?: boolean;
}

export function useChat(selectedUserId: number | null) {
  const { socket } = useSocket();
  const [messages, setMessages] = useState<Message[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [typing, setTyping] = useState(false);
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Load users
  useEffect(() => {
    messagesApi.getUsers()
      .then((response) => {
        setUsers(response.data);
      })
      .catch((error) => {
        console.error('Error loading users:', error);
      });
  }, []);

  // Load conversation when user is selected
  useEffect(() => {
    if (!selectedUserId) {
      setMessages([]);
      return;
    }

    setLoading(true);
    messagesApi
      .getConversation(selectedUserId)
      .then((response) => {
        setMessages(response.data || []);
      })
      .catch((error) => {
        console.error('Error loading conversation:', error);
        setMessages([]);
      })
      .finally(() => {
        setLoading(false);
        setTimeout(() => scrollToBottom(), 100);
      });
  }, [selectedUserId]);

  // Socket event listeners
  useEffect(() => {
    if (!socket) return;

    const handleNewMessage = (message: Message) => {
      if (
        (message.sender_id === selectedUserId || message.receiver_id === selectedUserId) &&
        !messages.find((m) => m.id === message.id)
      ) {
        setMessages((prev) => [...prev, message]);
        scrollToBottom();
      }
    };

    const handleTyping = () => {
      setTyping(true);
      setTimeout(() => setTyping(false), 3000);
    };

    const handleStopTyping = () => {
      setTyping(false);
    };

    const handleUserOnline = (data: { userId: number }) => {
      setUsers((prev) =>
        prev.map((user) => (user.id === data.userId ? { ...user, online: true } : user))
      );
    };

    const handleUserOffline = (data: { userId: number }) => {
      setUsers((prev) =>
        prev.map((user) => (user.id === data.userId ? { ...user, online: false } : user))
      );
    };

    socket.on('new_message', handleNewMessage);
    socket.on('user_typing', handleTyping);
    socket.on('user_stop_typing', handleStopTyping);
    socket.on('user_online', handleUserOnline);
    socket.on('user_offline', handleUserOffline);

    return () => {
      socket.off('new_message', handleNewMessage);
      socket.off('user_typing', handleTyping);
      socket.off('user_stop_typing', handleStopTyping);
      socket.off('user_online', handleUserOnline);
      socket.off('user_offline', handleUserOffline);
    };
  }, [socket, selectedUserId, messages]);

  const sendMessage = async (text: string) => {
    if (!selectedUserId || !text.trim()) return;

    const tempId = Date.now();
    const optimisticMessage: Message = {
      id: tempId,
      sender_id: parseInt(localStorage.getItem('user') ? JSON.parse(localStorage.getItem('user')!).id : '0'),
      receiver_id: selectedUserId,
      message: text,
      created_at: new Date().toISOString(),
    };

    // Optimistic update
    setMessages((prev) => [...prev, optimisticMessage]);
    scrollToBottom();

    try {
      const response = await messagesApi.send(selectedUserId, text);
      // Replace optimistic message with real one
      setMessages((prev) =>
        prev.map((msg) => (msg.id === tempId ? response.data : msg))
      );
    } catch (error) {
      // Remove optimistic message on error
      setMessages((prev) => prev.filter((msg) => msg.id !== tempId));
      throw error;
    }
  };

  const sendTyping = () => {
    if (!socket || !selectedUserId) return;
    socket.emit('typing', { userId: selectedUserId });
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  return {
    messages,
    users,
    typing,
    loading,
    sendMessage,
    sendTyping,
    messagesEndRef,
  };
}

