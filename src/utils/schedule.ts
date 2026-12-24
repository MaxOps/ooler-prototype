import {
  BEDTIME_MIN,
  DAY_SHORT,
  DEFAULT_SCHEDULE,
  MAX_EVENT_MIN,
  MAX_TEMP,
  MIN_EVENT_MIN,
  MIN_TEMP,
  PersistedSchedule,
  SleepEvent,
  STEP_MIN,
  WAKE_MIN,
} from '../types/schedule';

const STORAGE_KEY = 'sleep-schedule-ios-prototype-v1';

/** Format minutes offset (where 630 = 10:30 PM, 1080 = 6:00 AM) as "12:30 AM". */
export function formatTime(m: number, uppercase = true): string {
  const total = ((m + 720) % 1440 + 1440) % 1440;
  const h = Math.floor(total / 60);
  const mins = String(total % 60).padStart(2, '0');
  const h12 = h % 12 || 12;
  const suffix = h < 12 ? (uppercase ? ' AM' : 'am') : uppercase ? ' PM' : 'pm';
  return `${h12}:${mins}${suffix}`;
}

/** Compact time without AM/PM when context makes it obvious (e.g. "10:30", "6:00"). */
export function formatTimeCompact(m: number): string {
  const total = ((m + 720) % 1440 + 1440) % 1440;
  const h = Math.floor(total / 60);
  const mins = String(total % 60).padStart(2, '0');
  const h12 = h % 12 || 12;
  return `${h12}:${mins}`;
}

/** Human-friendly night phase description for an event time. */
export function getNightPhase(m: number): string {
  const progress = (m - BEDTIME_MIN) / (WAKE_MIN - BEDTIME_MIN);
  if (progress < 0.22) return 'Wind down';
  if (progress < 0.52) return 'Deep sleep';
  if (progress < 0.78) return 'Late night';
  return 'Pre-wake';
}

/** Duration string between bedtime and wake. */
export function getNightDurationLabel(): string {
  const diff = WAKE_MIN - BEDTIME_MIN;
  const hours = Math.floor(diff / 60);
  const mins = diff % 60;
  return mins === 0 ? `${hours}h` : `${hours}h ${mins}m`;
}

/** Format active nights matching Apple Clock / Sleep schedule conventions. */
export function formatDaysSummary(days: boolean[]): string {
  const count = days.filter(Boolean).length;
  if (count === 0) return 'Never';
  if (count === 7) return 'Every night';
  // Note: index 0 = Sun, 1..5 = Mon..Fri, 6 = Sat
  // Wait: match original prototype days array: [true, true, true, true, true, false, false]
  const isSunToThu =
    days[0] && days[1] && days[2] && days[3] && days[4] && !days[5] && !days[6];
  const isMonToFri =
    !days[0] && days[1] && days[2] && days[3] && days[4] && days[5] && !days[6];
  const isWeekends =
    days[0] && !days[1] && !days[2] && !days[3] && !days[4] && !days[5] && days[6];
  const isFriSat =
    !days[0] && !days[1] && !days[2] && !days[3] && !days[4] && days[5] && days[6];

  if (isSunToThu) return 'Sun–Thu nights';
  if (isMonToFri) return 'Weeknights';
  if (isWeekends) return 'Weekends';
  if (isFriSat) return 'Fri–Sat nights';

  return days
    .map((on, i) => (on ? DAY_SHORT[i] : null))
    .filter(Boolean)
    .join(', ');
}

/** Find the first available 15-min slot prioritizing balanced spacing. */
export function findFreeTime(events: SleepEvent[]): number {
  const taken = new Set(events.map((v) => v.min));
  
  // If there are events, find the last event time
  if (events.length > 0) {
    const lastEventTime = Math.max(...events.map(v => v.min));
    const timeToWake = WAKE_MIN - lastEventTime;
    
    // If there's at least 1 hour between last event and wake time
    if (timeToWake >= 60) {
      // Return last event time + 1 hour
      return lastEventTime + 60;
    } else {
      // Less than 1 hour between last event and wake time, use bedtime + 1 hour
      return BEDTIME_MIN + 60;
    }
  }
  
  // If no events, use the original logic
  const preferred = [750, 840, 930, 1020];
  for (const m of preferred) {
    if (!taken.has(m)) return m;
  }
  for (let m = MIN_EVENT_MIN; m <= MAX_EVENT_MIN; m += STEP_MIN) {
    if (!taken.has(m)) return m;
  }
  return 750;
}

/** Find nearest valid unoccupied time when dragging or scrubbing. */
export function snapToFreeTime(
  targetMin: number,
  others: SleepEvent[],
  direction: -1 | 0 | 1 = 0
): number | null {
  const clamped = Math.min(
    MAX_EVENT_MIN,
    Math.max(MIN_EVENT_MIN, Math.round(targetMin / STEP_MIN) * STEP_MIN)
  );
  const taken = new Set(others.map((v) => v.min));
  if (!taken.has(clamped)) return clamped;

  // Step outward in the drag/key direction if supplied, otherwise find closest free slot
  if (direction !== 0) {
    for (
      let m = clamped + direction * STEP_MIN;
      m >= MIN_EVENT_MIN && m <= MAX_EVENT_MIN;
      m += direction * STEP_MIN
    ) {
      if (!taken.has(m)) return m;
    }
    return null;
  }

  for (let offset = STEP_MIN; offset <= 420; offset += STEP_MIN) {
    if (clamped + offset <= MAX_EVENT_MIN && !taken.has(clamped + offset)) {
      return clamped + offset;
    }
    if (clamped - offset >= MIN_EVENT_MIN && !taken.has(clamped - offset)) {
      return clamped - offset;
    }
  }
  return null;
}

export interface ThermalTheme {
  stroke: string;
  fillTop: string;
  label: string;
  text: string;
  /** Subtle tinted background for badges/accents */
  soft: string;
}

/** Semantic iOS HIG thermal color mapping for bed temperatures (55°F–115°F). */
export function getThermalTheme(temp: number, isDark = false): ThermalTheme {
  if (temp <= 65) {
    return {
      stroke: isDark ? '#5E5CE6' : '#5856D6',
      fillTop: isDark ? 'rgba(94, 92, 230, 0.38)' : 'rgba(88, 86, 214, 0.28)',
      label: 'Deep Cool',
      text: isDark ? '#7D7AFF' : '#4B49C6',
      soft: isDark ? 'rgba(94, 92, 230, 0.18)' : 'rgba(88, 86, 214, 0.1)',
    };
  }
  if (temp <= 71) {
    return {
      stroke: isDark ? '#0A84FF' : '#007AFF',
      fillTop: isDark ? 'rgba(10, 132, 255, 0.36)' : 'rgba(0, 122, 255, 0.24)',
      label: 'Cool',
      text: isDark ? '#409CFF' : '#0066D6',
      soft: isDark ? 'rgba(10, 132, 255, 0.18)' : 'rgba(0, 122, 255, 0.1)',
    };
  }
  if (temp <= 77) {
    return {
      stroke: isDark ? '#64D2FF' : '#0071A4',
      fillTop: isDark ? 'rgba(100, 210, 255, 0.30)' : 'rgba(50, 173, 230, 0.24)',
      label: 'Balanced',
      text: isDark ? '#64D2FF' : '#006694',
      soft: isDark ? 'rgba(100, 210, 255, 0.16)' : 'rgba(50, 173, 230, 0.12)',
    };
  }
  if (temp <= 88) {
    return {
      stroke: isDark ? '#FF9F0A' : '#FF9500',
      fillTop: isDark ? 'rgba(255, 159, 10, 0.36)' : 'rgba(255, 149, 0, 0.26)',
      label: 'Warm',
      text: isDark ? '#FFB340' : '#C96F00',
      soft: isDark ? 'rgba(255, 159, 10, 0.18)' : 'rgba(255, 149, 0, 0.12)',
    };
  }
  return {
    stroke: isDark ? '#FF6961' : '#FF3B30',
    fillTop: isDark ? 'rgba(255, 69, 58, 0.38)' : 'rgba(255, 59, 48, 0.25)',
    label: 'High Heat',
    text: isDark ? '#FF6961' : '#D72B21',
    soft: isDark ? 'rgba(255, 69, 58, 0.18)' : 'rgba(255, 59, 48, 0.1)',
  };
}

export interface CurveGeometry {
  width: number;
  height: number;
  padX: number;
  lo: number;
  hi: number;
  line: string;
  area: string;
  shadeArea: string;
  selX: number;
  selY: number;
  bedY: number;
  yForTemp: (t: number) => number;
  tempForY: (y: number) => number;
  xForMin: (m: number) => number;
  minForX: (x: number) => number;
  eventCoords: Array<{ id: number | null; min: number; temp: number; x: number; y: number }>;
  gridTemps: Array<{ temp: number; y: number }>;
}

export function buildCurveGeometry(params: {
  width: number;
  height: number;
  padX: number;
  padTop: number;
  padBottom: number;
  bed: number;
  shown: SleepEvent[];
  activeId: number | null;
  activeMin: number;
  warmWake: boolean;
}): CurveGeometry {
  const { width, height, padX, padTop, padBottom, bed, shown, activeId, activeMin, warmWake } =
    params;
  const usableW = width - padX * 2;
  const usableH = height - padTop - padBottom;

  const xForMin = (m: number) => padX + ((m - BEDTIME_MIN) / (WAKE_MIN - BEDTIME_MIN)) * usableW;
  const minForX = (x: number) => BEDTIME_MIN + ((x - padX) / usableW) * (WAKE_MIN - BEDTIME_MIN);

  const allTemps = [bed, ...shown.map((e) => e.temp)];
  const minVal = Math.min(...allTemps);
  const maxVal = Math.max(...allTemps);
  const span = Math.max(12, maxVal - minVal + 8);
  const mid = (minVal + maxVal) / 2;
  const lo = Math.max(MIN_TEMP - 4, Math.floor(mid - span / 2));
  const hi = Math.min(MAX_TEMP + 4, Math.ceil(mid + span / 2));

  const yForTemp = (t: number) => padTop + usableH - ((t - lo) / (hi - lo)) * usableH;
  const tempForY = (y: number) =>
    Math.min(
      MAX_TEMP,
      Math.max(MIN_TEMP, Math.round(lo + ((padTop + usableH - y) / usableH) * (hi - lo)))
    );

  const bedY = yForTemp(bed);
  const pts: Array<[number, number]> = [
    [0, bedY],
    [padX, bedY],
    ...shown.map((e) => [xForMin(e.min), yForTemp(e.temp)] as [number, number]),
  ];
  const lastTemp = shown.length ? shown[shown.length - 1].temp : bed;
  const endTemp = warmWake ? Math.min(MAX_TEMP, Math.max(lastTemp, 78)) : lastTemp;
  pts.push([width, warmWake ? yForTemp(endTemp) : pts[pts.length - 1][1]]);

  const seg = (fromIdx: number) => {
    let d = '';
    for (let k = fromIdx + 1; k < pts.length; k++) {
      const a = pts[k - 1];
      const b = pts[k];
      const midX = (a[0] + b[0]) / 2;
      d += ` C${midX.toFixed(1)} ${a[1].toFixed(1)} ${midX.toFixed(1)} ${b[1].toFixed(1)} ${b[0].toFixed(1)} ${b[1].toFixed(1)}`;
    }
    return d;
  };

  const line = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}${seg(0)}`;
  const area = `${line} L${width} ${height} L0 ${height} Z`;

  const ciRaw = pts.findIndex((q, n) => n > 1 && Math.abs(q[0] - xForMin(activeMin)) < 0.5);
  const ci = ciRaw >= 0 ? ciRaw : Math.min(2, pts.length - 1);
  const selPt = pts[ci];
  const shadeArea = `M${selPt[0].toFixed(1)} ${selPt[1].toFixed(1)}${seg(ci)} L${width} ${height} L${selPt[0].toFixed(1)} ${height} Z`;

  const eventCoords = shown.map((e) => ({
    id: e.id === activeId ? activeId : e.id,
    min: e.min,
    temp: e.temp,
    x: xForMin(e.min),
    y: yForTemp(e.temp),
  }));

  // 2–3 calm horizontal gridline values snapped to multiples of 5
  const step = hi - lo > 32 ? 10 : 5;
  const gridTemps: Array<{ temp: number; y: number }> = [];
  const startG = Math.ceil((lo + 2) / step) * step;
  for (let t = startG; t <= hi - 2; t += step) {
    gridTemps.push({ temp: t, y: yForTemp(t) });
  }

  return {
    width,
    height,
    padX,
    lo,
    hi,
    line,
    area,
    shadeArea,
    selX: selPt[0],
    selY: selPt[1],
    bedY,
    yForTemp,
    tempForY,
    xForMin,
    minForX,
    eventCoords,
    gridTemps,
  };
}

export function triggerHaptic(duration = 6): void {
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(duration);
    } catch {
      // Ignore if blocked by browser policy
    }
  }
}

export function loadSchedule(): PersistedSchedule {
  if (typeof window === 'undefined') return DEFAULT_SCHEDULE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SCHEDULE;
    const parsed = JSON.parse(raw) as Partial<PersistedSchedule>;
    if (
      typeof parsed.bed !== 'number' ||
      typeof parsed.warm !== 'boolean' ||
      !Array.isArray(parsed.events) ||
      !Array.isArray(parsed.days) ||
      parsed.days.length !== 7
    ) {
      return DEFAULT_SCHEDULE;
    }
    return {
      bed: Math.min(MAX_TEMP, Math.max(MIN_TEMP, parsed.bed)),
      warm: parsed.warm,
      events: parsed.events.slice(0, 4).filter(
        (e) =>
          e &&
          typeof e.id === 'number' &&
          typeof e.min === 'number' &&
          typeof e.temp === 'number'
      ),
      days: parsed.days.map(Boolean),
      nextId: typeof parsed.nextId === 'number' ? parsed.nextId : 1,
    };
  } catch {
    return DEFAULT_SCHEDULE;
  }
}

export function saveScheduleToStorage(data: PersistedSchedule): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors
  }
}
