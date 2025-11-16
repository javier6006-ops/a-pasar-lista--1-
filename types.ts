
export interface Person {
  name: string;
  samples: number;
  addedAt: string;
}

export interface AttendanceRecord {
  name: string;
  firstSeen: string;
}

export interface BoundingBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface RecognitionResult {
  name: string;
  confidence: number;
  box: BoundingBox;
}

export interface AttendanceSession {
  id: number; // Using timestamp for simplicity
  date: string;
  duration: number; // in minutes
  present: AttendanceRecord[];
  rosterSnapshot: Person[];
}
