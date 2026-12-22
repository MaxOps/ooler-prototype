import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, Plus } from 'lucide-react';
import { MAX_EVENTS, SleepEvent } from '../types/schedule';
import {
  formatTime,
  getNightPhase,
  getThermalTheme,
  triggerHaptic,
} from '../utils/schedule';
import { CurveChart } from './CurveChart';
import { IOSSlider, IOSWheelPicker } from './ios/IOSControls';

interface EventEditorSheetProps {
  open: boolean;
  bed: number;
  warm: boolean;
  selectedEvent: SleepEvent | null;
  totalEvents: number;
  others: SleepEvent[];
  shown: SleepEvent[];
  activeMin: number;
  activeTemp: number;
  eventNumber: number;
  hasChanges: boolean;
  isDark: boolean;
  isBedtime?: boolean;
  onChangeTime: (min: number) => void;
  onChangeTemp: (temp: number) => void;
  onDragCurve: (min: number, temp: number) => void;
  onSelectOther: (ev: SleepEvent) => void;
  onStartNew: () => void;
  onPrimaryAction: () => void;
  onCancel: () => void;
  onClose: () => void;
}

export function EventEditorSheet({
  open,
  bed,
  warm,
  selectedEvent,
  totalEvents,
  others,
  shown,
  activeMin,
  activeTemp,
  eventNumber,
  hasChanges,
  isDark,
  isBedtime = false,
  onChangeTime,
  onChangeTemp,
  onDragCurve,
  onSelectOther,
  onStartNew,
  onPrimaryAction,
  onCancel,
  onClose,
}: EventEditorSheetProps) {
  const [dragY, setDragY] = useState(0);
  const dragStartRef = useRef<number | null>(null);
  const isDraggingSheetRef = useRef(false);

  // Reset drag offset whenever sheet opens/closes
  useEffect(() => {
    setDragY(0);
    isDraggingSheetRef.current = false;
    dragStartRef.current = null;
  }, [open]);

  // Escape key closes sheet
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const theme = useMemo(() => getThermalTheme(activeTemp, isDark), [activeTemp, isDark]);

  const isNew = !isBedtime && selectedEvent === null;
  const canStartNew = !isNew && totalEvents < MAX_EVENTS;
  const actionLabel = isNew ? 'Add' : hasChanges ? 'Update' : 'Remove';
  const actionTone: 'primary' | 'destructive' = !isNew && !hasChanges ? 'destructive' : 'primary';

  const handleGrabPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    dragStartRef.current = e.clientY;
    isDraggingSheetRef.current = true;
    (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
  };

  const handleGrabPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingSheetRef.current || dragStartRef.current === null) return;
    const delta = Math.max(0, e.clientY - dragStartRef.current);
    setDragY(delta);
  };

  const handleGrabPointerEnd = () => {
    if (!isDraggingSheetRef.current) return;
    isDraggingSheetRef.current = false;
    dragStartRef.current = null;
    if (dragY > 92) {
      triggerHaptic(8);
      onClose();
    } else {
      setDragY(0);
    }
  };

  const sheetTransform = open
    ? `translate3d(0, ${dragY}px, 0)`
    : 'translate3d(0, 102%, 0)';

  return (
    <div
      className={`absolute inset-0 z-30 flex flex-col justify-end ${
        open ? 'pointer-events-auto' : 'pointer-events-none'
      }`}
      aria-hidden={!open}
    >
      {/* Dimmed Backdrop (tap to dismiss) */}
      <div
        onClick={() => {
          triggerHaptic(6);
          onClose();
        }}
        className="ios-sheet-transition absolute inset-0"
        style={{
          backgroundColor: isDark ? 'rgba(0,0,0,0.52)' : 'rgba(0,0,0,0.28)',
          opacity: open ? Math.max(0, 1 - dragY / 500) : 0,
        }}
      />

      {/* UISheetPresentationController Surface */}
      <div
        role="dialog"
        aria-modal={open}
        aria-label={isBedtime ? 'Edit Bedtime' : isNew ? 'New sleep event' : `Edit Event ${eventNumber}`}
        className={`relative z-10 flex h-[92%] max-h-[768px] flex-col overflow-hidden rounded-t-[26px] ${
          isDraggingSheetRef.current ? '' : 'ios-sheet-transition'
        }`}
        style={{
          transform: sheetTransform,
          backgroundColor: 'var(--ios-bg)',
          color: 'var(--ios-label)',
          boxShadow: 'var(--sheet-shadow)',
        }}
      >
        {/* Interactive Sheet Grabber Handle */}
        <div
          onPointerDown={handleGrabPointerDown}
          onPointerMove={handleGrabPointerMove}
          onPointerUp={handleGrabPointerEnd}
          onPointerCancel={handleGrabPointerEnd}
          className="flex h-[24px] shrink-0 cursor-grab touch-none items-center justify-center active:cursor-grabbing"
          aria-hidden="true"
        >
          <div
            className="h-[5px] w-[38px] rounded-full"
            style={{ backgroundColor: 'var(--ios-grabber)' }}
          />
        </div>

        {/* Standard iOS Sheet Navigation Bar */}
        <nav className="flex h-[44px] shrink-0 items-center justify-between px-4">
          <button
            type="button"
            onClick={() => {
              triggerHaptic(5);
              onCancel();
            }}
            className="flex h-[44px] min-w-[68px] cursor-pointer items-center justify-start whitespace-nowrap text-[17px] font-normal transition-opacity active:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ios-blue)] rounded-[8px]"
            style={{ color: 'var(--ios-blue)' }}
          >
            Cancel
          </button>

          <span className="truncate px-2 text-[17px] font-semibold tracking-[-0.02em]">
            {isBedtime ? 'Bedtime' : isNew ? 'New Event' : `Event ${eventNumber}`}
          </span>

          <div className="flex min-w-[68px] items-center justify-end">
            {canStartNew && hasChanges ? (
              <button
                type="button"
                onClick={() => {
                  triggerHaptic(6);
                  onStartNew();
                }}
                aria-label="Add another event"
                className="flex h-[44px] cursor-pointer items-center gap-0.5 whitespace-nowrap text-[16px] font-semibold transition-opacity active:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ios-blue)] rounded-[8px]"
                style={{ color: 'var(--ios-blue)' }}
              >
                <Plus className="h-[17px] w-[17px]" strokeWidth={2.4} aria-hidden="true" />
                <span>New</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  triggerHaptic(6);
                  onClose();
                }}
                className="flex h-[44px] cursor-pointer items-center whitespace-nowrap text-[17px] font-semibold transition-opacity active:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ios-blue)] rounded-[8px]"
                style={{ color: 'var(--ios-blue)' }}
              >
                Done
              </button>
            )}
          </div>
        </nav>

        {/* Scroll-safe editor body (fits comfortably without scrolling on 390×844) */}
        <div className="flex flex-1 flex-col justify-between overflow-hidden pb-safe">
          {/* Hero Temperature Readout */}
          <div className="px-6 pt-2 pb-1">
            <div className="flex items-end justify-between">
              <div className="flex items-start leading-none tabular-nums">
                <span
                  className="text-[54px] font-bold tracking-[-0.04em] transition-colors duration-200"
                  style={{ color: 'var(--ios-label)' }}
                >
                  {activeTemp}
                </span>
                <span
                  className="mt-1.5 ml-0.5 text-[28px] font-semibold"
                  style={{ color: theme.stroke }}
                >
                  °F
                </span>
              </div>

              <div className="pb-1.5 text-right">
                <div
                  className="text-[15px] font-semibold tabular-nums"
                  style={{ color: 'var(--ios-label)' }}
                >
                  {formatTime(activeMin)}
                </div>
                <div
                  className="text-[13px] font-medium"
                  style={{ color: theme.text }}
                >
                  {isBedtime ? 'Start' : getNightPhase(activeMin)} · {theme.label}
                </div>
              </div>
            </div>
          </div>

          {/* Interactive Temperature Curve */}
          <div className="my-1">
            <CurveChart
              bed={bed}
              shown={shown}
              activeId={isBedtime ? null : selectedEvent?.id ?? null}
              activeMin={activeMin}
              activeTemp={activeTemp}
              warmWake={warm}
              isDark={isDark}
              activeIsBedtime={isBedtime}
              onSelectEvent={(id) => {
                const match = others.find((o) => o.id === id);
                if (match) onSelectOther(match);
              }}
              onDragActive={onDragCurve}
            />
          </div>

          {/* Native iOS Time Scrubber with Track Event Nodes */}
          <div className="mt-1">
            <IOSSlider
              value={activeMin}
              others={others}
              accentColor={theme.stroke}
              locked={isBedtime}
              onChange={onChangeTime}
              onSelectOther={onSelectOther}
            />
          </div>

          {/* Native iOS 3D Wheel Picker with Inline Action Band */}
          <div className="mt-2">
            <IOSWheelPicker
              value={activeTemp}
              actionLabel={actionLabel}
              actionTone={actionTone}
              accentColor={theme.text}
              hideDelete={isBedtime}
              onChange={onChangeTemp}
              onAction={onPrimaryAction}
              onAddNew={canStartNew ? onStartNew : undefined}
            />
          </div>

          {/* Quiet Dismiss Chevron */}
          <div className="flex shrink-0 justify-center pt-1">
            <button
              type="button"
              onClick={() => {
                triggerHaptic(5);
                onClose();
              }}
              aria-label="Show schedule summary"
              className="flex h-[36px] w-[64px] cursor-pointer items-center justify-center rounded-full transition-colors active:bg-[var(--ios-fill-secondary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ios-blue)]"
              style={{ color: 'var(--ios-label-tertiary)' }}
            >
              <ChevronDown className="h-[22px] w-[22px]" strokeWidth={2.2} aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
