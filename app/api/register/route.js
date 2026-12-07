import { NextResponse } from 'next/server';
import getDb from '@/lib/db';
import { hashPassword } from '@/lib/auth';
import { sendOtpEmail } from '@/lib/mailer';

export async function POST(request) {
  try {
    const db = getDb();
    const body = await request.json();
    const { fullName, email, password, phone, country, dateOfBirth } = body;

    if (!fullName || !email || !password || !phone || !country || !dateOfBirth) {
      return NextResponse.json({ error: 'All fields are required' }, { status: 400 });
    }

    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (existing) {
      return NextResponse.json({ error: 'An account with this email already exists' }, { status: 400 });
    }

    const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();
    const passwordHash = hashPassword(password);

    db.prepare('DELETE FROM pending_users WHERE email = ?').run(email);

    db.prepare(`
      INSERT INTO pending_users
      (full_name, email, password_hash, phone, country, date_of_birth, otp_code, otp_expires_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(fullName, email, passwordHash, phone, country, dateOfBirth, otpCode, expiresAt);

    await sendOtpEmail(email, fullName, otpCode);

    return NextResponse.json({ success: true, message: 'Verification code sent' });
  } catch (error) {
    console.error('Register error:', error);
    return NextResponse.json({ error: 'Registration failed. Please try again.' }, { status: 500 });
  }
}