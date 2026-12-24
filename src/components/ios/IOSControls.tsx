import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Check, Undo2, X } from 'lucide-react';
import {
  BEDTIME_MIN,
  MAX_EVENT_MIN,
  MAX_TEMP,
  MIN_EVENT_MIN,
  MIN_TEMP,
  SleepEvent,
  STEP_MIN,
  WAKE_MIN,
} from '../../types/schedule';
import {
  formatTime,
  formatTimeCompact,
  getThermalTheme,
  triggerHaptic,
} from '../../utils/schedule';

/* ──────────────────────────────────────────────────────────
   iOS Status Bar & Home Indicator (Desktop Device Frame Only)
   ────────────────────────────────────────────────────────── */
export function IOSStatusBar({ isDark }: { isDark: boolean }) {
  const fg = isDark ? '#ffffff' : '#000000';
  return (
    <div
      className="relative flex h-[50px] shrink-0 select-none items-center justify-between px-7 pt-2"
      style={{ color: fg }}
      aria-hidden="true"
    >
      <span className="text-[15px] font-semibold tracking-[-0.02em] tabular-nums">
        9:41
      </span>
      <div className="flex items-center gap-[6px]">
        {/* Cellular signal */}
        <svg width="17" height="12" viewBox="0 0 17 12" fill={fg}>
          <rect x="0" y="7.5" width="3" height="4.5" rx="0.9" />
          <rect x="4.5" y="5" width="3" height="7" rx="0.9" />
          <rect x="9" y="2.5" width="3" height="9.5" rx="0.9" />
          <rect x="13.5" y="0" width="3" height="12" rx="0.9" />
        </svg>
        {/* Wi-Fi */}
        <svg width="15" height="11" viewBox="0 0 16 12" fill={fg}>
          <path d="M8 9.2a1.4 1.4 0 1 1 0 2.8 1.4 1.4 0 0 1 0-2.8Zm0-3.2c1.9 0 3.6.76 4.86 2l-1.36 1.38a4.96 4.96 0 0 0-7 0L3.14 8A6.84 6.84 0 0 1 8 6Zm0-3.3c2.8 0 5.34 1.13 7.2 2.96l-1.38 1.38A8.35 8.35 0 0 0 8 4.65c-2.26 0-4.3.9-5.82 2.39L.8 5.66A10.17 10.17 0 0 1 8 2.7Z" />
        </svg>
        {/* Battery */}
        <div className="flex items-center">
          <div
            className="flex h-[12px] w-[24px] items-center rounded-[3.5px] p-[1.5px]"
            style={{ border: `1px solid ${isDark ? 'rgba(255,255,255,0.4)' : 'rgba(0,0,0,0.35)'}` }}
          >
            <div className="h-full w-full rounded-[1.5px]" style={{ backgroundColor: fg }} />
          </div>
          <div
            className="ml-[1px] h-[4.5px] w-[1.6px] rounded-r-full"
            style={{ backgroundColor: isDark ? 'rgba(255,255,255,0.4)' : 'rgba(0,0,0,0.35)' }}
          />
        </div>
      </div>
    </div>
  );
}

export function IOSHomeIndicator({ isDark }: { isDark: boolean }) {
  return (
    <div
      className="flex h-[22px] shrink-0 items-end justify-center pb-[7px]"
      aria-hidden="true"
    >
      <div
        className="h-[5px] w-[134px] rounded-full"
        style={{ backgroundColor: isDark ? 'rgba(255,255,255,0.9)' : 'rgba(0,0,0,0.88)' }}
      />
    </div>
  );
}

/* ──────────────────────────────────────────────────────────
   Native iOS UISwitch (51 × 31px)
   ────────────────────────────────────────────────────────── */
interface IOSSwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  ariaLabel: string;
}

export function IOSSwitch({ checked, onChange, ariaLabel }: IOSSwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      onClick={() => {
        triggerHaptic(8);
        onChange(!checked);
      }}
      className="relative flex min-h-[44px] min-w-[54px] shrink-0 cursor-pointer items-center justify-end focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ios-blue)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--ios-grouped-card)] rounded-full"
    >
      <span
        className="relative inline-flex h-[31px] w-[51px] items-center rounded-full transition-colors duration-200"
        style={{
          backgroundColor: checked ? '#000000' : 'var(--ios-fill)',
          boxShadow: checked ? 'inset 0 0 0 1px rgba(255,255,255,0.16)' : undefined,
        }}
      >
        <span
          className="h-[27px] w-[27px] rounded-full bg-white transition-transform duration-200"
          style={{
            transform: checked ? 'translateX(22px)' : 'translateX(2px)',
            boxShadow: '0 3px 8px rgba(0,0,0,0.15), 0 1px 1px rgba(0,0,0,0.12)',
            transitionTimingFunction: 'cubic-bezier(0.32, 0.72, 0, 1)',
          }}
        />
      </span>
    </button>
  );
}

/* ──────────────────────────────────────────────────────────
   Native iOS UIStepper (− | +)
   ────────────────────────────────────────────────────────── */
interface IOSStepperProps {
  value: number;
  min: number;
  max: number;
  onDecrement: () => void;
  onIncrement: () => void;
  decrementLabel: string;
  incrementLabel: string;
}

export function IOSStepper({
  value,
  min,
  max,
  onDecrement,
  onIncrement,
  decrementLabel,
  incrementLabel,
}: IOSStepperProps) {
  const canDec = value > min;
  const canInc = value < max;

  return (
    <div
      className="inline-flex h-[34px] items-center rounded-[9px] p-[1px]"
      style={{ backgroundColor: 'var(--ios-fill-secondary)' }}
      role="group"
      aria-label="Adjust temperature"
    >
      <button
        type="button"
        disabled={!canDec}
        aria-label={decrementLabel}
        onClick={() => {
          triggerHaptic(5);
          onDecrement();
        }}
        className="flex h-[44px] w-[44px] -my-[5px] cursor-pointer items-center justify-center rounded-l-[8px] text-[20px] font-normal leading-none transition-colors active:bg-[var(--ios-fill)] disabled:cursor-not-allowed disabled:opacity-30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ios-blue)]"
        style={{ color: 'var(--ios-label)' }}
      >
        <span aria-hidden="true">−</span>
      </button>
      <span
        className="h-[18px] w-[1px] shrink-0"
        style={{ backgroundColor: 'var(--ios-separator)' }}
        aria-hidden="true"
      />
      <button
        type="button"
        disabled={!canInc}
        aria-label={incrementLabel}
        onClick={() => {
          triggerHaptic(5);
          onIncrement();
        }}
        className="flex h-[44px] w-[44px] -my-[5px] cursor-pointer items-center justify-center rounded-r-[8px] text-[20px] font-normal leading-none transition-colors active:bg-[var(--ios-fill)] disabled:cursor-not-allowed disabled:opacity-30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ios-blue)]"
        style={{ color: 'var(--ios-label)' }}
      >
        <span aria-hidden="true">+</span>
      </button>
    </div>
  );
}

/* ──────────────────────────────────────────────────────────
   Native iOS Time Scrubber Slider with Event Nodes & Tooltip
   ────────────────────────────────────────────────────────── */
interface IOSSliderProps {
  value: number;
  others: SleepEvent[];
  accentColor: string;
  isDark: boolean;
  bedTemp: number;
  warmWake: boolean;
  locked?: boolean;
  onChange: (min: number) => void;
  onSelectOther: (ev: SleepEvent) => void;
}

export function IOSSlider({
  value,
  others,
  accentColor,
  isDark,
  bedTemp,
  warmWake,
  locked = false,
  onChange,
  onSelectOther,
}: IOSSliderProps) {
  const [scrubbing, setScrubbing] = useState(false);

  const trackInset = (24 / 393) * 100;
  const pct = (m: number) => (m - BEDTIME_MIN) / (WAKE_MIN - BEDTIME_MIN);
  const currentPct = pct(value);
  const futureEvents = others
    .filter((event) => event.min > value)
    .sort((a, b) => a.min - b.min);
  // Wake-side end temperature, matching the curve chart (warm awake ramps to 78+)
  const lastTemp =
    futureEvents.length > 0 ? futureEvents[futureEvents.length - 1].temp : bedTemp;
  const endColor = getThermalTheme(
    warmWake ? Math.min(MAX_TEMP, Math.max(lastTemp, 78)) : lastTemp,
    isDark
  ).stroke;
  const bedColor = getThermalTheme(bedTemp, isDark).stroke;
  const forwardGradient = [
    `${accentColor} 0%`,
    ...futureEvents.map((event) => {
      const position = ((pct(event.min) - currentPct) / (1 - currentPct)) * 100;
      return `${getThermalTheme(event.temp, isDark).stroke} ${position}%`;
    }),
    `${endColor} 100%`,
  ].join(', ');

  const handleRangeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const next = Math.min(MAX_EVENT_MIN, Math.max(MIN_EVENT_MIN, Number(e.target.value)));
    if (!others.some((o) => o.min === next)) {
      triggerHaptic(4);
      onChange(next);
    }
  };

  return (
    <div className="relative select-none px-0 pt-2 pb-1">
      {/* Track & Thumb container */}
      <div className="relative h-[44px]">
        {/* Floating time popover bubble shown while scrubbing */}
        {scrubbing && (
          <div
            className="ios-bubble-enter pointer-events-none absolute -top-[34px] z-20 flex h-[30px] min-w-[78px] -translate-x-1/2 items-center justify-center rounded-[9px] px-2.5 text-[13px] font-semibold tracking-[-0.01em] tabular-nums"
            style={{
              left: `clamp(48px, calc(${trackInset}% + ${currentPct} * (100% - ${trackInset * 2}%)), calc(100% - 48px))`,
              backgroundColor: 'var(--ios-grouped-card)',
              color: 'var(--ios-label)',
              boxShadow: '0 4px 16px rgba(0,0,0,0.18), 0 0 0 0.5px var(--ios-separator)',
            }}
            aria-hidden="true"
          >
            {formatTime(value)}
          </div>
        )}

        {/* Base Track */}
        <div
          className="pointer-events-none absolute top-1/2 h-[3px] -translate-y-1/2 rounded-full"
          style={{
            left: `${trackInset}%`,
            right: `${trackInset}%`,
            backgroundColor: 'var(--ios-fill)',
          }}
        >
          {/* Forward rail reflects the selected and upcoming event temperatures. */}
          <div
            className="absolute top-0 bottom-0 right-0 rounded-full transition-[left] duration-75"
            style={{
              left: `${currentPct * 100}%`,
              background: `linear-gradient(to right, ${forwardGradient})`,
            }}
          />
          {/* Endpoint anchors */}
          <span
            className="pointer-events-none absolute left-0 top-1/2 z-20 flex h-[36px] w-[36px] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full"
          >
            <span
              className="h-[10px] w-[10px] rounded-full"
              style={{
                backgroundColor: bedColor,
                boxShadow: '0 0 0 2px var(--ios-bg)',
              }}
            />
          </span>
          <span
            className="pointer-events-none absolute right-0 top-1/2 z-20 flex h-[36px] w-[36px] translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full"
          >
            <span
              className="h-[10px] w-[10px] rounded-full"
              style={{
                backgroundColor: endColor,
                boxShadow: '0 0 0 2px var(--ios-bg)',
              }}
            />
          </span>
        </div>

        {/* Native Range Input */}
        <input
          type="range"
          disabled={locked}
          className={`ios-slider absolute top-0 z-10 h-[44px] ${locked ? 'cursor-default' : ''}`}
          style={
            {
              left: `calc(${trackInset}% - 14px)`,
              width: `calc(100% - ${trackInset * 2}% + 28px)`,
              '--slider-thumb-color': accentColor,
            } as React.CSSProperties
          }
          min={BEDTIME_MIN}
          max={WAKE_MIN}
          step={(value - BEDTIME_MIN) % STEP_MIN === 0 ? STEP_MIN : 5}
          value={value}
          onChange={handleRangeChange}
          onPointerDown={() => {
            if (!locked) setScrubbing(true);
          }}
          onPointerUp={() => setScrubbing(false)}
          onPointerCancel={() => setScrubbing(false)}
          onKeyDown={(e) => {
            if (!locked && /^(Arrow|Page|Home|End)/.test(e.key)) setScrubbing(true);
          }}
          onKeyUp={() => setScrubbing(false)}
          onBlur={() => setScrubbing(false)}
          aria-label={locked ? 'Bedtime fixed at 10:30 PM' : 'Event time'}
          aria-valuetext={formatTime(value)}
        />

        {/* Other event dot buttons along the track */}
        {others.map((ev) => (
          <button
            key={ev.id}
            type="button"
            onClick={() => {
              triggerHaptic(6);
              onSelectOther(ev);
            }}
            aria-label={`Edit event at ${formatTime(ev.min)}, ${ev.temp} degrees`}
            className="group absolute top-1/2 z-20 flex h-[36px] w-[36px] -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ios-blue)]"
            style={{
              left: `calc(${trackInset}% + ${pct(ev.min)} * (100% - ${trackInset * 2}%))`,
            }}
          >
            <span
              className="h-[10px] w-[10px] rounded-full transition-transform duration-150 group-hover:scale-125 group-active:scale-110"
              style={{
                backgroundColor: getThermalTheme(ev.temp, isDark).stroke,
                boxShadow: '0 0 0 2px var(--ios-bg)',
              }}
            />
          </button>
        ))}
      </div>

      {/* Bedtime & Wake anchor labels */}
      <div className="flex items-start justify-between px-6 pt-0.5">
        <div className="flex flex-col">
          <span
            className="text-[11px] font-medium"
            style={{
              color: 'var(--ios-label-secondary)',
              fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
            }}
          >
            Bedtime
          </span>
          <span
            className="text-[13px] font-semibold tabular-nums"
            style={{ color: 'var(--ios-label)' }}
          >
            {formatTimeCompact(BEDTIME_MIN)}{' '}
            <span className="text-[11px] font-normal" style={{ color: 'var(--ios-label-secondary)' }}>
              PM
            </span>
          </span>
        </div>
        <div className="flex flex-col items-end">
          <span
            className="text-[11px] font-medium"
            style={{
              color: 'var(--ios-label-secondary)',
              fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
            }}
          >
            Wake
          </span>
          <span
            className="text-[13px] font-semibold tabular-nums"
            style={{ color: 'var(--ios-label)' }}
          >
            {formatTimeCompact(WAKE_MIN)}{' '}
            <span className="text-[11px] font-normal" style={{ color: 'var(--ios-label-secondary)' }}>
              AM
            </span>
          </span>
        </div>
      </div>
    </div>
  );
}

/* ──────────────────────────────────────────────────────────
   Native iOS UIPickerView Temperature Wheel (55°F–115°F)
   ────────────────────────────────────────────────────────── */
const ITEM_HEIGHT = 44;
const WHEEL_HEIGHT = 220;
const SPACER = (WHEEL_HEIGHT - ITEM_HEIGHT) / 2; // 88px

interface IOSWheelPickerProps {
  value: number;
  actionLabel: string;
  actionTone: 'primary' | 'destructive';
  accentColor: string;
  hideDelete?: boolean;
  isUpdate?: boolean;
  onChange: (temp: number) => void;
  onAction: () => void;
  onUndo?: () => void;
  onDelete?: () => void;
  onAddNew?: () => void;
  canAddNew?: boolean;
}

export function IOSWheelPicker({
  value,
  actionLabel,
  actionTone,
  accentColor,
  hideDelete = false,
  isUpdate = false,
  onChange,
  onAction,
  onUndo,
  onDelete,
  onAddNew,
  canAddNew = true,
}: IOSWheelPickerProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [scrollPos, setScrollPos] = useState(value - MIN_TEMP);
  const lastReportedRef = useRef(value);
  const programmaticRef = useRef(false);
  const timerRef = useRef<number | null>(null);

  const count = MAX_TEMP - MIN_TEMP + 1;

  // Keep wheel scroll position synced when `value` changes externally (curve drag, dot tap, event switch)
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    lastReportedRef.current = value;
    const targetTop = (value - MIN_TEMP) * ITEM_HEIGHT;
    if (Math.abs(el.scrollTop - targetTop) > 2) {
      programmaticRef.current = true;
      el.scrollTop = targetTop;
      setScrollPos(value - MIN_TEMP);
      if (timerRef.current) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => {
        programmaticRef.current = false;
      }, 60);
    }
  }, [value]);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  const handleScroll = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const floatIndex = el.scrollTop / ITEM_HEIGHT;
    setScrollPos(floatIndex);

    if (programmaticRef.current) return;
    const nextTemp = Math.min(MAX_TEMP, Math.max(MIN_TEMP, MIN_TEMP + Math.round(floatIndex)));
    if (nextTemp !== lastReportedRef.current) {
      lastReportedRef.current = nextTemp;
      triggerHaptic(4);
      onChange(nextTemp);
    }
  }, [onChange]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
      e.preventDefault();
      const next = Math.min(MAX_TEMP, value + 1);
      if (scrollRef.current) {
        scrollRef.current.scrollTo({ top: (next - MIN_TEMP) * ITEM_HEIGHT, behavior: 'smooth' });
      }
      onChange(next);
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
      e.preventDefault();
      const next = Math.max(MIN_TEMP, value - 1);
      if (scrollRef.current) {
        scrollRef.current.scrollTo({ top: (next - MIN_TEMP) * ITEM_HEIGHT, behavior: 'smooth' });
      }
      onChange(next);
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onAction();
    }
  };

  return (
    <div
      className="relative mx-4 select-none overflow-hidden rounded-[16px]"
      style={{ height: WHEEL_HEIGHT }}
    >
      {/* Top & bottom cylindrical glass fade masks */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 z-10 h-[76px]"
        style={{
          background:
            'linear-gradient(to bottom, var(--ios-bg) 12%, transparent 100%)',
        }}
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-[76px]"
        style={{
          background:
            'linear-gradient(to top, var(--ios-bg) 12%, transparent 100%)',
        }}
        aria-hidden="true"
      />

      {/* Centered UIPickerView Selection Band */}
      <div
        className="pointer-events-none absolute inset-x-0 z-20 flex h-[48px] items-center justify-between px-4"
        style={{
          top: (WHEEL_HEIGHT - 48) / 2,
          borderTop: '1px solid var(--ios-separator)',
          borderBottom: '1px solid var(--ios-separator)',
        }}
      >
        <div className="flex w-[92px] items-baseline gap-0.5 tabular-nums">
          <span
            className="text-[24px] font-semibold tracking-[-0.02em]"
            style={{ color: accentColor }}
          >
            {value}°
          </span>
          <span
            className="text-[14px] font-medium"
            style={{ color: 'var(--ios-label-secondary)' }}
          >
            F
          </span>
        </div>

        <div className="pointer-events-auto -mr-3 flex items-center gap-0">
          {isUpdate ? (
            <>
              {onUndo && (
                <button
                  type="button"
                  aria-label="Undo changes"
                  title="Undo changes"
                  onClick={() => {
                    triggerHaptic(5);
                    onUndo();
                  }}
                  className="flex h-[44px] w-[44px] shrink-0 cursor-pointer items-center justify-center rounded-[8px] transition-opacity active:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ios-blue)]"
                  style={{ color: 'var(--ios-label-secondary)' }}
                >
                  <Undo2 className="h-[19px] w-[19px]" strokeWidth={2} aria-hidden="true" />
                </button>
              )}
              {!hideDelete && onDelete && (
                <button
                  type="button"
                  aria-label="Delete event"
                  title="Delete event"
                  onClick={() => {
                    triggerHaptic(5);
                    onDelete();
                  }}
                  className="flex h-[44px] w-[44px] shrink-0 cursor-pointer items-center justify-center rounded-[8px] transition-opacity active:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ios-blue)]"
                  style={{ color: 'var(--ios-label-secondary)' }}
                >
                  <span
                    className="flex h-[28px] w-[28px] items-center justify-center rounded-full"
                    style={{ border: '1.75px solid currentColor' }}
                  >
                    <X className="h-[15px] w-[15px]" strokeWidth={2.4} aria-hidden="true" />
                  </span>
                </button>
              )}
              <button
                type="button"
                aria-label={actionLabel}
                title={actionLabel}
                onClick={() => {
                  triggerHaptic(8);
                  onAction();
                }}
                className="flex h-[44px] w-[44px] shrink-0 cursor-pointer items-center justify-center rounded-full transition-transform active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ios-blue)]"
              >
                <span
                  className="flex h-[28px] w-[28px] items-center justify-center rounded-full"
                  style={{ backgroundColor: 'var(--ios-blue)', color: '#ffffff' }}
                >
                  <Check className="h-[16px] w-[16px]" strokeWidth={2.75} aria-hidden="true" />
                </span>
              </button>
            </>
          ) : (
            !(actionTone === 'destructive' && hideDelete) && (
              <button
                type="button"
                aria-label={actionTone === 'destructive' ? actionLabel : undefined}
                title={actionTone === 'destructive' ? actionLabel : undefined}
                onClick={() => {
                  triggerHaptic(actionTone === 'destructive' ? 5 : 8);
                  onAction();
                }}
                className={`flex h-[44px] cursor-pointer items-center whitespace-nowrap rounded-[8px] text-[16px] font-semibold transition-opacity active:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ios-blue)] ${
                  actionTone === 'destructive' ? 'w-[44px] justify-center' : 'min-w-[44px] justify-end px-2'
                }`}
                style={{
                  color: actionTone === 'destructive' ? 'var(--ios-label-secondary)' : 'var(--ios-blue)',
                }}
              >
                {actionTone === 'destructive' ? (
                  <span
                    className="flex h-[28px] w-[28px] items-center justify-center rounded-full"
                    style={{ border: '1.75px solid currentColor' }}
                  >
                    <X className="h-[15px] w-[15px]" strokeWidth={2.4} aria-hidden="true" />
                  </span>
                ) : (
                  actionLabel
                )}
              </button>
            )
          )}
        </div>
      </div>

      {onAddNew && (
        <button
          type="button"
          aria-label="Add Event"
          title="Add Event"
          disabled={!canAddNew}
          onClick={() => {
            triggerHaptic(6);
            onAddNew();
          }}
          className="pointer-events-auto absolute right-1 top-0 z-30 flex h-[44px] min-w-[44px] w-auto cursor-pointer items-center justify-center whitespace-nowrap rounded-[8px] px-2 text-[14px] font-semibold transition-opacity active:opacity-60 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ios-blue)]"
          style={{ color: 'var(--ios-blue)' }}
        >
          + Add Event
        </button>
      )}

      {/* Scrollable cylindrical drum */}
      <div
        ref={scrollRef}
        onScroll={handleScroll}
        onKeyDown={handleKeyDown}
        tabIndex={0}
        role="listbox"
        aria-label="Temperature in Fahrenheit. Scroll or use arrow keys."
        aria-activedescendant={`temp-opt-${value}`}
        className="ios-scroll h-full w-full snap-y snap-mandatory overflow-y-scroll focus-visible:outline-none"
        style={{
          perspective: 600,
          touchAction: 'pan-y',
        }}
      >
        <div style={{ height: SPACER }} />
        {Array.from({ length: count }, (_, idx) => {
          const temp = MIN_TEMP + idx;
          const dist = idx - scrollPos;
          const absDist = Math.abs(dist);
          const isSelected = temp === value;
          const opacity = absDist < 0.45 ? 0 : Math.max(0.14, 1 - absDist * 0.32);
          const rotateX = Math.max(-55, Math.min(55, dist * -18));
          const scale = Math.max(0.84, 1 - absDist * 0.055);

          return (
            <button
              key={temp}
              id={`temp-opt-${temp}`}
              type="button"
              role="option"
              tabIndex={-1}
              aria-selected={isSelected}
              onClick={() => {
                triggerHaptic(5);
                if (scrollRef.current) {
                  scrollRef.current.scrollTo({
                    top: idx * ITEM_HEIGHT,
                    behavior: 'smooth',
                  });
                }
              }}
              className="flex w-full cursor-pointer snap-center items-center justify-start px-5 text-left tabular-nums"
              style={{
                height: ITEM_HEIGHT,
                color: 'var(--ios-label)',
                opacity,
                transform: `rotateX(${rotateX}deg) scale(${scale})`,
                transformOrigin: 'left center',
                transition: 'opacity 60ms linear',
              }}
            >
              <span className="text-[20px] font-medium tracking-[-0.01em]">{temp}°</span>
            </button>
          );
        })}
        <div style={{ height: SPACER }} />
      </div>
    </div>
  );
}
