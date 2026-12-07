import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { writeFile, mkdir } from 'fs/promises';
import path from 'path';
import getDb from '@/lib/db';
import { verifyToken } from '@/lib/auth';

const ALLOWED_TYPES = ['passport', 'drivers_license', 'national_id'];
const MAX_SIZE = 5 * 1024 * 1024; // 5 MB
const ALLOWED_MIME = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];

export async function POST(request) {
  try {
    const db = getDb();
    const cookieStore = await cookies();
    const token = cookieStore.get('token')?.value;
    if (!token) return NextResponse.json({ error: 'Not logged in' }, { status: 401 });

    const payload = verifyToken(token);
    if (!payload) return NextResponse.json({ error: 'Invalid session' }, { status: 401 });

    const formData = await request.formData();
    const file = formData.get('file');
    const docType = formData.get('docType');

    if (!file || typeof file === 'string') {
      return NextResponse.json({ error: 'No file uploaded' }, { status: 400 });
    }

    if (!ALLOWED_TYPES.includes(docType)) {
      return NextResponse.json({ error: 'Invalid document type' }, { status: 400 });
    }

    if (!ALLOWED_MIME.includes(file.type)) {
      return NextResponse.json({ error: 'Only JPG, PNG, WEBP, or PDF files are accepted' }, { status: 400 });
    }

    if (file.size > MAX_SIZE) {
      return NextResponse.json({ error: 'File must be under 5 MB' }, { status: 400 });
    }

    const user = db.prepare('SELECT kyc_tier FROM users WHERE id = ?').get(payload.userId);
    if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

    if (user.kyc_tier >= 1) {
      return NextResponse.json({ error: 'You are already verified' }, { status: 400 });
    }

    // Remove any previous pending docs from this user so only one is reviewed
    db.prepare("DELETE FROM kyc_documents WHERE user_id = ? AND status = 'pending'").run(payload.userId);

    const ext = file.name.split('.').pop().toLowerCase();
    const safeExt = ['jpg', 'jpeg', 'png', 'webp', 'pdf'].includes(ext) ? ext : 'bin';
    const uniqueName = `user-${payload.userId}-${Date.now()}.${safeExt}`;
    const uploadDir = path.join(process.cwd(), 'public', 'uploads', 'kyc');
    const filePath = path.join(uploadDir, uniqueName);

    await mkdir(uploadDir, { recursive: true });

    const bytes = await file.arrayBuffer();
    await writeFile(filePath, Buffer.from(bytes));

    const publicPath = `/uploads/kyc/${uniqueName}`;

    db.prepare(`
      INSERT INTO kyc_documents (user_id, doc_type, file_name, file_path, status)
      VALUES (?, ?, ?, ?, 'pending')
    `).run(payload.userId, docType, file.name, publicPath);

    return NextResponse.json({ success: true, message: 'Document submitted for review' });
  } catch (error) {
    console.error('KYC upload error:', error);
    return NextResponse.json({ error: 'Upload failed' }, { status: 500 });
  }
}