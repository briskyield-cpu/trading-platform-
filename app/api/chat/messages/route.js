import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import getDb from '@/lib/db';
import { verifyToken } from '@/lib/auth';

async function getAuthUser() {
  const cookieStore = await cookies();
  const token = cookieStore.get('token')?.value;
  if (!token) return null;
  const payload = verifyToken(token);
  return payload || null;
}

export async function GET(request) {
  try {
    const db = getDb();
    const payload = await getAuthUser();
    if (!payload) return NextResponse.json({ error: 'Not logged in' }, { status: 401 });

    const convo = db.prepare('SELECT * FROM chat_conversations WHERE user_id = ?').get(payload.userId);
    if (!convo) return NextResponse.json({ conversation: null, messages: [] });

    const { searchParams } = new URL(request.url);
    const sinceId = parseInt(searchParams.get('since') || '0', 10);

    const messages = db.prepare(
      'SELECT id, sender, body, created_at FROM chat_messages WHERE conversation_id = ? AND id > ? ORDER BY id ASC'
    ).all(convo.id, sinceId);

    return NextResponse.json({
      conversation: { id: convo.id, status: convo.status },
      messages,
    });
  } catch (error) {
    console.error('Chat GET error:', error);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const db = getDb();
    const payload = await getAuthUser();
    if (!payload) return NextResponse.json({ error: 'Not logged in' }, { status: 401 });

    const { body } = await request.json();
    if (!body || typeof body !== 'string' || !body.trim()) {
      return NextResponse.json({ error: 'Message cannot be empty' }, { status: 400 });
    }

    if (body.length > 2000) {
      return NextResponse.json({ error: 'Message too long' }, { status: 400 });
    }

    const convo = db.prepare('SELECT * FROM chat_conversations WHERE user_id = ?').get(payload.userId);
    if (!convo) return NextResponse.json({ error: 'No conversation found' }, { status: 404 });

    const info = db.prepare(
      "INSERT INTO chat_messages (conversation_id, sender, body) VALUES (?, 'user', ?)"
    ).run(convo.id, body.trim());

    db.prepare('UPDATE chat_conversations SET updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(convo.id);

    const msg = db.prepare('SELECT id, sender, body, created_at FROM chat_messages WHERE id = ?')
      .get(info.lastInsertRowid);

    return NextResponse.json({ success: true, message: msg });
  } catch (error) {
    console.error('Chat POST error:', error);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}