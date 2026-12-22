export interface SleepEvent {
  id: number;
  /** Minutes relative to noon (630 = 10:30 PM bedtime, 1080 = 6:00 AM wake). */
  min: number;
  /** Target temperature in °F (55–115). */
  temp: number;
}

export interface PersistedSchedule {
  bed: number;
  warm: boolean;
  events: SleepEvent[];
  days: boolean[];
  nextId: number;
}

export const BEDTIME_MIN = 630; // 10:30 PM
export const WAKE_MIN = 1080; // 6:00 AM
export const MIN_EVENT_MIN = 645; // 10:45 PM
export const MAX_EVENT_MIN = 1065; // 5:45 AM
export const STEP_MIN = 15;

export const MIN_TEMP = 55;
export const MAX_TEMP = 115;
export const MAX_EVENTS = 4;

export const DEFAULT_SCHEDULE: PersistedSchedule = {
  bed: 74,
  warm: true,
  events: [
    { id: 1, min: 705, temp: 71 }, // 11:45 PM
    { id: 2, min: 825, temp: 68 }, // 1:45 AM
    { id: 3, min: 945, temp: 74 }, // 3:45 AM
    { id: 4, min: 1055, temp: 82 }, // 5:35 AM
  ],
  days: [true, true, true, true, true, false, false], // Sun–Sat; Mon–Fri active
  nextId: 5,
};

export const DAY_NAMES = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
] as const;

export const DAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;
export const DAY_LETTER = ['S', 'M', 'T', 'W', 'T', 'F', 'S'] as const;
