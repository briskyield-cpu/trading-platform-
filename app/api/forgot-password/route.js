import { NextResponse } from 'next/server';
import getDb from '@/lib/db';
import { sendPasswordResetEmail } from '@/lib/mailer';

export async function POST(request) {
  try {
    const db = getDb();
    const { email } = await request.json();

    if (!email || typeof email !== 'string') {
      return NextResponse.json({ error: 'Email is required' }, { status: 400 });
    }

    const user = db.prepare('SELECT id, full_name FROM users WHERE email = ?').get(email);

    // Security: always return success so attackers can't discover which emails are registered
    if (!user) {
      return NextResponse.json({ success: true });
    }

    const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();

    db.prepare('DELETE FROM password_resets WHERE email = ?').run(email);

    db.prepare(`
      INSERT INTO password_resets (email, otp_code, expires_at)
      VALUES (?, ?, ?)
    `).run(email, otpCode, expiresAt);

    await sendPasswordResetEmail(email, user.full_name, otpCode);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Forgot password error:', error);
    return NextResponse.json({ error: 'Could not send reset code' }, { status: 500 });
  }
}