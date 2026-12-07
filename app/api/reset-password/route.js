import { NextResponse } from 'next/server';
import getDb from '@/lib/db';
import { hashPassword } from '@/lib/auth';

export async function POST(request) {
  try {
    const db = getDb();
    const { email, code, newPassword } = await request.json();

    if (!email || !code || !newPassword) {
      return NextResponse.json({ error: 'All fields are required' }, { status: 400 });
    }

    if (newPassword.length < 6) {
      return NextResponse.json({ error: 'Password must be at least 6 characters' }, { status: 400 });
    }

    const reset = db.prepare('SELECT * FROM password_resets WHERE email = ?').get(email);

    if (!reset) {
      return NextResponse.json({ error: 'No reset request found. Please try again.' }, { status: 400 });
    }

    if (new Date(reset.expires_at) < new Date()) {
      db.prepare('DELETE FROM password_resets WHERE email = ?').run(email);
      return NextResponse.json({ error: 'Code expired. Please request a new one.' }, { status: 400 });
    }

    if (reset.otp_code !== code) {
      return NextResponse.json({ error: 'Incorrect code. Try again.' }, { status: 400 });
    }

    const user = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (!user) {
      return NextResponse.json({ error: 'Account not found' }, { status: 404 });
    }

    const newHash = hashPassword(newPassword);
    db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(newHash, user.id);

    db.prepare('DELETE FROM password_resets WHERE email = ?').run(email);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Reset password error:', error);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}