import type { Hotel, SiteContent } from '../content/types';

/** Hotels ready to show: a card without a name is still being filled in. */
export const visibleHotels = (c: SiteContent) => c.stay.hotels.filter((h) => h.name.trim());

/** Hotels saved before the switch existed count as stops. */
export const hasShuttle = (h: Hotel) => h.shuttle !== false;

/** "16:00" + 2h → "18:00", wrapping past midnight. */
export function plusTwoHours(hhmm: string): string {
  const [h, m] = hhmm.split(':');
  return m === undefined ? '' : `${String((Number(h) + 2) % 24).padStart(2, '0')}:${m}`;
}
