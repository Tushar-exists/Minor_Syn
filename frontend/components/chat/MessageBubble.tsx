'use client';

import { formatRelativeTime } from '@/lib/utils';
import { motion } from 'framer-motion';
import { Message } from '@/hooks/useChat';

interface MessageBubbleProps {
  message: Message;
  isOwn: boolean;
}

export function MessageBubble({ message, isOwn }: MessageBubbleProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={`flex ${isOwn ? 'justify-end' : 'justify-start'} mb-4`}
    >
      <div className={`flex flex-col max-w-xs lg:max-w-md ${isOwn ? 'items-end' : 'items-start'}`}>
        {!isOwn && (
          <span className="text-xs text-muted-foreground mb-1 px-2">
            {message.sender_name || 'User'}
          </span>
        )}
        <div
          className={`
            rounded-2xl px-4 py-2 break-words
            ${isOwn
              ? 'bg-primary text-primary-foreground rounded-br-sm'
              : 'bg-secondary text-foreground rounded-bl-sm'
            }
          `}
        >
          <p className="text-sm">{message.message}</p>
        </div>
        <span className="text-xs text-muted-foreground mt-1 px-2">
          {formatRelativeTime(message.created_at)}
        </span>
      </div>
    </motion.div>
  );
}

