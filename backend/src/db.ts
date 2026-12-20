import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const DATA_DIR = path.resolve(process.cwd(), 'data');
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const DB_PATH = path.join(DATA_DIR, 'civiccraft.db');
export const db = new DatabaseSync(DB_PATH);

db.exec('PRAGMA foreign_keys = ON;');
db.exec('PRAGMA journal_mode = WAL;');

export function initSchema(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL DEFAULT '',
      role TEXT NOT NULL CHECK(role IN ('admin', 'trainer', 'participant')),
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS trainers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
      specialty TEXT NOT NULL,
      bio TEXT NOT NULL DEFAULT '',
      phone TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS participants (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
      phone TEXT NOT NULL DEFAULT '',
      neighborhood TEXT NOT NULL DEFAULT '',
      skill_interest TEXT NOT NULL DEFAULT '',
      emergency_contact TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS workshops (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      category TEXT NOT NULL CHECK(category IN (
        'Tailoring',
        'Computer Usage',
        'First Aid',
        'Communication Skills',
        'Entrepreneurship',
        'Other'
      )),
      description TEXT NOT NULL,
      trainer_id INTEGER REFERENCES trainers(id) ON DELETE SET NULL,
      location TEXT NOT NULL,
      schedule_date TEXT NOT NULL,
      start_time TEXT NOT NULL,
      end_time TEXT NOT NULL,
      total_sessions INTEGER NOT NULL DEFAULT 6,
      capacity INTEGER NOT NULL CHECK(capacity > 0),
      status TEXT NOT NULL CHECK(status IN ('Active', 'Upcoming', 'Completed', 'Cancelled')),
      image_url TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS registrations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      workshop_id INTEGER NOT NULL REFERENCES workshops(id) ON DELETE CASCADE,
      participant_id INTEGER NOT NULL REFERENCES participants(id) ON DELETE CASCADE,
      status TEXT NOT NULL DEFAULT 'Confirmed' CHECK(status IN ('Confirmed', 'Cancelled')),
      registered_at TEXT NOT NULL,
      UNIQUE(workshop_id, participant_id)
    );

    CREATE TABLE IF NOT EXISTS attendance (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      workshop_id INTEGER NOT NULL REFERENCES workshops(id) ON DELETE CASCADE,
      participant_id INTEGER NOT NULL REFERENCES participants(id) ON DELETE CASCADE,
      session_date TEXT NOT NULL,
      status TEXT NOT NULL CHECK(status IN ('Present', 'Absent', 'Late')),
      notes TEXT NOT NULL DEFAULT '',
      marked_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
      marked_at TEXT NOT NULL,
      UNIQUE(workshop_id, participant_id, session_date)
    );

    CREATE INDEX IF NOT EXISTS idx_registrations_workshop ON registrations(workshop_id, status);
    CREATE INDEX IF NOT EXISTS idx_registrations_participant ON registrations(participant_id, status);
    CREATE INDEX IF NOT EXISTS idx_attendance_workshop_date ON attendance(workshop_id, session_date);
    CREATE INDEX IF NOT EXISTS idx_attendance_participant ON attendance(participant_id);
  `);
}

export function seedInitialData(): void {
  const existingWorkshops = db.prepare('SELECT COUNT(*) AS count FROM workshops').get() as { count: number };
  if (existingWorkshops.count > 0) {
    return;
  }

  const now = new Date().toISOString();

  db.exec('BEGIN IMMEDIATE;');
  try {
    const insertUser = db.prepare(
      'INSERT INTO users (name, email, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?)'
    );
    const insertTrainer = db.prepare(
      'INSERT INTO trainers (user_id, specialty, bio, phone, created_at) VALUES (?, ?, ?, ?, ?)'
    );
    const insertParticipant = db.prepare(
      'INSERT INTO participants (user_id, phone, neighborhood, skill_interest, emergency_contact, created_at) VALUES (?, ?, ?, ?, ?, ?)'
    );
    const insertWorkshop = db.prepare(`
      INSERT INTO workshops (
        title, category, description, trainer_id, location,
        schedule_date, start_time, end_time, total_sessions, capacity, status, image_url, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const insertRegistration = db.prepare(
      'INSERT INTO registrations (workshop_id, participant_id, status, registered_at) VALUES (?, ?, ?, ?)'
    );
    const insertAttendance = db.prepare(
      'INSERT INTO attendance (workshop_id, participant_id, session_date, status, notes, marked_by, marked_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
    );

    // Seed Trainers (password_hash left empty until claimed/set by admin)
    const trainerSpecs = [
      {
        name: 'Meera Deshmukh',
        email: 'meera.trainer@civiccraft.org',
        specialty: 'Tailoring & Textile Craft',
        bio: 'Master garment pattern instructor with 14 years leading women-led tailoring cooperatives.',
        phone: '+91 98450 11201',
      },
      {
        name: 'Karthik Subramanian',
        email: 'karthik.trainer@civiccraft.org',
        specialty: 'Digital Literacy & Office Tools',
        bio: 'Community IT mentor specializing in spreadsheet workflows, email etiquette, and online public services.',
        phone: '+91 98450 11202',
      },
      {
        name: 'Dr. Kavita Rao',
        email: 'kavita.trainer@civiccraft.org',
        specialty: 'First Aid & Emergency Response',
        bio: 'Certified emergency responder teaching CPR, wound care, and neighborhood safety protocols.',
        phone: '+91 98450 11203',
      },
      {
        name: 'Rohan Kulkarni',
        email: 'rohan.trainer@civiccraft.org',
        specialty: 'Communication & Micro-Enterprise',
        bio: 'Small business advisor helping local artisans build pricing models and confident customer communication.',
        phone: '+91 98450 11204',
      },
    ];

    const trainerIds: number[] = [];
    const trainerUserIds: number[] = [];
    for (const t of trainerSpecs) {
      const uRes = insertUser.run(t.name, t.email, '', 'trainer', now);
      const userId = Number(uRes.lastInsertRowid);
      trainerUserIds.push(userId);
      const tRes = insertTrainer.run(userId, t.specialty, t.bio, t.phone, now);
      trainerIds.push(Number(tRes.lastInsertRowid));
    }

    // Seed Workshops
    const workshopSpecs = [
      {
        title: 'Garment Tailoring & Pattern Making',
        category: 'Tailoring',
        description:
          'Hands-on training covering body measurements, basic pattern drafting, straight and zigzag stitching, and garment finishing for self-employment.',
        trainerId: trainerIds[0],
        location: 'Room B2 · West Community Hall',
        scheduleDate: '2026-12-18',
        startTime: '10:00',
        endTime: '13:00',
        totalSessions: 8,
        capacity: 18,
        status: 'Active',
        imageUrl: '/src/assets/images/workshop_tailoring_1797520971709.jpg',
      },
      {
        title: 'Essential Computer & Office Literacy',
        category: 'Computer Usage',
        description:
          'Practical digital skills workshop covering document formatting, spreadsheets, safe web browsing, email communication, and digital citizen portals.',
        trainerId: trainerIds[1],
        location: 'Digital Lab 1 · Central Library',
        scheduleDate: '2026-12-19',
        startTime: '14:00',
        endTime: '16:30',
        totalSessions: 6,
        capacity: 16,
        status: 'Active',
        imageUrl: '/src/assets/images/workshop_computer_1797520971245.jpg',
      },
      {
        title: 'Community First Aid & CPR Certification',
        category: 'First Aid',
        description:
          'Practical life-saving response training including adult CPR, choking relief, burn management, bleeding control, and emergency triage.',
        trainerId: trainerIds[2],
        location: 'Health Annex · Main Wing',
        scheduleDate: '2026-12-23',
        startTime: '09:30',
        endTime: '12:30',
        totalSessions: 4,
        capacity: 20,
        status: 'Upcoming',
        imageUrl: '/src/assets/images/workshop_first_aid_1797520972257.jpg',
      },
      {
        title: 'Workplace Communication & Public Speaking',
        category: 'Communication Skills',
        description:
          'Interactive practice in active listening, interview confidence, customer service clarity, and concise team presentations.',
        trainerId: trainerIds[3],
        location: 'Studio 3 · Civic Center',
        scheduleDate: '2026-12-20',
        startTime: '11:00',
        endTime: '13:30',
        totalSessions: 6,
        capacity: 15,
        status: 'Active',
        imageUrl: '/src/assets/images/workshop_communication_1797520972090.jpg',
      },
      {
        title: 'Micro-Enterprise & Small Business Foundations',
        category: 'Entrepreneurship',
        description:
          'Step-by-step guidance on unit pricing, weekly bookkeeping, inventory planning, and local market outreach for neighborhood entrepreneurs.',
        trainerId: trainerIds[3],
        location: 'Seminar Room A · Enterprise Hub',
        scheduleDate: '2026-12-28',
        startTime: '15:00',
        endTime: '17:30',
        totalSessions: 5,
        capacity: 20,
        status: 'Upcoming',
        imageUrl: '/src/assets/images/workshop_entrepreneurship_1797520972861.jpg',
      },
      {
        title: 'Digital Bookkeeping & Mobile Banking',
        category: 'Other',
        description:
          'Foundational workshop on tracking household and micro-shop cashflow safely using digital ledgers and UPI payment reconciliation.',
        trainerId: trainerIds[1],
        location: 'Seminar Room B · Enterprise Hub',
        scheduleDate: '2026-12-05',
        startTime: '10:00',
        endTime: '12:00',
        totalSessions: 4,
        capacity: 10,
        status: 'Completed',
        imageUrl: '/src/assets/images/workshop_entrepreneurship_1797520972861.jpg',
      },
    ];

    const workshopIds: number[] = [];
    for (const w of workshopSpecs) {
      const res = insertWorkshop.run(
        w.title,
        w.category,
        w.description,
        w.trainerId,
        w.location,
        w.scheduleDate,
        w.startTime,
        w.endTime,
        w.totalSessions,
        w.capacity,
        w.status,
        w.imageUrl,
        now
      );
      workshopIds.push(Number(res.lastInsertRowid));
    }

    // Seed 12 Participants
    const participantSpecs = [
      {
        name: 'Ananya Sharma',
        email: 'ananya.participant@civiccraft.org',
        phone: '+91 99001 44101',
        neighborhood: 'Indiranagar Ward 4',
        skillInterest: 'Tailoring & Small Business',
        emergencyContact: 'Rajesh Sharma (+91 99001 44100)',
      },
      {
        name: 'Deepak Verma',
        email: 'deepak.verma@community.org',
        phone: '+91 99001 44102',
        neighborhood: 'KR Puram East',
        skillInterest: 'Computer Usage',
        emergencyContact: 'Sunita Verma (+91 99001 44199)',
      },
      {
        name: 'Fatima Begum',
        email: 'fatima.begum@community.org',
        phone: '+91 99001 44103',
        neighborhood: 'Shivajinagar North',
        skillInterest: 'Tailoring',
        emergencyContact: 'Imran Ali (+91 99001 44198)',
      },
      {
        name: 'Siddharth Nair',
        email: 'siddharth.nair@community.org',
        phone: '+91 99001 44104',
        neighborhood: 'Malleshwaram',
        skillInterest: 'Communication Skills',
        emergencyContact: 'Lakshmi Nair (+91 99001 44197)',
      },
      {
        name: 'Priya Krishnan',
        email: 'priya.krishnan@community.org',
        phone: '+91 99001 44105',
        neighborhood: 'Jayanagar Block 3',
        skillInterest: 'First Aid & Community Care',
        emergencyContact: 'Arvind Krishnan (+91 99001 44196)',
      },
      {
        name: 'Manoj Gowda',
        email: 'manoj.gowda@community.org',
        phone: '+91 99001 44106',
        neighborhood: 'Whitefield South',
        skillInterest: 'Entrepreneurship',
        emergencyContact: 'Rekha Gowda (+91 99001 44195)',
      },
      {
        name: 'Nandini Patel',
        email: 'nandini.patel@community.org',
        phone: '+91 99001 44107',
        neighborhood: 'Yelahanka New Town',
        skillInterest: 'Tailoring & Bookkeeping',
        emergencyContact: 'Kiran Patel (+91 99001 44194)',
      },
      {
        name: 'Arjun Shetty',
        email: 'arjun.shetty@community.org',
        phone: '+91 99001 44108',
        neighborhood: 'Basavanagudi',
        skillInterest: 'Computer Usage',
        emergencyContact: 'Meena Shetty (+91 99001 44193)',
      },
      {
        name: 'Zoya Khan',
        email: 'zoya.khan@community.org',
        phone: '+91 99001 44109',
        neighborhood: 'Frazer Town',
        skillInterest: 'Communication & Enterprise',
        emergencyContact: 'Tariq Khan (+91 99001 44192)',
      },
      {
        name: 'Harish Babu',
        email: 'harish.babu@community.org',
        phone: '+91 99001 44110',
        neighborhood: 'Hebbal',
        skillInterest: 'First Aid',
        emergencyContact: 'Geetha Babu (+91 99001 44191)',
      },
      {
        name: 'Lakshmi Devi',
        email: 'lakshmi.devi@community.org',
        phone: '+91 99001 44111',
        neighborhood: 'Marathahalli',
        skillInterest: 'Tailoring',
        emergencyContact: 'Suresh Kumar (+91 99001 44190)',
      },
      {
        name: 'Vikram Joshi',
        email: 'vikram.joshi@community.org',
        phone: '+91 99001 44112',
        neighborhood: 'Koramangala Ward 6',
        skillInterest: 'Computer Usage & Business',
        emergencyContact: 'Anita Joshi (+91 99001 44189)',
      },
    ];

    const participantIds: number[] = [];
    for (let i = 0; i < participantSpecs.length; i++) {
      const p = participantSpecs[i];
      const createdTs = new Date(Date.now() - (15 - i) * 86400000).toISOString();
      const uRes = insertUser.run(p.name, p.email, '', 'participant', createdTs);
      const userId = Number(uRes.lastInsertRowid);
      const pRes = insertParticipant.run(
        userId,
        p.phone,
        p.neighborhood,
        p.skillInterest,
        p.emergencyContact,
        createdTs
      );
      participantIds.push(Number(pRes.lastInsertRowid));
    }

    // Seed Registrations across workshops
    const enrollmentPairs: Array<[number, number, number]> = [
      // Workshop 0 (Tailoring): 7 participants
      [0, 0, 12],
      [0, 2, 11],
      [0, 4, 10],
      [0, 6, 9],
      [0, 8, 8],
      [0, 10, 7],
      [0, 1, 6],
      // Workshop 1 (Computer Usage): 8 participants
      [1, 1, 11],
      [1, 3, 10],
      [1, 5, 9],
      [1, 7, 8],
      [1, 9, 7],
      [1, 11, 5],
      [1, 0, 4],
      [1, 6, 3],
      // Workshop 2 (First Aid Upcoming): 6 participants
      [2, 0, 4],
      [2, 4, 3],
      [2, 5, 3],
      [2, 9, 2],
      [2, 10, 2],
      [2, 11, 1],
      // Workshop 3 (Communication Skills): 6 participants
      [3, 0, 9],
      [3, 2, 8],
      [3, 3, 7],
      [3, 8, 5],
      [3, 7, 4],
      [3, 11, 2],
      // Workshop 4 (Entrepreneurship Upcoming): 5 participants
      [4, 0, 3],
      [4, 5, 3],
      [4, 6, 2],
      [4, 8, 1],
      [4, 11, 1],
      // Workshop 5 (Completed Bookkeeping - 10/10 full!): 10 participants
      [5, 0, 20],
      [5, 1, 20],
      [5, 2, 19],
      [5, 3, 19],
      [5, 4, 19],
      [5, 5, 18],
      [5, 6, 18],
      [5, 7, 18],
      [5, 8, 17],
      [5, 9, 17],
    ];

    for (const [wIdx, pIdx, daysAgo] of enrollmentPairs) {
      const regTs = new Date(Date.now() - daysAgo * 86400000).toISOString();
      insertRegistration.run(workshopIds[wIdx], participantIds[pIdx], 'Confirmed', regTs);
    }

    // Seed Attendance sessions for Active & Completed workshops
    const sessionDatesW0 = ['2026-12-08', '2026-12-10', '2026-12-14', '2026-12-16'];
    const w0Roster = [0, 2, 4, 6, 8, 10, 1];
    const w0Pattern: Array<Array<'Present' | 'Late' | 'Absent'>> = [
      ['Present', 'Present', 'Present', 'Present'],
      ['Present', 'Late', 'Present', 'Present'],
      ['Present', 'Present', 'Absent', 'Present'],
      ['Late', 'Present', 'Present', 'Present'],
      ['Present', 'Present', 'Present', 'Late'],
      ['Absent', 'Present', 'Present', 'Present'],
      ['Present', 'Absent', 'Late', 'Present'],
    ];

    for (let rIdx = 0; rIdx < w0Roster.length; rIdx++) {
      const pId = participantIds[w0Roster[rIdx]];
      for (let sIdx = 0; sIdx < sessionDatesW0.length; sIdx++) {
        const st = w0Pattern[rIdx][sIdx];
        insertAttendance.run(
          workshopIds[0],
          pId,
          sessionDatesW0[sIdx],
          st,
          st === 'Late' ? 'Arrived 10 mins after start' : st === 'Absent' ? 'Notified trainer' : '',
          trainerUserIds[0],
          now
        );
      }
    }

    const sessionDatesW1 = ['2026-12-09', '2026-12-12', '2026-12-15'];
    const w1Roster = [1, 3, 5, 7, 9, 11, 0, 6];
    const w1Pattern: Array<Array<'Present' | 'Late' | 'Absent'>> = [
      ['Present', 'Present', 'Present'],
      ['Present', 'Present', 'Late'],
      ['Late', 'Present', 'Present'],
      ['Present', 'Absent', 'Present'],
      ['Present', 'Present', 'Present'],
      ['Absent', 'Absent', 'Present'],
      ['Present', 'Present', 'Present'],
      ['Present', 'Late', 'Present'],
    ];

    for (let rIdx = 0; rIdx < w1Roster.length; rIdx++) {
      const pId = participantIds[w1Roster[rIdx]];
      for (let sIdx = 0; sIdx < sessionDatesW1.length; sIdx++) {
        const st = w1Pattern[rIdx][sIdx];
        insertAttendance.run(
          workshopIds[1],
          pId,
          sessionDatesW1[sIdx],
          st,
          '',
          trainerUserIds[1],
          now
        );
      }
    }

    const sessionDatesW3 = ['2026-12-11', '2026-12-14', '2026-12-16'];
    const w3Roster = [0, 2, 3, 8, 7, 11];
    const w3Pattern: Array<Array<'Present' | 'Late' | 'Absent'>> = [
      ['Present', 'Present', 'Present'],
      ['Present', 'Late', 'Present'],
      ['Present', 'Present', 'Absent'],
      ['Present', 'Present', 'Present'],
      ['Late', 'Present', 'Present'],
      ['Present', 'Absent', 'Present'],
    ];

    for (let rIdx = 0; rIdx < w3Roster.length; rIdx++) {
      const pId = participantIds[w3Roster[rIdx]];
      for (let sIdx = 0; sIdx < sessionDatesW3.length; sIdx++) {
        const st = w3Pattern[rIdx][sIdx];
        insertAttendance.run(
          workshopIds[3],
          pId,
          sessionDatesW3[sIdx],
          st,
          '',
          trainerUserIds[3],
          now
        );
      }
    }

    const sessionDatesW5 = ['2026-12-01', '2026-12-03', '2026-12-05'];
    for (let pIdx = 0; pIdx < 10; pIdx++) {
      for (let sIdx = 0; sIdx < sessionDatesW5.length; sIdx++) {
        const st: 'Present' | 'Late' | 'Absent' =
          (pIdx + sIdx) % 7 === 0 ? 'Absent' : (pIdx + sIdx) % 5 === 0 ? 'Late' : 'Present';
        insertAttendance.run(
          workshopIds[5],
          participantIds[pIdx],
          sessionDatesW5[sIdx],
          st,
          '',
          trainerUserIds[1],
          now
        );
      }
    }

    db.exec('COMMIT;');
  } catch (err) {
    db.exec('ROLLBACK;');
    throw err;
  }
}
