/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Moon, RotateCcw, Sun } from 'lucide-react';
import {
  BEDTIME_MIN,
  DEFAULT_SCHEDULE,
  MAX_EVENTS,
  SleepEvent,
} from './types/schedule';
import {
  findFreeTime,
  loadSchedule,
  saveScheduleToStorage,
  triggerHaptic,
} from './utils/schedule';
import { EventEditorSheet } from './components/EventEditorSheet';
import { IOSHomeIndicator, IOSStatusBar } from './components/ios/IOSControls';
import { ScheduleSummary } from './components/ScheduleSummary';

interface ToastState {
  id: number;
  message: string;
  undoEvent?: SleepEvent;
}

const THEME_KEY = 'sleep-schedule-theme';

function loadInitialTheme(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const saved = window.localStorage.getItem(THEME_KEY);
    if (saved === 'dark') return true;
    if (saved === 'light') return false;
  } catch {
    // ignore
  }
  return false;
}

export default function App() {
  const initial = useMemo(() => loadSchedule(), []);

  const [isDark, setIsDark] = useState<boolean>(() => loadInitialTheme());
  const [sheetOpen, setSheetOpen] = useState<boolean>(true);
  const [bed, setBed] = useState<number>(initial.bed);
  const [warm, setWarm] = useState<boolean>(initial.warm);
  const [events, setEvents] = useState<SleepEvent[]>(initial.events);
  const [days, setDays] = useState<boolean[]>(initial.days);
  const [nextId, setNextId] = useState<number>(initial.nextId);

  // Editor draft state
  const [editingBedtime, setEditingBedtime] = useState<boolean>(false);
  const [selId, setSelId] = useState<number | null>(() =>
    initial.events.length > 0 ? initial.events[0].id : null
  );
  const [draftTime, setDraftTime] = useState<number>(() =>
    initial.events.length > 0 ? initial.events[0].min : 750
  );
  const [draftTemp, setDraftTemp] = useState<number | null>(() =>
    initial.events.length > 0 ? initial.events[0].temp : 65
  );

  // Subtle floating iOS toast / undo banner
  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  // Sync Tailwind v4 `.dark` class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      window.localStorage.setItem(THEME_KEY, isDark ? 'dark' : 'light');
    } catch {
      // ignore
    }
  }, [isDark]);

  // Auto-save schedule changes
  useEffect(() => {
    saveScheduleToStorage({ bed, warm, events, days, nextId });
  }, [bed, warm, events, days, nextId]);

  // Clean up toast timer on unmount
  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const showToast = useCallback((message: string, undoEvent?: SleepEvent) => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    setToast({ id: Date.now(), message, undoEvent });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, undoEvent ? 4000 : 1800);
  }, []);

  const selectedEvent = useMemo(
    () => (editingBedtime ? null : events.find((e) => e.id === selId) ?? null),
    [editingBedtime, events, selId]
  );

  const shownTemp = useMemo(() => {
    if (draftTemp !== null) return draftTemp;
    if (editingBedtime) return bed;
    const before = events.filter((v) => v.min < draftTime);
    return before.length > 0 ? before[before.length - 1].temp : bed;
  }, [draftTemp, editingBedtime, events, draftTime, bed]);

  const others = useMemo(
    () =>
      (editingBedtime ? events : events.filter((v) => v.id !== selId)).sort(
        (a, b) => a.min - b.min
      ),
    [editingBedtime, events, selId]
  );

  const currentDraft: SleepEvent = useMemo(
    () => ({ id: selId ?? -1, min: draftTime, temp: shownTemp }),
    [selId, draftTime, shownTemp]
  );

  const shown = useMemo(
    () =>
      editingBedtime
        ? [...events].sort((a, b) => a.min - b.min)
        : [...others, currentDraft].sort((a, b) => a.min - b.min),
    [editingBedtime, events, others, currentDraft]
  );

  const eventNumber = useMemo(() => {
    if (editingBedtime) return 0;
    const idx = shown.findIndex((e) => e.id === currentDraft.id && e.min === currentDraft.min);
    return idx >= 0 ? idx + 1 : 1;
  }, [editingBedtime, shown, currentDraft]);

  const hasChanges = useMemo(
    () =>
      editingBedtime
        ? shownTemp !== bed
        : selectedEvent !== null &&
          (selectedEvent.min !== draftTime || selectedEvent.temp !== shownTemp),
    [editingBedtime, bed, selectedEvent, draftTime, shownTemp]
  );

  const handleDraftTimeChange = useCallback((min: number) => setDraftTime(min), []);

  const handleDraftTempChange = useCallback((temp: number) => setDraftTemp(temp), []);

  const handleCurveDrag = useCallback(
    (min: number, temp: number) => {
      if (!editingBedtime) setDraftTime(min);
      setDraftTemp(temp);
    },
    [editingBedtime]
  );

  const openEditorForBedtime = useCallback(() => {
    setEditingBedtime(true);
    setSelId(null);
    setDraftTime(BEDTIME_MIN);
    setDraftTemp(bed);
    setSheetOpen(true);
  }, [bed]);

  const openEditorForEvent = useCallback((ev: SleepEvent) => {
    setEditingBedtime(false);
    setSelId(ev.id);
    setDraftTime(ev.min);
    setDraftTemp(ev.temp);
    setSheetOpen(true);
  }, []);

  const openEditorForNew = useCallback(() => {
    setEditingBedtime(false);
    setSelId(null);
    setDraftTime(findFreeTime(events));
    setDraftTemp(null);
    setSheetOpen(true);
  }, [events]);

  const handleRemoveFromList = useCallback(
    (ev: SleepEvent) => {
      setEvents((prev) => prev.filter((e) => e.id !== ev.id));
      if (selId === ev.id) {
        setSelId(null);
        setDraftTemp(null);
      }
      showToast('Event removed', ev);
    },
    [selId, showToast]
  );

  const handleDeleteEvent = useCallback(() => {
    if (!selectedEvent) return;
    const before = others.filter((e) => e.min < selectedEvent.min);
    const prev = before.length > 0 ? before[before.length - 1] : null;
    setEvents(others);
    if (prev) {
      setEditingBedtime(false);
      setSelId(prev.id);
      setDraftTime(prev.min);
      setDraftTemp(prev.temp);
    } else {
      setEditingBedtime(true);
      setSelId(null);
      setDraftTime(BEDTIME_MIN);
      setDraftTemp(bed);
    }
    showToast('Event removed', selectedEvent);
  }, [selectedEvent, others, bed, showToast]);

  const handleUndoChanges = useCallback(() => {
    if (editingBedtime) {
      setDraftTemp(bed);
    } else if (selectedEvent) {
      setDraftTime(selectedEvent.min);
      setDraftTemp(selectedEvent.temp);
    }
  }, [editingBedtime, bed, selectedEvent]);

  const handlePrimaryAction = useCallback(() => {
    if (editingBedtime) {
      if (!hasChanges) return;
      setBed(shownTemp);
      setDraftTemp(shownTemp);
      showToast(`Updated · ${shownTemp}°F`);
      return;
    }
    if (selectedEvent === null) {
      if (events.length >= MAX_EVENTS) return;
      const newEvent: SleepEvent = { id: nextId, min: draftTime, temp: shownTemp };
      const nextEvents = [...events, newEvent].sort((a, b) => a.min - b.min);
      setEvents(nextEvents);
      setSelId(newEvent.id);
      setDraftTemp(newEvent.temp);
      setNextId((n) => n + 1);
      showToast(`Added · ${shownTemp}°F`);
    } else if (hasChanges) {
      const updated: SleepEvent = { id: selectedEvent.id, min: draftTime, temp: shownTemp };
      const nextEvents = [...others, updated].sort((a, b) => a.min - b.min);
      setEvents(nextEvents);
      setDraftTemp(updated.temp);
      showToast(`Updated · ${shownTemp}°F`);
    } else {
      handleDeleteEvent();
    }
  }, [
    editingBedtime,
    selectedEvent,
    events,
    nextId,
    draftTime,
    shownTemp,
    hasChanges,
    others,
    showToast,
    handleDeleteEvent,
  ]);

  const handleUndoRemove = useCallback(
    (ev: SleepEvent) => {
      setEvents((prev) => {
        if (prev.length >= MAX_EVENTS || prev.some((e) => e.id === ev.id)) return prev;
        return [...prev, ev].sort((a, b) => a.min - b.min);
      });
      setToast(null);
      triggerHaptic(6);
    },
    []
  );

  const handleCancel = useCallback(() => {
    if (editingBedtime) {
      setDraftTemp(bed);
    } else if (selectedEvent) {
      setDraftTime(selectedEvent.min);
      setDraftTemp(selectedEvent.temp);
    } else {
      setDraftTemp(null);
    }
    setSheetOpen(false);
  }, [editingBedtime, bed, selectedEvent]);

  const handleClose = useCallback(() => {
    if (editingBedtime) {
      setDraftTemp(bed);
    } else if (selectedEvent) {
      setDraftTime(selectedEvent.min);
      setDraftTemp(selectedEvent.temp);
    }
    setSheetOpen(false);
  }, [editingBedtime, bed, selectedEvent]);

  const handleResetPrototype = useCallback(() => {
    triggerHaptic(8);
    setBed(DEFAULT_SCHEDULE.bed);
    setWarm(DEFAULT_SCHEDULE.warm);
    setEvents(DEFAULT_SCHEDULE.events);
    setDays(DEFAULT_SCHEDULE.days);
    setNextId(DEFAULT_SCHEDULE.nextId);
    setEditingBedtime(false);
    const firstDefault = DEFAULT_SCHEDULE.events[0];
    setSelId(firstDefault ? firstDefault.id : null);
    setDraftTime(firstDefault ? firstDefault.min : 750);
    setDraftTemp(firstDefault ? firstDefault.temp : 65);
    setSheetOpen(true);
    saveScheduleToStorage(DEFAULT_SCHEDULE);
    showToast('Reset to default');
  }, [showToast]);

  return (
    <div
      className="relative flex min-h-[100dvh] w-full flex-col items-center justify-center sm:px-6 sm:py-8 transition-colors duration-200"
      style={{ backgroundColor: 'var(--studio-bg)' }}
    >
      {/* Subtle Studio Controls (desktop only, ultra-clean HIG segmented pill + reset) */}
      <div className="hidden sm:fixed sm:top-5 sm:right-6 sm:z-40 sm:flex sm:items-center sm:gap-2">
        <div
          className="inline-flex items-center rounded-[10px] p-0.5 backdrop-blur-md"
          style={{
            backgroundColor: 'var(--studio-surface)',
            border: '0.5px solid var(--studio-border)',
          }}
          role="group"
          aria-label="Appearance"
        >
          <button
            type="button"
            onClick={() => setIsDark(false)}
            aria-label="Light mode"
            aria-pressed={!isDark}
            className="flex h-[32px] w-[36px] cursor-pointer items-center justify-center rounded-[8px] transition-colors"
            style={{
              backgroundColor: !isDark ? 'var(--ios-grouped-card)' : 'transparent',
              color: !isDark ? 'var(--ios-label)' : 'var(--ios-label-secondary)',
              boxShadow: !isDark ? '0 1px 3px rgba(0,0,0,0.12)' : undefined,
            }}
          >
            <Sun className="h-[15px] w-[15px]" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setIsDark(true)}
            aria-label="Dark mode"
            aria-pressed={isDark}
            className="flex h-[32px] w-[36px] cursor-pointer items-center justify-center rounded-[8px] transition-colors"
            style={{
              backgroundColor: isDark ? 'var(--ios-fill)' : 'transparent',
              color: isDark ? 'var(--ios-label)' : 'var(--ios-label-secondary)',
            }}
          >
            <Moon className="h-[15px] w-[15px]" aria-hidden="true" />
          </button>
        </div>

        <button
          type="button"
          onClick={handleResetPrototype}
          aria-label="Reset prototype"
          title="Reset prototype"
          className="flex h-[36px] w-[36px] cursor-pointer items-center justify-center rounded-[10px] backdrop-blur-md transition-opacity active:opacity-60"
          style={{
            backgroundColor: 'var(--studio-surface)',
            border: '0.5px solid var(--studio-border)',
            color: 'var(--ios-label-secondary)',
          }}
        >
          <RotateCcw className="h-[15px] w-[15px]" aria-hidden="true" />
        </button>
      </div>

      {/* Responsive iOS Viewport Frame: full-bleed on mobile, iPhone 16 Pro frame on desktop */}
      <main
        className="relative flex h-[100dvh] w-full flex-col overflow-hidden sm:h-[852px] sm:w-[393px] sm:rounded-[52px]"
        style={{
          backgroundColor: isDark ? '#000000' : '#ffffff',
          boxShadow: undefined,
        }}
      >
        {/* Outer hardware bezel ring on desktop only */}
        <div
          className="pointer-events-none hidden sm:block sm:absolute sm:inset-0 sm:z-50 sm:rounded-[52px]"
          style={{
            boxShadow: isDark
              ? 'inset 0 0 0 11px #1e1e20, inset 0 0 0 12px rgba(255,255,255,0.12), 0 32px 80px rgba(0,0,0,0.6)'
              : 'inset 0 0 0 11px #1c1c1e, inset 0 0 0 12.5px rgba(255,255,255,0.16), 0 30px 72px rgba(0,0,0,0.22)',
          }}
          aria-hidden="true"
        />

        {/* Inner screen canvas */}
        <div
          className="relative flex h-full w-full flex-col overflow-hidden sm:m-[11px] sm:h-[830px] sm:w-[371px] sm:rounded-[41px]"
          style={{
            backgroundColor: isDark ? '#000000' : '#ffffff',
          }}
        >
          {/* Desktop Status Bar */}
          <div className="hidden sm:block">
            <IOSStatusBar isDark={isDark} />
          </div>

          {/* Mobile subtle theme/reset corner controls (non-intrusive) */}
          <div className="flex items-center justify-end gap-1 px-4 pt-2 sm:hidden">
            <button
              type="button"
              onClick={() => setIsDark((d) => !d)}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              className="flex h-[36px] w-[36px] items-center justify-center rounded-full"
              style={{ color: 'var(--ios-label-secondary)' }}
            >
              {isDark ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />}
            </button>
          </div>

          {/* Stacked iOS Screen Container */}
          <div className="relative flex-1 overflow-hidden">
            {/* Underlying Parent View: Sleep Schedule Summary (scales back when sheet opens) */}
            <div
              className="ios-sheet-transition h-full w-full origin-top overflow-hidden"
              style={{
                transform: sheetOpen ? 'scale(0.925) translate3d(0, 6px, 0)' : 'scale(1) translate3d(0, 0, 0)',
                borderRadius: sheetOpen ? '18px' : '0px',
              }}
            >
              <ScheduleSummary
                bed={bed}
                warm={warm}
                events={events}
                days={days}
                isDark={isDark}
                onToggleWarm={(nextWarm) => {
                  setWarm(nextWarm);
                }}
                onToggleDay={(index) => {
                  setDays((prev) => prev.map((d, j) => (j === index ? !d : d)));
                }}
                onOpenBedtime={openEditorForBedtime}
                onOpenEvent={openEditorForEvent}
                onAddEvent={openEditorForNew}
                onRemoveEvent={handleRemoveFromList}
              />
            </div>

            {/* Presented Sheet View: Interactive Curve Editor */}
            <EventEditorSheet
              open={sheetOpen}
              bed={editingBedtime ? shownTemp : bed}
              warm={warm}
              selectedEvent={selectedEvent}
              totalEvents={events.length}
              others={others}
              shown={shown}
              activeMin={editingBedtime ? BEDTIME_MIN : draftTime}
              activeTemp={shownTemp}
              eventNumber={eventNumber}
              hasChanges={hasChanges}
              isDark={isDark}
              isBedtime={editingBedtime}
              onChangeTime={handleDraftTimeChange}
              onChangeTemp={handleDraftTempChange}
              onDragCurve={handleCurveDrag}
              onSelectOther={openEditorForEvent}
              onStartNew={openEditorForNew}
              onPrimaryAction={handlePrimaryAction}
              onUndoChanges={handleUndoChanges}
              onDeleteEvent={handleDeleteEvent}
              onCancel={handleCancel}
              onClose={handleClose}
            />

            {/* Floating iOS Toast / Undo Banner */}
            {toast && (
              <div
                key={toast.id}
                role="status"
                aria-live="polite"
                className="ios-toast-enter absolute bottom-4 left-1/2 z-40 flex h-[42px] items-center gap-3 whitespace-nowrap rounded-full px-4 text-[14px] font-medium backdrop-blur-xl"
                style={{
                  backgroundColor: isDark
                    ? 'rgba(44, 44, 46, 0.92)'
                    : 'rgba(28, 28, 30, 0.9)',
                  color: '#ffffff',
                  boxShadow: '0 8px 24px rgba(0,0,0,0.22)',
                }}
              >
                <span>{toast.message}</span>
                {toast.undoEvent && (
                  <button
                    type="button"
                    onClick={() => handleUndoRemove(toast.undoEvent!)}
                    className="cursor-pointer font-semibold transition-opacity active:opacity-60"
                    style={{ color: '#409CFF' }}
                  >
                    Undo
                  </button>
                )}
              </div>
            )}
          </div>

        </div>
      </main>
    </div>
  );
}
