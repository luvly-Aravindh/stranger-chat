import { MAX_MESSAGE_LENGTH, REPORT_REASONS } from './constants.js';

// C0/C1 control characters except tab (\u0009) and newline (\u000A).
const CONTROL_CHARS = /[\u0000-\u0008\u000B-\u001F\u007F-\u009F]/g;
// Bidirectional overrides and zero-width characters used to spoof or hide text.
const INVISIBLE_CHARS = /[\u200B-\u200F\u202A-\u202E\u2060-\u2064\u2066-\u2069\uFEFF]/g;

export function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

/**
 * Validates and normalises chat message text.
 * Messages are rendered as plain text by React, so HTML does not need to be
 * escaped here — we only remove characters that are invisible or abusive.
 * @returns {{ok: true, text: string} | {ok: false, code: string}}
 */
export function sanitizeMessage(payload) {
  if (!isPlainObject(payload) || typeof payload.text !== 'string') {
    return { ok: false, code: 'INVALID_MESSAGE' };
  }
  // Cheap guard before doing any regex work on huge strings.
  if (payload.text.length > MAX_MESSAGE_LENGTH * 2) return { ok: false, code: 'MESSAGE_TOO_LONG' };

  const text = payload.text
    .normalize('NFC')
    .replace(/\r\n?/g, '\n')
    .replace(CONTROL_CHARS, '')
    .replace(INVISIBLE_CHARS, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  if (!text) return { ok: false, code: 'EMPTY_MESSAGE' };
  if ([...text].length > MAX_MESSAGE_LENGTH) return { ok: false, code: 'MESSAGE_TOO_LONG' };
  return { ok: true, text };
}

export function validateReportReason(payload) {
  return isPlainObject(payload) && REPORT_REASONS.includes(payload.reason) ? payload.reason : null;
}
