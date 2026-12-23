import type { Hotel, SiteContent } from '../content/types';

/** Hotels ready to show: a card without a name is still being filled in. */
export const visibleHotels = (c: SiteContent) => c.stay.hotels.filter((h) => h.name.trim());

/** The shuttle stops at a hotel once it has a pickup spot or a departure time. */
export const hasShuttle = (h: Hotel) => !!(h.pickup.en.trim() || h.pickup.fr.trim() || h.goFrom || h.goTo);
