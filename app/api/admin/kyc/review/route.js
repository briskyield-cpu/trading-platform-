import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import getDb from '@/lib/db';
import { verifyToken } from '@/lib/auth';

export async function POST(request) {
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

    const { documentId, action, note } = await request.json();

    if (!documentId || (action !== 'approve' && action !== 'reject')) {
      return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
    }

    const doc = db.prepare('SELECT * FROM kyc_documents WHERE id = ?').get(documentId);
    if (!doc) return NextResponse.json({ error: 'Document not found' }, { status: 404 });
    if (doc.status !== 'pending') {
      return NextResponse.json({ error: 'Document already reviewed' }, { status: 400 });
    }

    if (action === 'reject') {
      db.prepare(`
        UPDATE kyc_documents
        SET status = 'rejected', admin_note = ?, reviewed_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `).run(note || 'Document rejected', documentId);

      return NextResponse.json({ success: true, message: 'Document rejected' });
    }

    // Approve: mark doc approved and promote user to kyc_tier 1
    db.prepare(`
      UPDATE kyc_documents
      SET status = 'approved', admin_note = ?, reviewed_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(note || null, documentId);

    db.prepare('UPDATE users SET kyc_tier = 1, kyc_status = ? WHERE id = ?')
      .run('verified', doc.user_id);

    return NextResponse.json({ success: true, message: 'Identity verified' });
  } catch (error) {
    console.error('Admin KYC review error:', error);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}