import Database from 'better-sqlite3';
import path from 'path';

declare global {
  var db: Database.Database | undefined;
}

const dbPath = path.resolve(process.cwd(), 'leaves.db');

let db: Database.Database;

if (process.env.NODE_ENV === 'production') {
  db = new Database(dbPath);
} else {
  if (!global.db) {
    global.db = new Database(dbPath);
  }
  db = global.db;
}

// Initialize database
db.exec(`
  CREATE TABLE IF NOT EXISTS leaves (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    employeeName TEXT NOT NULL,
    leaveType TEXT NOT NULL,
    startDate TEXT NOT NULL,
    endDate TEXT NOT NULL,
    reason TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'Pending',
    createdAt TEXT NOT NULL
  )
`);

// Seed data if empty
const count = db.prepare('SELECT COUNT(*) as count FROM leaves').get() as { count: number };
if (count.count === 0) {
  const insert = db.prepare(`
    INSERT INTO leaves (employeeName, leaveType, startDate, endDate, reason, status, createdAt)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  
  const seedData = [
    {
      employeeName: 'Alice Smith',
      leaveType: 'Annual',
      startDate: '2024-05-10',
      endDate: '2024-05-15',
      reason: 'Family vacation to Hawaii',
      status: 'Approved',
      createdAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString()
    },
    {
      employeeName: 'Bob Jones',
      leaveType: 'Sick',
      startDate: '2024-05-12',
      endDate: '2024-05-13',
      reason: 'Dental surgery recovery',
      status: 'Pending',
      createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString()
    },
    {
      employeeName: 'Charlie Brown',
      leaveType: 'Casual',
      startDate: '2024-05-20',
      endDate: '2024-05-21',
      reason: 'Personal errands and DMV appointment',
      status: 'Pending',
      createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString()
    },
    {
      employeeName: 'Diana Prince',
      leaveType: 'Unpaid',
      startDate: '2024-06-01',
      endDate: '2024-06-10',
      reason: 'Extended personal travel',
      status: 'Rejected',
      createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString()
    }
  ];

  for (const row of seedData) {
    insert.run(row.employeeName, row.leaveType, row.startDate, row.endDate, row.reason, row.status, row.createdAt);
  }
}

export default db;