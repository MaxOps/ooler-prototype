import React from 'react';
import { Check, ChevronRight, Moon, Plus, Sunrise, Trash2 } from 'lucide-react';
import {
  DAY_LETTER,
  DAY_NAMES,
  MAX_EVENTS,
  MAX_TEMP,
  MIN_TEMP,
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
import { IOSStepper, IOSSwitch } from './ios/IOSControls';

interface ScheduleSummaryProps {
  bed: number;
  warm: boolean;
  events: SleepEvent[];
  days: boolean[];
  saved: boolean;
  isDark: boolean;
  onBedChange: (nextBed: number) => void;
  onToggleWarm: (nextWarm: boolean) => void;
  onToggleDay: (index: number) => void;
  onOpenEvent: (ev: SleepEvent) => void;
  onAddEvent: () => void;
  onRemoveEvent: (ev: SleepEvent) => void;
  onSave: () => void;
}

export function ScheduleSummary({
  bed,
  warm,
  events,
  days,
  saved,
  isDark,
  onBedChange,
  onToggleWarm,
  onToggleDay,
  onOpenEvent,
  onAddEvent,
  onRemoveEvent,
  onSave,
}: ScheduleSummaryProps) {
  const canAdd = events.length < MAX_EVENTS;
  const daysSummary = formatDaysSummary(days);
  const bedTheme = getThermalTheme(bed, isDark);

  return (
    <div
      className="flex h-full flex-col overflow-hidden"
      style={{ backgroundColor: 'var(--ios-grouped-bg)', color: 'var(--ios-label)' }}
    >
      {/* Scrollable Inset Grouped Content */}
      <div className="ios-scroll flex-1 overflow-y-auto px-4 pb-6 pt-3">
        {/* Native iOS Large Title Navigation Header */}
        <header className="px-1 pb-4 pt-1">
          <h1 className="text-[32px] font-bold leading-[1.12] tracking-[-0.03em]">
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
        <section aria-label="Overnight curve preview" className="mb-5">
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
        <section aria-label="Temperature stages" className="mb-5">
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
            {/* Bedtime Baseline Row with native UIStepper */}
            <div
              className="flex min-h-[60px] items-center justify-between gap-3 px-4 py-2"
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

              <div className="flex shrink-0 items-center gap-2.5">
                <span
                  className="min-w-[40px] text-right text-[18px] font-semibold tabular-nums"
                  style={{ color: 'var(--ios-label)' }}
                >
                  {bed}°
                </span>
                <IOSStepper
                  value={bed}
                  min={MIN_TEMP}
                  max={MAX_TEMP}
                  onDecrement={() => onBedChange(Math.max(MIN_TEMP, bed - 1))}
                  onIncrement={() => onBedChange(Math.min(MAX_TEMP, bed + 1))}
                  decrementLabel="Lower bedtime temperature"
                  incrementLabel="Raise bedtime temperature"
                />
              </div>
            </div>

            {/* Intermediate Events */}
            {events.map((ev, idx) => {
              const evTheme = getThermalTheme(ev.temp, isDark);
              return (
                <div
                  key={ev.id}
                  className="flex min-h-[58px] items-center justify-between transition-colors active:bg-[var(--ios-grouped-card-hover)]"
                  style={{ borderBottom: '0.5px solid var(--ios-separator)' }}
                >
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic(6);
                      onOpenEvent(ev);
                    }}
                    className="flex flex-1 min-w-0 cursor-pointer items-center justify-between gap-2 py-2 pl-4 pr-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--ios-blue)]"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className="h-[10px] w-[10px] shrink-0 rounded-full mx-[11px]"
                        style={{ backgroundColor: evTheme.stroke }}
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <div className="truncate text-[16px] font-medium leading-[1.25]">
                          Event {idx + 1}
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

                  {/* Accessible quick delete icon button */}
                  <button
                    type="button"
                    aria-label={`Remove Event ${idx + 1}`}
                    onClick={() => {
                      triggerHaptic(10);
                      onRemoveEvent(ev);
                    }}
                    className="flex h-[44px] w-[44px] shrink-0 cursor-pointer items-center justify-center rounded-full pr-1 transition-colors hover:bg-[var(--ios-fill-tertiary)] active:bg-[var(--ios-fill)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ios-red)]"
                    style={{ color: 'var(--ios-label-tertiary)' }}
                  >
                    <Trash2 className="h-[15px] w-[15px]" aria-hidden="true" />
                  </button>
                </div>
              );
            })}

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
        <section aria-label="Active nights" className="mb-2">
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
            className="flex items-center justify-between rounded-[14px] px-3 py-3"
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
                className="flex h-[44px] w-[44px] cursor-pointer items-center justify-center rounded-full text-[15px] font-semibold transition-all duration-150 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ios-blue)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--ios-grouped-card)]"
                style={{
                  backgroundColor: on ? 'var(--ios-blue)' : 'var(--ios-fill-secondary)',
                  color: on ? '#ffffff' : 'var(--ios-label-secondary)',
                }}
              >
                {DAY_LETTER[i]}
              </button>
            ))}
          </div>
        </section>
      </div>

      {/* Pinned Primary Action CTA (matches HIG bottom thumb zone) */}
      <div
        className="shrink-0 px-4 pt-2 pb-safe"
        style={{
          background:
            'linear-gradient(to top, var(--ios-grouped-bg) 78%, transparent 100%)',
        }}
      >
        <button
          type="button"
          onClick={() => {
            triggerHaptic(10);
            onSave();
          }}
          className="flex h-[50px] w-full cursor-pointer items-center justify-center gap-2 rounded-[14px] text-[17px] font-semibold tracking-[-0.01em] transition-all duration-150 active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ios-blue)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--ios-grouped-bg)]"
          style={{
            backgroundColor: saved ? 'var(--ios-fill)' : 'var(--ios-blue)',
            color: saved ? 'var(--ios-label)' : '#ffffff',
          }}
        >
          {saved ? (
            <>
              <Check className="h-[18px] w-[18px]" strokeWidth={2.5} aria-hidden="true" />
              <span>Schedule Saved</span>
            </>
          ) : (
            <span>Save Schedule</span>
          )}
        </button>
      </div>
    </div>
  );
}
