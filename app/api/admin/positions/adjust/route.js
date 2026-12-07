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

    const { positionId, pnlOverride, note } = await request.json();

    if (!positionId) {
      return NextResponse.json({ error: 'positionId is required' }, { status: 400 });
    }

    const position = db.prepare('SELECT * FROM positions WHERE id = ?').get(positionId);
    if (!position) {
      return NextResponse.json({ error: 'Position not found' }, { status: 404 });
    }

    let newOverride = null;
    if (pnlOverride !== null && pnlOverride !== undefined && pnlOverride !== '') {
      const parsed = parseFloat(pnlOverride);
      if (!Number.isFinite(parsed)) {
        return NextResponse.json({ error: 'Invalid P&L value' }, { status: 400 });
      }
      newOverride = parsed;
    }

    const oldOverride = position.pnl_override;

    db.prepare('UPDATE positions SET pnl_override = ? WHERE id = ?').run(newOverride, positionId);

    db.prepare(`
      INSERT INTO admin_adjustments
      (admin_id, user_id, position_id, symbol, old_pnl_override, new_pnl_override, note)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      payload.userId,
      position.user_id,
      position.id,
      position.symbol,
      oldOverride,
      newOverride,
      note || null
    );

    return NextResponse.json({
      success: true,
      message: newOverride === null
        ? `P&L override cleared for ${position.symbol}`
        : `P&L override set to ${newOverride >= 0 ? '+' : ''}$${newOverride.toFixed(2)} for ${position.symbol}`,
    });
  } catch (error) {
    console.error('Position adjust error:', error);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}