import React, { useId, useMemo, useRef, useState } from 'react';
import { BEDTIME_MIN, MAX_TEMP, SleepEvent, WAKE_MIN } from '../types/schedule';
import {
  buildCurveGeometry,
  formatTime,
  getThermalTheme,
  snapToFreeTime,
  triggerHaptic,
} from '../utils/schedule';

interface CurveChartProps {
  bed: number;
  shown: SleepEvent[];
  activeId: number | null;
  activeMin: number;
  activeTemp: number;
  warmWake: boolean;
  isDark: boolean;
  compact?: boolean;
  activeIsBedtime?: boolean;
  onSelectEvent?: (id: number) => void;
  onDragActive?: (min: number, temp: number) => void;
}

export function CurveChart({
  bed,
  shown,
  activeId,
  activeMin,
  activeTemp,
  warmWake,
  isDark,
  compact = false,
  activeIsBedtime = false,
  onSelectEvent,
  onDragActive,
}: CurveChartProps) {
  const strokeGradId = useId();
  const fadeMaskId = useId();
  const fadeMaskGradId = useId();
  const clipId = useId();
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [dragging, setDragging] = useState(false);

  const width = 393;
  const height = compact ? 116 : 168;
  const padX = compact ? 18 : 24;
  const padTop = compact ? 18 : 24;
  const padBottom = compact ? 22 : 24;

  const theme = useMemo(() => getThermalTheme(activeTemp, isDark), [activeTemp, isDark]);

  const geo = useMemo(
    () =>
      buildCurveGeometry({
        width,
        height,
        padX,
        padTop,
        padBottom,
        bed,
        shown,
        activeId,
        activeMin,
        warmWake,
      }),
    [width, height, padX, padTop, padBottom, bed, shown, activeId, activeMin, warmWake]
  );

  const others = useMemo(
    () =>
      activeIsBedtime
        ? geo.eventCoords
        : geo.eventCoords.filter(
            (c) => Math.abs(c.min - activeMin) > 0.5 || c.id !== activeId
          ),
    [activeIsBedtime, geo.eventCoords, activeMin, activeId]
  );

  const activeX = activeIsBedtime ? padX : geo.selX;
  const activeY = activeIsBedtime ? geo.bedY : geo.selY;

  const strokeStops = useMemo(() => {
    if (compact) {
      const startOffset = Math.min(1, Math.max(0, padX / width));
      const allEvents = [...geo.eventCoords].sort((a, b) => a.min - b.min);
      const bedColor = getThermalTheme(bed, isDark).stroke;
      const stops: Array<{ offset: number; color: string }> = [
        { offset: 0, color: bedColor },
        { offset: startOffset, color: bedColor },
      ];

      for (const pt of allEvents) {
        stops.push({
          offset: Math.min(1, Math.max(startOffset, pt.x / width)),
          color: getThermalTheme(pt.temp, isDark).stroke,
        });
      }

      const lastTemp = allEvents.length ? allEvents[allEvents.length - 1].temp : bed;
      const endTemp = warmWake ? Math.min(MAX_TEMP, Math.max(lastTemp, 78)) : lastTemp;
      stops.push({
        offset: 1,
        color: getThermalTheme(endTemp, isDark).stroke,
      });

      return stops;
    }

    const startMin = activeIsBedtime ? BEDTIME_MIN : activeMin;
    const startOffset = Math.min(1, Math.max(0, activeX / width));
    const following = [...geo.eventCoords]
      .filter((pt) => pt.min > startMin + 0.5)
      .sort((a, b) => a.min - b.min);

    const stops: Array<{ offset: number; color: string }> = [
      { offset: startOffset, color: theme.stroke },
    ];

    for (const pt of following) {
      stops.push({
        offset: Math.min(1, Math.max(startOffset, pt.x / width)),
        color: getThermalTheme(pt.temp, isDark).stroke,
      });
    }

    const lastTemp = following.length ? following[following.length - 1].temp : activeTemp;
    const endTemp = warmWake ? Math.min(MAX_TEMP, Math.max(lastTemp, 78)) : lastTemp;
    stops.push({
      offset: 1,
      color: getThermalTheme(endTemp, isDark).stroke,
    });

    return stops;
  }, [
    compact,
    padX,
    bed,
    activeIsBedtime,
    activeMin,
    activeX,
    activeTemp,
    geo.eventCoords,
    isDark,
    theme.stroke,
    warmWake,
    width,
  ]);

  const updateFromPointer = (clientX: number, clientY: number) => {
    if (!onDragActive || !svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * width;
    const y = ((clientY - rect.top) / rect.height) * height;
    const rawMin = geo.minForX(x);
    const nextTemp = geo.tempForY(y);
    if (activeIsBedtime) {
      if (nextTemp !== activeTemp) {
        triggerHaptic(3);
        onDragActive(BEDTIME_MIN, nextTemp);
      }
      return;
    }
    const otherEvents = shown.filter(
      (e) => !(e.id === activeId && Math.abs(e.min - activeMin) < 0.5)
    );
    const snappedMin = snapToFreeTime(rawMin, otherEvents, 0);
    if (snappedMin !== null) {
      if (snappedMin !== activeMin || nextTemp !== activeTemp) {
        triggerHaptic(3);
        onDragActive(snappedMin, nextTemp);
      }
    }
  };

  return (
    <div className={compact ? 'relative w-full' : 'relative w-full select-none'}>
      <svg
        ref={svgRef}
        viewBox={`0 0 ${width} ${height}`}
        className={`block w-full overflow-visible ${dragging ? 'cursor-grabbing' : ''}`}
        role="img"
        aria-label={`Overnight temperature schedule from ${formatTime(BEDTIME_MIN)} at ${bed} degrees to ${formatTime(WAKE_MIN)}`}
        onPointerMove={(e) => {
          if (dragging) updateFromPointer(e.clientX, e.clientY);
        }}
        onPointerUp={() => setDragging(false)}
        onPointerCancel={() => setDragging(false)}
      >
        <defs>
          <linearGradient
            id={strokeGradId}
            gradientUnits="userSpaceOnUse"
            x1="0"
            y1="0"
            x2={width}
            y2="0"
          >
            {strokeStops.map((s, i) => (
              <stop
                key={`${i}-${s.offset.toFixed(4)}`}
                offset={s.offset}
                stopColor={s.color}
              />
            ))}
          </linearGradient>
          <linearGradient
            id={fadeMaskGradId}
            gradientUnits="userSpaceOnUse"
            x1="0"
            y1={padTop}
            x2="0"
            y2={height - padBottom}
          >
            <stop
              offset="0"
              stopColor={
                compact
                  ? isDark
                    ? 'rgb(46,46,46)'
                    : 'rgb(36,36,36)'
                  : isDark
                    ? 'rgb(82,82,82)'
                    : 'rgb(68,68,68)'
              }
            />
            <stop
              offset="0.68"
              stopColor={
                compact
                  ? isDark
                    ? 'rgb(12,12,12)'
                    : 'rgb(9,9,9)'
                  : isDark
                    ? 'rgb(22,22,22)'
                    : 'rgb(18,18,18)'
              }
            />
            <stop offset="1" stopColor="#000000" />
          </linearGradient>
          <mask
            id={fadeMaskId}
            maskUnits="userSpaceOnUse"
            x="0"
            y="0"
            width={width}
            height={height}
          >
            <rect x="0" y="0" width={width} height={height} fill={`url(#${fadeMaskGradId})`} />
          </mask>
          <clipPath id={clipId}>
            <rect x={activeX} y={0} width={Math.max(0, width - activeX)} height={height} />
          </clipPath>
        </defs>

        {/* Subtle horizontal temperature gridlines */}
        {geo.gridTemps.map((g) => (
          <g key={g.temp}>
            <line
              x1={compact ? padX : 0}
              x2={compact ? width - padX : width}
              y1={g.y}
              y2={g.y}
              stroke="var(--ios-separator)"
              strokeWidth="0.75"
              strokeDasharray={compact ? '2 3' : undefined}
              opacity={compact ? 0.5 : 0.45}
            />
            {!compact && (
              <text
                x={8}
                y={g.y - 4}
                fontSize="10"
                fill="var(--ios-label-tertiary)"
                style={{ fontVariantNumeric: 'tabular-nums' }}
              >
                {g.temp}°
              </text>
            )}
          </g>
        ))}

        {/* Vertical bedtime and wake guide rules */}
        <line
          x1={padX}
          x2={padX}
          y1={compact ? 8 : 0}
          y2={height}
          stroke="var(--ios-separator)"
          strokeWidth="0.75"
          opacity={0.5}
        />
        <line
          x1={width - padX}
          x2={width - padX}
          y1={compact ? 8 : 0}
          y2={height}
          stroke="var(--ios-separator)"
          strokeWidth="0.75"
          opacity={0.5}
        />

        {/* Very subtle temperature-colored gradient fading to white/black below the curve */}
        {compact && (
          <path
            d={geo.area}
            fill={`url(#${strokeGradId})`}
            mask={`url(#${fadeMaskId})`}
          />
        )}

        {/* Highlighted forward thermal zone from active event to Wake */}
        {!compact && (
          <>
            <path
              d={activeIsBedtime ? geo.area : geo.shadeArea}
              fill={`url(#${strokeGradId})`}
              mask={`url(#${fadeMaskId})`}
              clipPath={activeIsBedtime ? `url(#${clipId})` : undefined}
            />
            <line
              x1={activeX}
              x2={activeX}
              y1={activeY}
              y2={height}
              stroke={theme.stroke}
              strokeWidth="1"
              strokeDasharray="3 3"
              opacity={0.45}
            />
          </>
        )}

        {/* Full smooth curve stroke */}
        <path
          d={geo.line}
          fill="none"
          stroke={compact ? `url(#${strokeGradId})` : 'var(--ios-label-tertiary)'}
          strokeWidth={compact ? '2.2' : '1.75'}
          strokeLinecap="round"
        />

        {/* Colored active curve overlay for editor mode */}
        {!compact && (
          <path
            d={geo.line}
            fill="none"
            stroke={`url(#${strokeGradId})`}
            strokeWidth="2.5"
            strokeLinecap="round"
            clipPath={`url(#${clipId})`}
          />
        )}

        {/* Bedtime anchor marker (hidden when it is the active draggable node) */}
        {!activeIsBedtime && (
          <circle
            cx={padX}
            cy={geo.bedY}
            r={compact ? 3.5 : 4}
            fill="var(--ios-grouped-card)"
            stroke="var(--ios-label-secondary)"
            strokeWidth="1.75"
          />
        )}

        {/* Non-active event dots (clickable!) */}
        {others.map((pt) => (
          <g
            key={`${pt.id}-${pt.min}`}
            className={onSelectEvent ? 'cursor-pointer' : undefined}
            onClick={() => {
              if (onSelectEvent && pt.id !== null) {
                triggerHaptic(6);
                onSelectEvent(pt.id);
              }
            }}
          >
            <circle cx={pt.x} cy={pt.y} r="18" fill="transparent" />
            <circle
              cx={pt.x}
              cy={pt.y}
              r={compact ? 4.5 : 5}
              fill={compact ? getThermalTheme(pt.temp, isDark).stroke : 'var(--ios-label)'}
              stroke="var(--ios-bg)"
              strokeWidth="2"
            />
            {compact && (
              <text
                x={pt.x}
                y={Math.max(11, pt.y - 9)}
                textAnchor="middle"
                fontSize="10"
                fontWeight="600"
                fill="var(--ios-label-secondary)"
                style={{ fontVariantNumeric: 'tabular-nums' }}
              >
                {pt.temp}°
              </text>
            )}
          </g>
        ))}

        {/* Active draggable node in editor mode */}
        {!compact && (
          <g
            className={onDragActive ? (dragging ? 'cursor-grabbing' : 'cursor-grab') : undefined}
            style={{ touchAction: 'none' }}
            onPointerDown={(e) => {
              if (!onDragActive) return;
              e.stopPropagation();
              (e.currentTarget as SVGGElement).setPointerCapture(e.pointerId);
              setDragging(true);
            }}
            onPointerMove={(e) => {
              if (!dragging) return;
              e.stopPropagation();
              updateFromPointer(e.clientX, e.clientY);
            }}
            onPointerUp={(e) => {
              if (!dragging) return;
              e.stopPropagation();
              setDragging(false);
            }}
          >
            {/* Large invisible HIG hit target */}
            <circle cx={activeX} cy={activeY} r="24" fill="transparent" />
            {/* Soft thermal halo */}
            <circle
              cx={activeX}
              cy={activeY}
              r={dragging ? 20 : 16}
              fill={theme.stroke}
              opacity={dragging ? 0.22 : 0.14}
              style={{ transition: 'r 150ms ease, opacity 150ms ease' }}
            />
            {/* Crisp white iOS knob */}
            <circle
              cx={activeX}
              cy={activeY}
              r={dragging ? 11.5 : 10}
              fill="#ffffff"
              stroke={theme.stroke}
              strokeWidth="3"
              style={{
                filter: 'drop-shadow(0 2px 6px rgba(0,0,0,0.18))',
                transition: 'r 150ms ease',
              }}
            />
          </g>
        )}

        {/* Compact axis labels */}
        {compact && (
          <>
            <text
              x={padX}
              y={height - 4}
              fontSize="10"
              fontWeight="500"
              fill="var(--ios-label-secondary)"
              style={{ fontVariantNumeric: 'tabular-nums' }}
            >
              10:30 PM · {bed}°
            </text>
            <text
              x={width - padX}
              y={height - 4}
              textAnchor="end"
              fontSize="10"
              fontWeight="500"
              fill="var(--ios-label-secondary)"
              style={{ fontVariantNumeric: 'tabular-nums' }}
            >
              Warm Awake {warmWake ? 'On' : 'Off'} · 6:00 AM
            </text>
          </>
        )}
      </svg>
    </div>
  );
}
