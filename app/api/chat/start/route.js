import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import db from '@/lib/db';
import { verifyToken } from '@/lib/auth';

const GREETING = "Hi! I'm the Brisk Yield assistant. How can I help you today?";

export async function POST() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('token')?.value;
    if (!token) return NextResponse.json({ error: 'Not logged in' }, { status: 401 });

    const payload = verifyToken(token);
    if (!payload) return NextResponse.json({ error: 'Invalid session' }, { status: 401 });

    let convo = db.prepare('SELECT * FROM chat_conversations WHERE user_id = ?').get(payload.userId);

    if (!convo) {
      const info = db.prepare(
        "INSERT INTO chat_conversations (user_id, status) VALUES (?, 'bot')"
      ).run(payload.userId);

      convo = db.prepare('SELECT * FROM chat_conversations WHERE id = ?').get(info.lastInsertRowid);

      db.prepare(`
        INSERT INTO chat_messages (conversation_id, sender, body)
        VALUES (?, 'bot', ?)
      `).run(convo.id, GREETING);
    }

    const messages = db.prepare(
      'SELECT id, sender, body, created_at FROM chat_messages WHERE conversation_id = ? ORDER BY id ASC'
    ).all(convo.id);

    return NextResponse.json({
      conversation: { id: convo.id, status: convo.status },
      messages,
    });
  } catch (error) {
    console.error('Chat start error:', error);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}