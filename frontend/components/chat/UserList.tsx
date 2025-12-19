'use client';

import { motion } from 'framer-motion';
import { User } from '@/hooks/useChat';

interface UserListProps {
  users: User[];
  selectedUserId: number | null;
  onSelectUser: (userId: number) => void;
}

export function UserList({ users, selectedUserId, onSelectUser }: UserListProps) {
  return (
    <div className="p-4 space-y-2">
      <h3 className="text-sm font-semibold text-muted-foreground mb-4">Users</h3>
      {users
        .filter((user) => {
          const currentUser = localStorage.getItem('user')
            ? JSON.parse(localStorage.getItem('user')!)
            : null;
          return user.id !== currentUser?.id;
        })
        .map((user) => (
          <motion.button
            key={user.id}
            whileHover={{ x: 4 }}
            onClick={() => onSelectUser(user.id)}
            className={`
              w-full text-left p-3 rounded-lg transition-colors
              ${selectedUserId === user.id
                ? 'bg-primary/20 text-primary border border-primary/30'
                : 'hover:bg-secondary text-foreground'
              }
            `}
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium">{user.name}</p>
                <p className="text-xs text-muted-foreground">{user.email}</p>
              </div>
              {user.online && (
                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
              )}
            </div>
          </motion.button>
        ))}
    </div>
  );
}

