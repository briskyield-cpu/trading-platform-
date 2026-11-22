'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import { useToast } from '@/components/Toast';

export default function AdminChatPage() {
  const router = useRouter();
  const toast = useToast();

  const [me, setMe] = useState(null);
  const [loading, setLoading] = useState(true);
  const [conversations, setConversations] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);

  const lastIdRef = useRef(0);
  const listRef = useRef(null);
  const pollMessagesRef = useRef(null);
  const pollListRef = useRef(null);

  async function loadMe() {
    const res = await fetch('/api/me');
    if (!res.ok) {
      router.push('/login');
      return null;
    }
    const data = await res.json();
    if (data.user.is_admin !== 1) {
      router.push('/dashboard');
      return null;
    }
    setMe(data.user);
    return data.user;
  }

  async function loadConversations() {
    const res = await fetch('/api/admin/chat/list');
    if (res.ok) {
      const data = await res.json();
      setConversations(data.conversations || []);
    }
  }

  async function loadMessages(conversationId, sinceId = 0) {
    const res = await fetch(`/api/admin/chat/messages?conversationId=${conversationId}&since=${sinceId}`);
    if (!res.ok) return;
    const data = await res.json();
    if (data.messages && data.messages.length > 0) {
      setMessages((prev) => (sinceId === 0 ? data.messages : [...prev, ...data.messages]));
      lastIdRef.current = data.messages[data.messages.length - 1].id;
    }
  }

  useEffect(() => {
    (async () => {
      const u = await loadMe();
      if (u) {
        await loadConversations();
        setLoading(false);
      }
    })();
  }, []);

  useEffect(() => {
    if (loading) return;
    pollListRef.current = setInterval(loadConversations, 5000);
    return () => clearInterval(pollListRef.current);
  }, [loading]);

  useEffect(() => {
    if (!selectedId) {
      setMessages([]);
      lastIdRef.current = 0;
      return;
    }

    setMessages([]);
    lastIdRef.current = 0;
    loadMessages(selectedId, 0);

    clearInterval(pollMessagesRef.current);
    pollMessagesRef.current = setInterval(() => {
      loadMessages(selectedId, lastIdRef.current);
    }, 3000);

    return () => clearInterval(pollMessagesRef.current);
  }, [selectedId]);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages]);

  async function sendReply(e) {
    e.preventDefault();
    if (!input.trim() || !selectedId || sending) return;

    setSending(true);

    const res = await fetch('/api/admin/chat/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ conversationId: selectedId, body: input.trim() }),
    });

    const data = await res.json();
    setSending(false);

    if (!res.ok) {
      toast(data.error || 'Send failed', 'error');
      return;
    }

    setInput('');
    setMessages((prev) => [...prev, data.message]);
    lastIdRef.current = data.message.id;
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-950">
        <p className="text-gray-400">Loading...</p>
      </div>
    );
  }

  function fmtTime(s) {
    const d = new Date(s);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }

  const selectedConvo = conversations.find((c) => c.id === selectedId);

  return (
    <div className="h-screen bg-gray-950 flex flex-col overflow-hidden">
      <Navbar user={me} />

      <main className="flex-1 flex flex-col min-h-0 p-6 max-w-7xl mx-auto w-full">
        <div className="mb-4 shrink-0">
          <h2 className="text-2xl font-bold text-white mb-1">Support Inbox</h2>
          <p className="text-gray-400 text-sm">Reply to customers who requested a representative.</p>
        </div>

        <div className="flex-1 min-h-0 bg-gray-900 border border-gray-800 rounded-xl overflow-hidden grid grid-cols-1 md:grid-cols-3">
          {/* Conversation list */}
          <div className="md:col-span-1 border-r border-gray-800 overflow-y-auto">
            <div className="px-4 py-3 border-b border-gray-800 sticky top-0 bg-gray-900 z-10">
              <p className="text-xs uppercase tracking-wide text-gray-500">Conversations</p>
              <p className="text-xs text-gray-600 mt-0.5">{conversations.length} open</p>
            </div>

            {conversations.length === 0 ? (
              <p className="p-4 text-gray-500 text-sm">No customers waiting.</p>
            ) : (
              conversations.map((c) => (
                <button
                  key={c.id}
                  onClick={() => setSelectedId(c.id)}
                  className={`w-full text-left px-4 py-3 border-b border-gray-800/60 hover:bg-gray-800/40 transition ${
                    selectedId === c.id ? 'bg-gray-800/70 border-l-2 border-l-blue-500' : ''
                  }`}
                >
                  <p className="text-white text-sm font-semibold truncate">{c.user_name}</p>
                  <p className="text-gray-500 text-xs truncate">{c.user_email}</p>
                  {c.last_message && (
                    <p className="text-gray-400 text-xs mt-1 truncate">
                      {c.last_sender === 'admin' ? 'You: ' : ''}{c.last_message}
                    </p>
                  )}
                </button>
              ))
            )}
          </div>

          {/* Message panel */}
          <div className="md:col-span-2 flex flex-col min-h-0">
            {!selectedConvo ? (
              <div className="flex-1 flex items-center justify-center text-gray-500 text-sm">
                Select a conversation to start replying.
              </div>
            ) : (
              <>
                <div className="px-4 py-3 border-b border-gray-800 shrink-0">
                  <p className="text-white font-semibold text-sm">{selectedConvo.user_name}</p>
                  <p className="text-gray-500 text-xs">{selectedConvo.user_email}</p>
                </div>

                <div ref={listRef} className="flex-1 min-h-0 overflow-y-auto p-4 space-y-3">
                  {messages.length === 0 ? (
                    <p className="text-gray-500 text-sm text-center">Loading messages...</p>
                  ) : (
                    messages.map((m) => (
                      <div key={m.id} className={`flex ${m.sender === 'admin' ? 'justify-end' : 'justify-start'}`}>
                        <div
                          className={`max-w-[75%] px-3 py-2 rounded-lg text-sm ${
                            m.sender === 'admin'
                              ? 'bg-blue-600 text-white'
                              : m.sender === 'user'
                              ? 'bg-gray-800 text-gray-200'
                              : 'bg-green-500/10 text-green-300 border border-green-500/20'
                          }`}
                        >
                          {m.sender === 'bot' && (
                            <p className="text-[10px] font-bold text-green-400 mb-1">BOT</p>
                          )}
                          <p>{m.body}</p>
                          <p className={`text-[10px] mt-1 ${m.sender === 'admin' ? 'text-blue-200' : 'text-gray-500'}`}>
                            {fmtTime(m.created_at)}
                          </p>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                <form onSubmit={sendReply} className="px-4 py-3 border-t border-gray-800 flex gap-2 shrink-0">
                  <input
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder="Type your reply..."
                    maxLength={2000}
                    className="flex-1 p-2.5 rounded-lg bg-gray-800 text-white text-sm border border-gray-700 focus:border-blue-600 focus:outline-none transition"
                  />
                  <button
                    type="submit"
                    disabled={sending || !input.trim()}
                    className="bg-blue-600 hover:bg-blue-500 text-white px-5 rounded-lg text-sm font-semibold transition disabled:opacity-50"
                  >
                    {sending ? '...' : 'Send'}
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}