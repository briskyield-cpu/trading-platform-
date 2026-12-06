'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';

const HIDDEN_PATHS = ['/login', '/register', '/verify', '/forgot-password', '/reset-password', '/'];

export default function ChatWidget() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [started, setStarted] = useState(false);
  const [convo, setConvo] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const listRef = useRef(null);
  const pollRef = useRef(null);
  const lastIdRef = useRef(0);

  const hidden = HIDDEN_PATHS.includes(pathname);

  async function startChat() {
    const res = await fetch('/api/chat/start', { method: 'POST' });
    if (!res.ok) return false;
    const data = await res.json();
    setConvo(data.conversation);
    setMessages(data.messages || []);
    lastIdRef.current = data.messages?.[data.messages.length - 1]?.id || 0;
    setStarted(true);
    return true;
  }

  async function pollMessages() {
    if (!started) return;
    try {
      const res = await fetch(`/api/chat/messages?since=${lastIdRef.current}`);
      if (!res.ok) return;
      const data = await res.json();
      if (data.conversation) setConvo(data.conversation);
      if (data.messages && data.messages.length > 0) {
        setMessages((prev) => [...prev, ...data.messages]);
        lastIdRef.current = data.messages[data.messages.length - 1].id;
      }
    } catch {
      // silent
    }
  }

  useEffect(() => {
    if (!open || !started) return;
    pollRef.current = setInterval(pollMessages, 3000);
    return () => clearInterval(pollRef.current);
  }, [open, started]);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages]);

  async function handleOpen() {
    setOpen(true);
    if (!started) {
      await startChat();
    }
  }
    useEffect(() => {
    function handleOpenEvent() {
      handleOpen();
    }
    window.addEventListener('open-chat', handleOpenEvent);
    return () => window.removeEventListener('open-chat', handleOpenEvent);
  }, [started]);

  async function sendMessage(e) {
    e.preventDefault();
    const text = input.trim();
    if (!text || sending) return;

    setSending(true);
    setInput('');

    const res = await fetch('/api/chat/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ body: text }),
    });

    if (res.ok) {
      const data = await res.json();
      setMessages((prev) => [...prev, data.message]);
      lastIdRef.current = data.message.id;
    }

    setSending(false);
  }

  if (hidden) return null;

  return (
    <>
      {!open && (
        <button
          onClick={handleOpen}
          className="fixed bottom-6 right-6 z-50 bg-blue-600 hover:bg-blue-500 text-white rounded-full w-16 h-16 sm:w-14 sm:h-14 shadow-lg shadow-blue-600/30 flex items-center justify-center transition"
          aria-label="Open chat"
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
          </svg>
        </button>
      )}

      {open && (
        <div className="fixed bottom-6 right-6 z-50 w-full max-w-sm bg-gray-900 border border-gray-800 rounded-xl shadow-2xl flex flex-col" style={{ height: '520px' }}>
          <div className="flex items-center justify-between px-4 py-3 border-b border-gray-800">
            <div>
              <p className="text-white font-semibold text-sm">Brisk Yield Support</p>
              <p className="text-gray-500 text-xs">Customer care representative</p>
            </div>
            <button
              onClick={() => setOpen(false)}
              className="text-gray-500 hover:text-white transition"
              aria-label="Close chat"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          </div>

          <div ref={listRef} className="flex-1 overflow-y-auto p-4 space-y-3">
            {!started && (
              <p className="text-gray-500 text-sm text-center">Connecting...</p>
            )}

            {started && messages.length === 0 && (
              <p className="text-gray-500 text-sm text-center mt-8">
                Send us a message and a support representative will reply shortly.
              </p>
            )}

            {messages.map((m) => (
              <div key={m.id} className={`flex ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[80%] px-3 py-2 rounded-lg text-sm ${
                    m.sender === 'user'
                      ? 'bg-blue-600 text-white'
                      : 'bg-green-600/20 text-green-300 border border-green-600/30'
                  }`}
                >
                  {m.sender === 'admin' && (
                    <p className="text-[10px] font-bold text-green-400 mb-1">REPRESENTATIVE</p>
                  )}
                  {m.body}
                </div>
              </div>
            ))}
          </div>

          <form onSubmit={sendMessage} className="px-4 py-3 border-t border-gray-800 flex gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Type your message..."
              maxLength={2000}
              className="flex-1 p-2 rounded-lg bg-gray-800 text-white text-sm border border-gray-700 focus:border-blue-600 focus:outline-none transition"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              className="bg-blue-600 hover:bg-blue-500 text-white px-4 rounded-lg text-sm font-semibold transition disabled:opacity-50"
            >
              Send
            </button>
          </form>
        </div>
      )}
    </>
  );
}