import { createHash, timingSafeEqual } from 'node:crypto';

const digest = (value) => createHash('sha256').update(value).digest();

/**
 * Protects moderator-only routes with a bearer token from ADMIN_API_KEY.
 * When no key is configured the route behaves as if it does not exist.
 */
export function requireAdmin(adminApiKey) {
  return (req, res, next) => {
    if (!adminApiKey) return res.status(404).json({ error: 'Not found.' });

    const header = req.get('authorization') || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : '';
    // Compare fixed-length digests so the check is constant-time.
    if (!token || !timingSafeEqual(digest(token), digest(adminApiKey))) {
      return res.status(401).json({ error: 'Unauthorized.' });
    }
    next();
  };
}
