import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import getDb from '@/lib/db';
import { verifyToken } from '@/lib/auth';

export async function GET() {
  try {
    const db = getDb();
    const cookieStore = await cookies();
    const token = cookieStore.get('token')?.value;
    if (!token) return NextResponse.json({ error: 'Not logged in' }, { status: 401 });

    const payload = verifyToken(token);
    if (!payload) return NextResponse.json({ error: 'Invalid session' }, { status: 401 });

    const admin = db.prepare('SELECT is_admin FROM users WHERE id = ?').get(payload.userId);
    if (!admin || admin.is_admin !== 1) {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
    }

    const conversations = db.prepare(`
      SELECT
        c.id, c.user_id, c.status, c.created_at, c.updated_at,
        u.full_name AS user_name, u.email AS user_email,
        (SELECT body FROM chat_messages WHERE conversation_id = c.id ORDER BY id DESC LIMIT 1) AS last_message,
        (SELECT sender FROM chat_messages WHERE conversation_id = c.id ORDER BY id DESC LIMIT 1) AS last_sender,
        (SELECT COUNT(*) FROM chat_messages WHERE conversation_id = c.id AND sender = 'user') AS user_message_count
      FROM chat_conversations c
      JOIN users u ON u.id = c.user_id
      WHERE c.status = 'human'
      ORDER BY c.updated_at DESC
    `).all();

    return NextResponse.json({ conversations });
  } catch (error) {
    console.error('Admin chat list error:', error);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}