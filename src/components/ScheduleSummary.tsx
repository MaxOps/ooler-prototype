import React, { useRef, useState } from 'react';
import { ChevronRight, Moon, Plus, Sunrise } from 'lucide-react';
import {
  DAY_LETTER,
  DAY_NAMES,
  MAX_EVENTS,
  SleepEvent,
} from '../types/schedule';
import {
  formatDaysSummary,
  formatTime,
  getNightDurationLabel,
  getNightPhase,
  getThermalTheme,
  triggerHaptic,
} from '../utils/schedule';
import { CurveChart } from './CurveChart';
import { IOSSwitch } from './ios/IOSControls';

interface ScheduleSummaryProps {
  bed: number;
  warm: boolean;
  events: SleepEvent[];
  days: boolean[];
  isDark: boolean;
  onToggleWarm: (nextWarm: boolean) => void;
  onToggleDay: (index: number) => void;
  onOpenBedtime: () => void;
  onOpenEvent: (ev: SleepEvent) => void;
  onAddEvent: () => void;
  onRemoveEvent: (ev: SleepEvent) => void;
}

const REVEAL_WIDTH = 80;

interface SwipeableEventRowProps {
  ev: SleepEvent;
  index: number;
  isDark: boolean;
  isOpen: boolean;
  onSetOpen: (open: boolean) => void;
  onOpenEvent: (ev: SleepEvent) => void;
  onRemoveEvent: (ev: SleepEvent) => void;
}

function SwipeableEventRow({
  ev,
  index,
  isDark,
  isOpen,
  onSetOpen,
  onOpenEvent,
  onRemoveEvent,
}: SwipeableEventRowProps) {
  const [dragOffset, setDragOffset] = useState<number | null>(null);
  const startRef = useRef<{ x: number; y: number; base: number; locked: 'x' | 'y' | null } | null>(
    null
  );
  const didSwipeRef = useRef(false);

  const evTheme = getThermalTheme(ev.temp, isDark);
  const offset = dragOffset !== null ? dragOffset : isOpen ? -REVEAL_WIDTH : 0;
  const isDragging = dragOffset !== null;

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    didSwipeRef.current = false;
    startRef.current = {
      x: e.clientX,
      y: e.clientY,
      base: isOpen ? -REVEAL_WIDTH : 0,
      locked: null,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const start = startRef.current;
    if (!start) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;

    if (!start.locked) {
      if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
      if (Math.abs(dx) > Math.abs(dy)) {
        start.locked = 'x';
        didSwipeRef.current = true;
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // ignore if capture unavailable
        }
      } else {
        start.locked = 'y';
        return;
      }
    }

    if (start.locked !== 'x') return;

    const raw = start.base + dx;
    let clamped: number;
    if (raw > 0) {
      clamped = 0;
    } else if (raw < -REVEAL_WIDTH) {
      // Subtle rubber-band resistance past revealed width
      clamped = -REVEAL_WIDTH - Math.min(28, (-REVEAL_WIDTH - raw) * 0.25);
    } else {
      clamped = raw;
    }
    setDragOffset(clamped);
  };

  const finishDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    const start = startRef.current;
    if (!start) return;
    if (start.locked === 'x' && e.currentTarget.hasPointerCapture(e.pointerId)) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    }
    if (start.locked === 'x' && dragOffset !== null) {
      const shouldOpen = dragOffset < -REVEAL_WIDTH * 0.45;
      if (shouldOpen !== isOpen) triggerHaptic(5);
      onSetOpen(shouldOpen);
    }
    startRef.current = null;
    setDragOffset(null);
  };

  const handleRowClick = () => {
    if (didSwipeRef.current) {
      didSwipeRef.current = false;
      return;
    }
    if (isOpen) {
      onSetOpen(false);
      return;
    }
    triggerHaptic(6);
    onOpenEvent(ev);
  };

  return (
    <div
      className="relative overflow-hidden"
      style={{ borderBottom: '0.5px solid var(--ios-separator)' }}
    >
      {/* Revealed Delete Action behind row */}
      <button
        type="button"
        tabIndex={isOpen ? 0 : -1}
        aria-hidden={!isOpen}
        aria-label={`Delete Event ${index + 1}`}
        onClick={() => {
          triggerHaptic(12);
          onSetOpen(false);
          onRemoveEvent(ev);
        }}
        className="absolute inset-y-0 right-0 flex cursor-pointer items-center justify-center text-[15px] font-semibold text-white transition-opacity active:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white"
        style={{
          width: Math.max(REVEAL_WIDTH, -offset),
          backgroundColor: 'var(--ios-red)',
        }}
      >
        Delete
      </button>

      {/* Sliding foreground event row */}
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
        className="relative z-10 select-none"
        style={{
          backgroundColor: 'var(--ios-grouped-card)',
          transform: `translate3d(${offset}px, 0, 0)`,
          transition: isDragging
            ? 'none'
            : 'transform 260ms cubic-bezier(0.25, 0.9, 0.3, 1)',
          touchAction: 'pan-y',
        }}
      >
        <button
          type="button"
          onClick={handleRowClick}
          className="flex min-h-[58px] w-full cursor-pointer items-center justify-between gap-2 px-4 py-2 text-left transition-colors active:bg-[var(--ios-grouped-card-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--ios-blue)]"
        >
          <div className="flex min-w-0 items-center gap-3">
            <span
              className="mx-[11px] h-[10px] w-[10px] shrink-0 rounded-full"
              style={{ backgroundColor: evTheme.stroke }}
              aria-hidden="true"
            />
            <div className="min-w-0">
              <div className="truncate text-[16px] font-medium leading-[1.25]">
                Event {index + 1}
              </div>
              <div
                className="text-[13px] tabular-nums"
                style={{ color: 'var(--ios-label-secondary)' }}
              >
                {formatTime(ev.min)} · {getNightPhase(ev.min)}
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <span
              className="text-[18px] font-semibold tabular-nums"
              style={{ color: evTheme.text }}
            >
              {ev.temp}°
            </span>
            <ChevronRight
              className="h-[18px] w-[18px]"
              style={{ color: 'var(--ios-label-tertiary)' }}
              aria-hidden="true"
            />
          </div>
        </button>
      </div>
    </div>
  );
}

export function ScheduleSummary({
  bed,
  warm,
  events,
  days,
  isDark,
  onToggleWarm,
  onToggleDay,
  onOpenBedtime,
  onOpenEvent,
  onAddEvent,
  onRemoveEvent,
}: ScheduleSummaryProps) {
  const [openSwipeId, setOpenSwipeId] = useState<number | null>(null);
  const canAdd = events.length < MAX_EVENTS;
  const daysSummary = formatDaysSummary(days);
  const bedTheme = getThermalTheme(bed, isDark);

  return (
    <div
      className="flex h-full flex-col overflow-hidden"
      style={{ backgroundColor: 'var(--ios-grouped-bg)', color: 'var(--ios-label)' }}
    >
      {/* Scrollable Inset Grouped Content */}
      <div className="ios-scroll flex-1 overflow-y-auto px-4 pb-safe pt-3">
        {/* Native iOS Large Title Navigation Header */}
        <header className="px-1 pb-4 pt-1">
          <h1
            className="text-[24px] font-bold leading-[1.12] tracking-[-0.03em]"
            style={{
              fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", sans-serif',
            }}
          >
            Sleep Schedule
          </h1>
          <p
            className="mt-1 flex items-center gap-1.5 text-[14px] tabular-nums"
            style={{ color: 'var(--ios-label-secondary)' }}
          >
            <span>10:30 PM – 6:00 AM</span>
            <span aria-hidden="true">·</span>
            <span>{getNightDurationLabel()}</span>
            <span aria-hidden="true">·</span>
            <span>{events.length === 0 ? 'Steady' : `${events.length} ${events.length === 1 ? 'change' : 'changes'}`}</span>
          </p>
        </header>

        {/* Overnight Curve Preview Card (tap to open editor) */}
        <section aria-label="Overnight curve preview" className="mb-5 -mx-4">
          <button
            type="button"
            onClick={() => {
              triggerHaptic(6);
              if (events.length > 0) {
                onOpenEvent(events[0]);
              } else {
                onAddEvent();
              }
            }}
            className="block w-full cursor-pointer overflow-hidden rounded-[16px] pt-3 pb-1 text-left transition-transform duration-150 active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ios-blue)]"
            style={{ backgroundColor: 'var(--ios-grouped-card)' }}
          >
            <div className="flex items-center justify-between px-4 pb-1">
              <span
                className="text-[13px] font-semibold"
                style={{ color: 'var(--ios-label-secondary)' }}
              >
                Temperature curve
              </span>
              <span
                className="inline-flex items-center gap-0.5 text-[13px] font-medium"
                style={{ color: 'var(--ios-blue)' }}
              >
                {events.length > 0 ? 'Edit' : 'Customize'}
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            </div>
            <CurveChart
              bed={bed}
              shown={events}
              activeId={null}
              activeMin={events[0]?.min ?? 750}
              activeTemp={events[0]?.temp ?? bed}
              warmWake={warm}
              isDark={isDark}
              compact
            />
          </button>
        </section>

        {/* Temperature Stages — Native iOS Inset Grouped List */}
        <section aria-label="Temperature stages" className="mb-5 -mx-4">
          <div className="mb-1.5 flex items-baseline justify-between px-4">
            <h2
              className="text-[13px] font-normal"
              style={{ color: 'var(--ios-label-secondary)' }}
            >
              Stages
            </h2>
            <span
              className="text-[12px] tabular-nums"
              style={{ color: 'var(--ios-label-tertiary)' }}
            >
              {events.length} of {MAX_EVENTS} events
            </span>
          </div>

          <div
            className="overflow-hidden rounded-[14px]"
            style={{ backgroundColor: 'var(--ios-grouped-card)' }}
          >
            {/* Bedtime Baseline Row (opens editor sheet matching event rows) */}
            <button
              type="button"
              onClick={() => {
                triggerHaptic(6);
                onOpenBedtime();
              }}
              className="flex min-h-[60px] w-full cursor-pointer items-center justify-between gap-3 px-4 py-2 text-left transition-colors active:bg-[var(--ios-grouped-card-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--ios-blue)]"
              style={{ borderBottom: '0.5px solid var(--ios-separator)' }}
            >
              <div className="flex min-w-0 items-center gap-3">
                <div
                  className="flex h-[32px] w-[32px] shrink-0 items-center justify-center rounded-[8px]"
                  style={{ backgroundColor: bedTheme.soft, color: bedTheme.text }}
                  aria-hidden="true"
                >
                  <Moon className="h-[17px] w-[17px]" strokeWidth={2.1} />
                </div>
                <div className="min-w-0">
                  <div className="text-[16px] font-medium leading-[1.25]">Bedtime</div>
                  <div
                    className="text-[13px] tabular-nums"
                    style={{ color: 'var(--ios-label-secondary)' }}
                  >
                    10:30 PM · {bedTheme.label}
                  </div>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                <span
                  className="text-[18px] font-semibold tabular-nums"
                  style={{ color: bedTheme.text }}
                >
                  {bed}°
                </span>
                <ChevronRight
                  className="h-[18px] w-[18px]"
                  style={{ color: 'var(--ios-label-tertiary)' }}
                  aria-hidden="true"
                />
              </div>
            </button>

            {/* Intermediate Events (swipe left to reveal Delete) */}
            {events.map((ev, idx) => (
              <SwipeableEventRow
                key={ev.id}
                ev={ev}
                index={idx}
                isDark={isDark}
                isOpen={openSwipeId === ev.id}
                onSetOpen={(open) => setOpenSwipeId(open ? ev.id : null)}
                onOpenEvent={onOpenEvent}
                onRemoveEvent={onRemoveEvent}
              />
            ))}

            {/* Add Event Row */}
            {canAdd && (
              <button
                type="button"
                onClick={() => {
                  triggerHaptic(6);
                  onAddEvent();
                }}
                className="flex min-h-[52px] w-full cursor-pointer items-center gap-3 px-4 text-left transition-colors active:bg-[var(--ios-grouped-card-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--ios-blue)]"
                style={{
                  color: 'var(--ios-blue)',
                  borderBottom: '0.5px solid var(--ios-separator)',
                }}
              >
                <div
                  className="flex h-[28px] w-[28px] mx-[2px] shrink-0 items-center justify-center rounded-full"
                  style={{ backgroundColor: 'rgba(0, 122, 255, 0.12)' }}
                  aria-hidden="true"
                >
                  <Plus className="h-[16px] w-[16px]" strokeWidth={2.5} />
                </div>
                <span className="text-[16px] font-medium">Add Event</span>
              </button>
            )}

            {/* Wake Row with native UISwitch */}
            <div className="flex min-h-[60px] items-center justify-between gap-3 px-4 py-2">
              <div className="flex min-w-0 items-center gap-3">
                <div
                  className="flex h-[32px] w-[32px] shrink-0 items-center justify-center rounded-[8px]"
                  style={{
                    backgroundColor: warm
                      ? isDark
                        ? 'rgba(255,159,10,0.2)'
                        : 'rgba(255,149,0,0.14)'
                      : 'var(--ios-fill-secondary)',
                    color: warm ? 'var(--ios-orange)' : 'var(--ios-label-secondary)',
                  }}
                  aria-hidden="true"
                >
                  <Sunrise className="h-[17px] w-[17px]" strokeWidth={2.1} />
                </div>
                <div className="min-w-0">
                  <div className="text-[16px] font-medium leading-[1.25]">Warm Awake</div>
                  <div
                    className="text-[13px] tabular-nums"
                    style={{ color: 'var(--ios-label-secondary)' }}
                  >
                    6:00 AM · {warm ? 'Gentle warm-up' : 'Turns off'}
                  </div>
                </div>
              </div>

              <IOSSwitch
                checked={warm}
                onChange={onToggleWarm}
                ariaLabel="Toggle Warm Awake at 6:00 AM"
              />
            </div>
          </div>
        </section>

        {/* Active Nights — Inset Grouped Card */}
        <section aria-label="Active nights" className="mb-2 -mx-4">
          <div className="mb-1.5 flex items-baseline justify-between px-4">
            <h2
              className="text-[13px] font-normal"
              style={{ color: 'var(--ios-label-secondary)' }}
            >
              Active nights
            </h2>
            <span
              className="text-[13px] font-medium"
              style={{ color: 'var(--ios-label-secondary)' }}
            >
              {daysSummary}
            </span>
          </div>

          <div
            className="flex items-center justify-center gap-1 rounded-[14px] px-2 py-2"
            style={{ backgroundColor: 'var(--ios-grouped-card)' }}
          >
            {days.map((on, i) => (
              <button
                key={DAY_NAMES[i]}
                type="button"
                aria-label={DAY_NAMES[i]}
                aria-pressed={on}
                onClick={() => {
                  triggerHaptic(5);
                  onToggleDay(i);
                }}
                className="group flex h-[44px] flex-1 max-w-[44px] cursor-pointer items-center justify-center rounded-full focus-visible:outline-none"
              >
                <span
                  className="flex h-[36px] w-[36px] items-center justify-center rounded-full text-[15px] font-semibold transition-all duration-150 group-active:scale-95 group-focus-visible:ring-2 group-focus-visible:ring-[var(--ios-blue)] group-focus-visible:ring-offset-2 group-focus-visible:ring-offset-[var(--ios-grouped-card)]"
                  style={
                    on
                      ? isDark
                        ? {
                            fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", sans-serif',
                            backgroundColor: 'rgba(255, 255, 255, 0.76)',
                            backgroundImage:
                              'linear-gradient(180deg, rgba(255, 255, 255, 0.35) 0%, rgba(255, 255, 255, 0.0) 60%)',
                            color: '#1c1c1e',
                            border: '0.5px solid rgba(255, 255, 255, 0.5)',
                            boxShadow:
                              'inset 0 1px 0.5px rgba(255, 255, 255, 0.7), 0 2px 6px rgba(0, 0, 0, 0.28)',
                            backdropFilter: 'blur(16px) saturate(180%)',
                            WebkitBackdropFilter: 'blur(16px) saturate(180%)',
                          }
                        : {
                            fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", sans-serif',
                            backgroundColor: 'rgba(28, 28, 32, 0.70)',
                            backgroundImage:
                              'linear-gradient(180deg, rgba(255, 255, 255, 0.20) 0%, rgba(255, 255, 255, 0.0) 52%, rgba(0, 0, 0, 0.06) 100%)',
                            color: '#ffffff',
                            border: '0.5px solid rgba(255, 255, 255, 0.32)',
                            boxShadow:
                              'inset 0 1px 0.5px rgba(255, 255, 255, 0.42), inset 0 -1px 1px rgba(0, 0, 0, 0.12), 0 2px 6px rgba(0, 0, 0, 0.14)',
                            backdropFilter: 'blur(16px) saturate(180%)',
                            WebkitBackdropFilter: 'blur(16px) saturate(180%)',
                          }
                      : isDark
                        ? {
                            fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", sans-serif',
                            backgroundColor: 'rgba(255, 255, 255, 0.08)',
                            backgroundImage:
                              'linear-gradient(180deg, rgba(255, 255, 255, 0.14) 0%, rgba(255, 255, 255, 0.02) 100%)',
                            color: 'var(--ios-label-secondary)',
                            border: '0.5px solid rgba(255, 255, 255, 0.14)',
                            boxShadow: 'inset 0 1px 0.5px rgba(255, 255, 255, 0.18)',
                            backdropFilter: 'blur(12px) saturate(160%)',
                            WebkitBackdropFilter: 'blur(12px) saturate(160%)',
                          }
                        : {
                            fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", sans-serif',
                            backgroundColor: 'rgba(120, 120, 128, 0.08)',
                            backgroundImage:
                              'linear-gradient(180deg, rgba(255, 255, 255, 0.72) 0%, rgba(255, 255, 255, 0.24) 100%)',
                            color: 'var(--ios-label-secondary)',
                            border: '0.5px solid rgba(60, 60, 67, 0.12)',
                            boxShadow:
                              'inset 0 1px 0.5px rgba(255, 255, 255, 0.9), 0 1px 2px rgba(0, 0, 0, 0.04)',
                            backdropFilter: 'blur(12px) saturate(160%)',
                            WebkitBackdropFilter: 'blur(12px) saturate(160%)',
                          }
                  }
                >
                  {DAY_LETTER[i]}
                </span>
              </button>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
