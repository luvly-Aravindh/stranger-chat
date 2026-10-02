export function notFound(req, res) {
  res.status(404).json({ error: 'Not found.' });
}

// Express recognises error handlers by their four arguments, so `next` must stay.
export function errorHandler(err, req, res, next) {
  // Malformed JSON bodies, oversized payloads, etc.
  if (err.type === 'entity.parse.failed' || err.type === 'entity.too.large') {
    return res.status(400).json({ error: 'Malformed request.' });
  }

  console.error('[http] Unhandled error:', err.message);
  // Never leak stack traces or internal details to clients.
  res.status(500).json({ error: 'Something went wrong.' });
}
