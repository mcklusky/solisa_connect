'use client';

import DayBand from './day-band';
import { longDate, minutesOfDay, time } from './format';
import { useNow } from './use-api';

// The day band with the real hospital time, for the signed-out pages.
export default function HospitalClock() {
  const now = useNow();
  return <div className="min-h-32">{now && <><p className="font-semibold text-rail-ink">{longDate(now)}</p><DayBand now={minutesOfDay(now)} summary={`It is ${time(now)} at Solis Hospital`} /></>}</div>;
}
