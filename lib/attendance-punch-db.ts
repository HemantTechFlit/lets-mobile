import * as SQLite from "expo-sqlite";

export type AttendancePunchRecord = {
  id: string;
  type: "start" | "end";
  siteId: string;
  siteName: string;
  at: number;
  latitude: number | null;
  longitude: number | null;
};

type PunchRow = {
  id: string;
  punch_type: string;
  site_id: string;
  site_name: string;
  at_ms: number;
  latitude: number | null;
  longitude: number | null;
};

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

async function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = (async () => {
      const db = await SQLite.openDatabaseAsync("lets-mobile.db");
      await db.execAsync(`
        CREATE TABLE IF NOT EXISTS attendance_punches (
          id TEXT PRIMARY KEY NOT NULL,
          punch_type TEXT NOT NULL,
          site_id TEXT NOT NULL,
          site_name TEXT NOT NULL,
          at_ms INTEGER NOT NULL,
          latitude REAL,
          longitude REAL
        );
      `);
      return db;
    })();
  }
  return dbPromise;
}

function rowToRecord(row: PunchRow): AttendancePunchRecord {
  return {
    id: row.id,
    type: row.punch_type === "end" ? "end" : "start",
    siteId: row.site_id,
    siteName: row.site_name,
    at: row.at_ms,
    latitude: row.latitude ?? null,
    longitude: row.longitude ?? null,
  };
}

export async function initAttendancePunchDb(): Promise<void> {
  await getDb();
}

export async function insertAttendancePunch(
  record: AttendancePunchRecord,
): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    `INSERT INTO attendance_punches (id, punch_type, site_id, site_name, at_ms, latitude, longitude)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    record.id,
    record.type,
    record.siteId,
    record.siteName,
    record.at,
    record.latitude,
    record.longitude,
  );
}

export async function getAllAttendancePunches(): Promise<
  AttendancePunchRecord[]
> {
  const db = await getDb();
  const rows = await db.getAllAsync<PunchRow>(
    `SELECT id, punch_type, site_id, site_name, at_ms, latitude, longitude
     FROM attendance_punches
     ORDER BY at_ms DESC`,
  );
  return rows.map(rowToRecord);
}
