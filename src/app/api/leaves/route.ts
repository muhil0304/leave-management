import { NextResponse } from 'next/server';
import db from '@/lib/db';

export async function GET() {
  try {
    const leaves = db.prepare('SELECT * FROM leaves ORDER BY id DESC').all();
    return NextResponse.json(leaves);
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to fetch leaves' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { employeeName, leaveType, startDate, endDate, reason } = body;

    if (!employeeName || !leaveType || !startDate || !endDate || !reason) {
      return NextResponse.json({ error: 'All fields are required' }, { status: 400 });
    }

    const stmt = db.prepare(`
      INSERT INTO leaves (employeeName, leaveType, startDate, endDate, reason, status, createdAt)
      VALUES (?, ?, ?, ?, ?, 'Pending', ?)
    `);
    const result = stmt.run(employeeName, leaveType, startDate, endDate, reason, new Date().toISOString());

    const newLeave = db.prepare('SELECT * FROM leaves WHERE id = ?').get(result.lastInsertRowid);
    return NextResponse.json(newLeave, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to create leave request' }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const body = await request.json();
    const { id, status } = body;

    if (!id || !status) {
      return NextResponse.json({ error: 'ID and status are required' }, { status: 400 });
    }

    if (!['Approved', 'Rejected', 'Pending'].includes(status)) {
      return NextResponse.json({ error: 'Invalid status value' }, { status: 400 });
    }

    const stmt = db.prepare('UPDATE leaves SET status = ? WHERE id = ?');
    const result = stmt.run(status, id);

    if (result.changes === 0) {
      return NextResponse.json({ error: 'Leave request not found' }, { status: 404 });
    }

    const updatedLeave = db.prepare('SELECT * FROM leaves WHERE id = ?').get(id);
    return NextResponse.json(updatedLeave);
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to update leave request' }, { status: 500 });
  }
}