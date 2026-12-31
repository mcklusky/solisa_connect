import { time } from './format';

// Daylight in Accra stays within a few minutes of 06:00 to 18:00 all year.
const DAY_START = 6; const DAY_END = 18;

// The hospital day as one strip: night and daylight, the shift someone worked, and where "now" falls.
// Positions are minutes from midnight. A 36-hour band keeps a night shift in one piece.
export default function DayBand({ bars = [], marks = [], now, hours = 24, compact = false, summary }) {
  const at = (minutes) => `${Math.min(100, Math.max(0, minutes / (hours * 60) * 100))}%`;
  const stops = []; let night = true; let from = 0;
  for (const edge of [DAY_START, DAY_END, 24 + DAY_START, 24 + DAY_END].filter((hour) => hour < hours).concat(hours)) { stops.push(`var(--${night ? 'night' : 'day'}) ${at(from * 60)} ${at(edge * 60)}`); night = !night; from = edge; }
  const visible = bars.filter((bar) => bar.end > 0 && bar.start < hours * 60);
  return <div className={compact ? 'min-w-0' : 'min-w-0 pt-7 pb-6'} role="img" aria-label={summary}>
    <div className={`relative rounded-md ${compact ? 'h-4' : 'h-10'}`} style={{ background: `linear-gradient(90deg, ${stops.join(', ')})` }}>
      {!compact && Array.from({ length: hours / 6 + 1 }, (_, index) => <span className={`absolute -bottom-6 text-[0.8125rem] text-faint tabular-nums ${index === 0 ? '' : index === hours / 6 ? '-translate-x-full' : '-translate-x-1/2'}`} key={index} style={{ left: at(index * 360) }}>{String(index * 6 % 24 || (index ? 24 : 0)).padStart(2, '0')}:00</span>)}
      {visible.map((bar) => <span className={`absolute bg-primary ${compact ? 'inset-y-1' : 'inset-y-2.5'} ${bar.open ? 'rounded-l' : 'rounded'}`} key={bar.start} style={{ left: at(bar.start), width: `max(3px, calc(${at(bar.end)} - ${at(bar.start)}))` }} title={bar.label} />)}
      {marks.map((mark) => <span className="absolute top-1/2 size-3 -translate-1/2 rotate-45 rounded-[2px] border-2 border-surface bg-ink" key={mark.key} style={{ left: at(mark.at) }} title={mark.label} />)}
      {now !== undefined && <span className={`absolute inset-y-0 w-0.5 -translate-x-1/2 bg-accent ${compact ? '' : '-top-1.5 -bottom-1'}`} style={{ left: at(now) }}>{!compact && <>
        <span className="absolute -top-1.5 left-1/2 size-3 -translate-x-1/2 rounded-full border-2 border-surface" style={{ background: 'var(--sun)' }} />
        <span className={`absolute -top-7 text-[0.8125rem] font-bold whitespace-nowrap text-accent ${now < 120 ? 'left-0' : now > hours * 60 - 120 ? 'right-0' : 'left-1/2 -translate-x-1/2'}`}>Now {String(Math.floor(now / 60) % 24).padStart(2, '0')}:{String(now % 60).padStart(2, '0')}</span>
      </>}</span>}
    </div>
  </div>;
}

export const shiftLabel = ({ checkInAt, checkOutAt }) => `${time(checkInAt)} to ${checkOutAt ? time(checkOutAt) : 'now'}`;
