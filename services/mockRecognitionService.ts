
import { Person, RecognitionResult, AttendanceSession } from '../types';

const DB_KEY = 'facial_recognition_db';
const ATTENDANCE_HISTORY_KEY = 'attendance_history';

const delay = (ms: number) => new Promise(res => setTimeout(res, ms));

const loadDB = (): Record<string, Omit<Person, 'name'>> => {
  try {
    const data = localStorage.getItem(DB_KEY);
    return data ? JSON.parse(data) : {};
  } catch (error) {
    console.error("Failed to load from localStorage", error);
    return {};
  }
};

const saveDB = (db: Record<string, Omit<Person, 'name'>>) => {
  try {
    localStorage.setItem(DB_KEY, JSON.stringify(db));
  } catch (error) {
    console.error("Failed to save to localStorage", error);
  }
};

const loadHistory = (): AttendanceSession[] => {
  try {
    const data = localStorage.getItem(ATTENDANCE_HISTORY_KEY);
    return data ? JSON.parse(data) : [];
  } catch (error) {
    console.error("Failed to load history from localStorage", error);
    return [];
  }
};

const saveHistory = (history: AttendanceSession[]) => {
  try {
    history.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    localStorage.setItem(ATTENDANCE_HISTORY_KEY, JSON.stringify(history));
  } catch (error) {
    console.error("Failed to save history to localStorage", error);
  }
};

class MockRecognitionService {
  private db: Record<string, Omit<Person, 'name'>>;

  constructor() {
    this.db = loadDB();
  }

  async enroll(name: string, image: string): Promise<Person> {
    await delay(1000 + Math.random() * 500);
    if (this.db[name]) {
      // For simplicity, we just add a sample. A real app might handle this differently.
      this.db[name].samples++;
    } else {
      this.db[name] = {
        samples: 1,
        addedAt: new Date().toISOString(),
      };
    }
    saveDB(this.db);
    return { name, ...this.db[name] };
  }

  async getRoster(): Promise<Person[]> {
    await delay(300);
    return Object.entries(this.db).map(([name, data]) => ({ name, ...data }));
  }

  async deletePerson(name: string): Promise<void> {
    await delay(500);
    if (!this.db[name]) {
      throw new Error("Person not found");
    }
    delete this.db[name];
    saveDB(this.db);
  }

  async recognize(image: string): Promise<RecognitionResult | null> {
    await delay(400 + Math.random() * 200);

    // Simulate face detection failure
    if (Math.random() < 0.15) {
      return null;
    }

    const roster = Object.keys(this.db);
    let recognizedName = 'unknown';
    let confidence = 0.5 + Math.random() * 0.4; // Random high confidence for unknown

    if (roster.length > 0 && Math.random() < 0.8) {
      // 80% chance to recognize someone if roster is not empty
      recognizedName = roster[Math.floor(Math.random() * roster.length)];
      confidence = 0.85 + Math.random() * 0.14; // High confidence for known person
    }

    // Generate a random bounding box
    const box = {
      x: 20 + Math.random() * 40,
      y: 20 + Math.random() * 40,
      width: 25 + Math.random() * 10,
      height: 30 + Math.random() * 10,
    };
    
    return {
      name: recognizedName,
      confidence: confidence,
      box: box,
    };
  }

  async saveAttendanceSession(sessionData: Omit<AttendanceSession, 'id' | 'date'>): Promise<void> {
    await delay(200);
    const history = loadHistory();
    const newSession: AttendanceSession = {
        ...sessionData,
        id: Date.now(),
        date: new Date().toISOString(),
    };
    history.push(newSession);
    saveHistory(history);
  }

  async getAttendanceHistory(): Promise<AttendanceSession[]> {
    await delay(300);
    return loadHistory();
  }

  async deleteAttendanceSession(sessionId: number): Promise<void> {
    await delay(300);
    let history = loadHistory();
    history = history.filter(session => session.id !== sessionId);
    saveHistory(history);
  }
}

export const mockRecognitionService = new MockRecognitionService();
