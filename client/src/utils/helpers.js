// Base URL of the backend. Used for both Socket.IO and the small REST API.
export const SERVER_URL = (import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000').replace(/\/+$/, '');

if (import.meta.env.PROD && !import.meta.env.VITE_SOCKET_URL) {
  console.warn('VITE_SOCKET_URL is not set; falling back to http://localhost:5000.');
}

// Keep in sync with MAX_MESSAGE_LENGTH on the server.
export const MAX_MESSAGE_LENGTH = 1000;

export const REPORT_REASONS = [
  { value: 'harassment', label: 'Harassment' },
  { value: 'spam', label: 'Spam' },
  { value: 'inappropriate', label: 'Inappropriate content' },
  { value: 'other', label: 'Other' },
];

const timeFormatter = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' });

export function formatTime(timestamp) {
  return timeFormatter.format(new Date(timestamp));
}

export function createId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function pluralize(count, singular, plural = `${singular}s`) {
  return `${count} ${count === 1 ? singular : plural}`;
}
