import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import getDb from '@/lib/db';
import { verifyToken } from '@/lib/auth';

export async function POST() {
  try {
    const db = getDb();
    const cookieStore = await cookies();
    const token = cookieStore.get('token')?.value;
    if (!token) return NextResponse.json({ error: 'Not logged in' }, { status: 401 });

    const payload = verifyToken(token);
    if (!payload) return NextResponse.json({ error: 'Invalid session' }, { status: 401 });

    const convo = db.prepare('SELECT * FROM chat_conversations WHERE user_id = ?').get(payload.userId);
    if (!convo) return NextResponse.json({ error: 'No conversation found' }, { status: 404 });

    if (convo.status === 'human') {
      return NextResponse.json({ success: true, already: true });
    }

    db.prepare(
      "UPDATE chat_conversations SET status = 'human', updated_at = CURRENT_TIMESTAMP WHERE id = ?"
    ).run(convo.id);

    db.prepare(`
      INSERT INTO chat_messages (conversation_id, sender, body)
      VALUES (?, 'bot', ?)
    `).run(
      convo.id,
      'Connecting you to a customer care representative. A member of our team will be with you shortly.'
    );

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Chat escalate error:', error);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}