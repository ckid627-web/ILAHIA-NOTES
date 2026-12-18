export class AppError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function notFoundHandler(_req, res) {
  res.status(404).json({ message: 'Route not found.' });
}

export function errorHandler(err, _req, res, _next) {
  if (err?.code === 'LIMIT_FILE_SIZE') {
    return res.status(413).json({ message: 'PDF file exceeds the maximum allowed size.' });
  }

  if (err instanceof AppError) {
    return res.status(err.status).json({ message: err.message });
  }

  // Handle common PostgreSQL integrity errors cleanly without leaking SQL internals
  if (err?.code === '23505') {
    return res.status(409).json({ message: 'A record with that value already exists.' });
  }
  if (err?.code === '23503') {
    return res.status(409).json({
      message: 'Operation blocked by related academic records or missing reference.',
    });
  }
  if (err?.code === '23514' || err?.code === '22P02') {
    return res.status(400).json({ message: 'One or more values are invalid or out of range.' });
  }

  console.error('[API ERROR]', err);
  return res.status(500).json({ message: 'An unexpected server error occurred.' });
}
