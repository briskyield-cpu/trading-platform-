import { NextResponse } from 'next/server';
import getDb from '@/lib/db';

export async function POST(request) {
  try {
    const db = getDb();
    const { email, code } = await request.json();

    if (!email || !code) {
      return NextResponse.json({ error: 'Email and code are required' }, { status: 400 });
    }

    const pending = db.prepare('SELECT * FROM pending_users WHERE email = ?').get(email);

    if (!pending) {
      return NextResponse.json({ error: 'No pending registration found. Please sign up again.' }, { status: 400 });
    }

    if (new Date(pending.otp_expires_at) < new Date()) {
      db.prepare('DELETE FROM pending_users WHERE email = ?').run(email);
      return NextResponse.json({ error: 'Code expired. Please sign up again.' }, { status: 400 });
    }

    if (pending.otp_code !== code) {
      return NextResponse.json({ error: 'Incorrect code. Try again.' }, { status: 400 });
    }

    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (existing) {
      db.prepare('DELETE FROM pending_users WHERE email = ?').run(email);
      return NextResponse.json({ error: 'Account already verified. Please log in.' }, { status: 400 });
    }

    const userCount = db.prepare('SELECT COUNT(*) as count FROM users').get().count;
    const isAdmin = userCount === 0 ? 1 : 0;

    db.prepare(`
      INSERT INTO users
      (full_name, email, password_hash, phone, country, date_of_birth, email_verified, is_admin)
      VALUES (?, ?, ?, ?, ?, ?, 1, ?)
    `).run(
      pending.full_name,
      pending.email,
      pending.password_hash,
      pending.phone,
      pending.country,
      pending.date_of_birth,
      isAdmin
    );

    db.prepare('DELETE FROM pending_users WHERE email = ?').run(email);

    return NextResponse.json({ success: true, isAdmin: isAdmin === 1 });
  } catch (error) {
    console.error('Verify error:', error);
    return NextResponse.json({ error: 'Verification failed. Please try again.' }, { status: 500 });
  }
}