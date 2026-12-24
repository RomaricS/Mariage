import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { motion, useInView, useReducedMotion } from 'framer-motion';
import { ChevronLeft } from './Icons';

export interface CarouselLabels {
  region: string;
  prev: string;
  next: string;
  photo: (n: number) => string;
}

/**
 * Cover-flow carousel: the current photo faces front, its neighbours turn away on either side.
 * Turns on its own while on screen, pauses on hover or focus, and follows arrows, dots, swipes,
 * the keyboard and clicks on a side photo. With reduced motion it only moves when asked.
 */
export function StoryCarousel({ photos, labels }: { photos: string[]; labels: CarouselLabels }) {
  const n = photos.length;
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const visible = useInView(ref, { amount: 0.5 });
  const reduce = useReducedMotion();
  const go = (i: number) => setActive(((i % n) + n) % n);

  // `active` is a dependency so a manual move restarts the wait before the next turn.
  useEffect(() => {
    if (reduce || paused || !visible || n < 2) return;
    const id = setTimeout(() => setActive((a) => (a + 1) % n), 4500);
    return () => clearTimeout(id);
  }, [reduce, paused, visible, n, active]);

  /** Signed distance from the front photo: 0 in front, ±1 beside it, further ones hidden. */
  const offset = (i: number) => {
    let d = (((i - active) % n) + n) % n;
    if (d > n / 2) d -= n;
    return d;
  };

  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'ArrowLeft') go(active - 1);
    else if (e.key === 'ArrowRight') go(active + 1);
    else return;
    e.preventDefault();
  };

  if (!n) return null;
  return (
    <div
      ref={ref}
      className="carousel"
      role="region"
      aria-roledescription="carousel"
      aria-label={labels.region}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <motion.div
        className="carousel__stage"
        tabIndex={0}
        onKeyDown={onKey}
        onPanEnd={(_, info) => {
          if (info.offset.x < -50) go(active + 1);
          else if (info.offset.x > 50) go(active - 1);
        }}
      >
        {photos.map((src, i) => {
          const d = offset(i);
          const far = Math.abs(d);
          return (
            <motion.button
              key={i}
              type="button"
              className="carousel__card"
              aria-label={labels.photo(i + 1)}
              aria-current={d === 0 ? 'true' : undefined}
              tabIndex={-1}
              onClick={() => go(i)}
              initial={false}
              animate={{
                x: `${d * 72}%`,
                z: -far * 260,
                rotateY: d * -42,
                scale: 1 - Math.min(far, 2) * 0.14,
                opacity: far > 1 ? 0 : 1,
                filter: `brightness(${d === 0 ? 1 : 0.78})`,
              }}
              transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 110, damping: 20 }}
              style={{ zIndex: 10 - far, pointerEvents: far > 1 ? 'none' : undefined }}
            >
              <img src={src} alt="" draggable={false} />
            </motion.button>
          );
        })}
      </motion.div>

      {n > 1 && (
        <div className="carousel__controls">
          <button type="button" className="carousel__arrow" aria-label={labels.prev} onClick={() => go(active - 1)}>
            <ChevronLeft size={22} />
          </button>
          <div className="carousel__dots">
            {photos.map((_, i) => (
              <button key={i} type="button" className="carousel__dot" aria-label={labels.photo(i + 1)} aria-pressed={i === active} onClick={() => go(i)} />
            ))}
          </div>
          <button type="button" className="carousel__arrow carousel__arrow--next" aria-label={labels.next} onClick={() => go(active + 1)}>
            <ChevronLeft size={22} />
          </button>
        </div>
      )}
    </div>
  );
}
