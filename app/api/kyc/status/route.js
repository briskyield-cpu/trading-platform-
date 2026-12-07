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

    const user = db.prepare('SELECT kyc_tier FROM users WHERE id = ?').get(payload.userId);
    if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

    const latest = db.prepare(`
      SELECT id, doc_type, file_name, status, admin_note, created_at, reviewed_at
      FROM kyc_documents
      WHERE user_id = ?
      ORDER BY id DESC
      LIMIT 1
    `).get(payload.userId);

    return NextResponse.json({
      kyc_tier: user.kyc_tier,
      latest_document: latest || null,
    });
  } catch (error) {
    console.error('KYC status error:', error);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}