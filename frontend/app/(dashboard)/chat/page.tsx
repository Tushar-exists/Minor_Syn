'use client';

import { useState, useEffect } from 'react';
import { useChat } from '@/hooks/useChat';
import { MessageBubble } from '@/components/chat/MessageBubble';
import { MessageInput } from '@/components/chat/MessageInput';
import { UserList } from '@/components/chat/UserList';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { motion, AnimatePresence } from 'framer-motion';
import { messagesApi } from '@/lib/api';

export default function ChatPage() {
  const [selectedUserId, setSelectedUserId] = useState<number | null>(null);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const { messages, users, typing, loading, sendMessage, sendTyping, messagesEndRef } =
    useChat(selectedUserId);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('user');
      if (stored) {
        setCurrentUser(JSON.parse(stored));
      }
    }
  }, []);

  const selectedUser = users.find((u) => u.id === selectedUserId);

  const handleSearch = async () => {
    if (!searchQuery.trim()) return;
    
    setIsSearching(true);
    try {
      const response = await messagesApi.search(searchQuery);
      setSearchResults(response.data || []);
      setShowSearch(true);
    } catch (error) {
      console.error('Search failed:', error);
      setSearchResults([]);
    } finally {
      setIsSearching(false);
    }
  };

  const clearSearch = () => {
    setSearchQuery('');
    setSearchResults([]);
    setShowSearch(false);
  };

  return (
    <div className="h-[calc(100vh-4rem)] flex bg-gradient-to-br from-background via-background to-secondary/20">
      {/* User list sidebar */}
      <motion.div 
        initial={{ x: -20, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        className="w-80 border-r border-border/50 backdrop-blur-xl bg-background/50"
      >
        <div className="p-4 border-b border-border/50">
          <h2 className="text-lg font-bold bg-gradient-to-r from-primary to-purple-500 bg-clip-text text-transparent">
            💬 Conversations
          </h2>
          <p className="text-xs text-muted-foreground mt-1">
            {users.length} team members
          </p>
        </div>
        <UserList
          users={users}
          selectedUserId={selectedUserId}
          onSelectUser={(id) => {
            setSelectedUserId(id);
            clearSearch();
          }}
        />
      </motion.div>

      {/* Chat area */}
      <div className="flex-1 flex flex-col">
        {/* Semantic Search Bar */}
        <motion.div 
          initial={{ y: -10, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="p-4 border-b border-border/50 backdrop-blur-xl bg-background/80"
        >
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                placeholder="🔍 Semantic search across all messages..."
                className="pr-20"
              />
              {searchQuery && (
                <button
                  onClick={clearSearch}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  ✕
                </button>
              )}
            </div>
            <Button onClick={handleSearch} disabled={isSearching || !searchQuery.trim()}>
              {isSearching ? 'Searching...' : 'Search'}
            </Button>
          </div>
          {showSearch && (
            <p className="text-xs text-muted-foreground mt-2">
              Found {searchResults.length} results for "{searchQuery}" • 
              <button onClick={clearSearch} className="text-primary ml-1 hover:underline">Clear</button>
            </p>
          )}
        </motion.div>

        {/* Search Results */}
        <AnimatePresence>
          {showSearch && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="border-b border-border/50 max-h-96 overflow-y-auto"
            >
              <div className="p-4 space-y-3">
                <h3 className="text-sm font-semibold text-muted-foreground">
                  🔎 Semantic Search Results (MiniLM Embeddings)
                </h3>
                {searchResults.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No messages found matching your query.</p>
                ) : (
                  searchResults.map((result, idx) => (
                    <motion.div
                      key={result.id}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: idx * 0.05 }}
                      className="p-3 rounded-lg bg-secondary/50 border border-border/50"
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="font-medium text-sm">{result.sender_name}</span>
                            <span className="text-xs text-muted-foreground">→</span>
                            <span className="text-sm text-muted-foreground">{result.receiver_name}</span>
                          </div>
                          <p className="text-sm">{result.message}</p>
                          <p className="text-xs text-muted-foreground mt-1">
                            {new Date(result.created_at).toLocaleDateString()}
                          </p>
                        </div>
                        <div className="text-xs text-primary font-mono bg-primary/10 px-2 py-1 rounded">
                          {(result.similarity_score * 100).toFixed(1)}%
                        </div>
                      </div>
                    </motion.div>
                  ))
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {selectedUser ? (
          <>
            {/* Chat header */}
            <motion.div 
              initial={{ y: -10, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              className="p-4 border-b border-border/50 backdrop-blur-xl bg-background/80"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary to-purple-500 flex items-center justify-center text-white font-bold">
                    {selectedUser.name.charAt(0)}
                  </div>
                  <div>
                    <h2 className="text-xl font-semibold">{selectedUser.name}</h2>
                    <div className="flex items-center gap-2">
                      <div className={`w-2 h-2 rounded-full ${selectedUser.online ? 'bg-green-500' : 'bg-gray-400'}`}></div>
                      <p className="text-sm text-muted-foreground">
                        {selectedUser.online ? 'Online' : 'Offline'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {loading ? (
                <div className="flex items-center justify-center h-full">
                  <div className="flex flex-col items-center gap-3">
                    <div className="animate-spin rounded-full h-10 w-10 border-2 border-primary border-t-transparent"></div>
                    <p className="text-sm text-muted-foreground">Loading messages...</p>
                  </div>
                </div>
              ) : messages.length === 0 ? (
                <div className="flex items-center justify-center h-full">
                  <div className="text-center">
                    <div className="text-6xl mb-4">👋</div>
                    <p className="text-muted-foreground">No messages yet. Say hello!</p>
                  </div>
                </div>
              ) : (
                <>
                  {messages.map((message, idx) => (
                    <motion.div
                      key={message.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: idx * 0.02 }}
                    >
                      <MessageBubble
                        message={message}
                        isOwn={message.sender_id === currentUser?.id}
                      />
                    </motion.div>
                  ))}
                  {typing && (
                    <motion.div 
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="flex items-center gap-2 text-muted-foreground p-2"
                    >
                      <span className="text-sm">{selectedUser.name} is typing</span>
                      <div className="flex gap-1">
                        <motion.div
                          className="w-2 h-2 bg-primary rounded-full"
                          animate={{ y: [0, -4, 0] }}
                          transition={{ repeat: Infinity, duration: 0.6, delay: 0 }}
                        />
                        <motion.div
                          className="w-2 h-2 bg-primary rounded-full"
                          animate={{ y: [0, -4, 0] }}
                          transition={{ repeat: Infinity, duration: 0.6, delay: 0.2 }}
                        />
                        <motion.div
                          className="w-2 h-2 bg-primary rounded-full"
                          animate={{ y: [0, -4, 0] }}
                          transition={{ repeat: Infinity, duration: 0.6, delay: 0.4 }}
                        />
                      </div>
                    </motion.div>
                  )}
                  <div ref={messagesEndRef} />
                </>
              )}
            </div>

            {/* Input */}
            <MessageInput onSend={sendMessage} onTyping={sendTyping} disabled={false} />
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center">
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
            >
              <Card className="p-8 backdrop-blur-xl bg-background/50 border-border/50 shadow-2xl">
                <div className="text-center">
                  <div className="text-6xl mb-4">💬</div>
                  <h3 className="text-2xl font-bold mb-2 bg-gradient-to-r from-primary to-purple-500 bg-clip-text text-transparent">
                    Start a Conversation
                  </h3>
                  <p className="text-muted-foreground max-w-sm">
                    Select a team member from the sidebar to view your conversation history or start a new chat
                  </p>
                  <div className="mt-4 p-3 rounded-lg bg-secondary/50 text-left">
                    <p className="text-sm font-medium mb-2">💡 Pro Tip: Try Semantic Search!</p>
                    <p className="text-xs text-muted-foreground">
                      Use the search bar above to find messages by meaning, not just keywords. 
                      Powered by MiniLM embeddings.
                    </p>
                  </div>
                </div>
              </Card>
            </motion.div>
          </div>
        )}
      </div>
    </div>
  );
}
