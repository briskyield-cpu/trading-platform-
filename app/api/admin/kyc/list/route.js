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

    const pending = db.prepare(`
      SELECT
        k.id, k.user_id, k.doc_type, k.file_name, k.file_path, k.status, k.created_at,
        u.full_name AS user_name, u.email AS user_email, u.country AS user_country
      FROM kyc_documents k
      JOIN users u ON u.id = k.user_id
      WHERE k.status = 'pending'
      ORDER BY k.id ASC
    `).all();

    return NextResponse.json({ documents: pending });
  } catch (error) {
    console.error('Admin KYC list error:', error);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}