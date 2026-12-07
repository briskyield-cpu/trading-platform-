import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import getDb from '@/lib/db';
import { verifyToken } from '@/lib/auth';

async function getAdmin() {
  const cookieStore = await cookies();
  const token = cookieStore.get('token')?.value;
  if (!token) return null;
  const payload = verifyToken(token);
  if (!payload) return null;
  const admin = db.prepare('SELECT is_admin FROM users WHERE id = ?').get(payload.userId);
  if (!admin || admin.is_admin !== 1) return null;
  return payload;
}

export async function GET(request) {
  try {
    const db = getDb();
    const payload = await getAdmin();
    if (!payload) return NextResponse.json({ error: 'Admin access required' }, { status: 403 });

    const { searchParams } = new URL(request.url);
    const conversationId = parseInt(searchParams.get('conversationId') || '0', 10);
    const sinceId = parseInt(searchParams.get('since') || '0', 10);

    if (!conversationId) {
      return NextResponse.json({ error: 'conversationId is required' }, { status: 400 });
    }

    const convo = db.prepare(`
      SELECT c.*, u.full_name AS user_name, u.email AS user_email
      FROM chat_conversations c
      JOIN users u ON u.id = c.user_id
      WHERE c.id = ?
    `).get(conversationId);

    if (!convo) return NextResponse.json({ error: 'Conversation not found' }, { status: 404 });

    const messages = db.prepare(
      'SELECT id, sender, body, created_at FROM chat_messages WHERE conversation_id = ? AND id > ? ORDER BY id ASC'
    ).all(conversationId, sinceId);

    return NextResponse.json({ conversation: convo, messages });
  } catch (error) {
    console.error('Admin chat messages GET error:', error);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const db = getDb();
    const payload = await getAdmin();
    if (!payload) return NextResponse.json({ error: 'Admin access required' }, { status: 403 });

    const { conversationId, body } = await request.json();

    if (!conversationId || !body || typeof body !== 'string' || !body.trim()) {
      return NextResponse.json({ error: 'conversationId and body are required' }, { status: 400 });
    }

    if (body.length > 2000) {
      return NextResponse.json({ error: 'Message too long' }, { status: 400 });
    }

    const convo = db.prepare('SELECT id FROM chat_conversations WHERE id = ?').get(conversationId);
    if (!convo) return NextResponse.json({ error: 'Conversation not found' }, { status: 404 });

    const info = db.prepare(
      "INSERT INTO chat_messages (conversation_id, sender, body) VALUES (?, 'admin', ?)"
    ).run(conversationId, body.trim());

    db.prepare('UPDATE chat_conversations SET updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(conversationId);

    const msg = db.prepare('SELECT id, sender, body, created_at FROM chat_messages WHERE id = ?')
      .get(info.lastInsertRowid);

    return NextResponse.json({ success: true, message: msg });
  } catch (error) {
    console.error('Admin chat messages POST error:', error);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}