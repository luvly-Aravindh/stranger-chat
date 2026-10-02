/**
 * Small sliding-window rate limiter for Socket.IO events.
 * `consume(key)` returns false once `max` hits happen within `windowMs`.
 */
export function createRateLimiter({ windowMs, max }) {
  const hits = new Map();

  return {
    consume(key, now = Date.now()) {
      const recent = (hits.get(key) ?? []).filter((time) => now - time < windowMs);
      if (recent.length >= max) {
        hits.set(key, recent);
        return false;
      }
      recent.push(now);
      hits.set(key, recent);
      return true;
    },

    reset(key) {
      hits.delete(key);
    },
  };
}
