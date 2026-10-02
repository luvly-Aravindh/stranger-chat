export const MAX_MESSAGE_LENGTH = 1000;

export const REPORT_REASONS = Object.freeze(['harassment', 'spam', 'inappropriate', 'other']);

/** Events the client is allowed to emit. Anything else is rejected. */
export const CLIENT_EVENTS = Object.freeze({
  FIND_STRANGER: 'find_stranger',
  SEND_MESSAGE: 'send_message',
  TYPING: 'typing',
  STOP_TYPING: 'stop_typing',
  NEXT_STRANGER: 'next_stranger',
  REPORT_USER: 'report_user',
  BLOCK_USER: 'block_user',
  LEAVE_CHAT: 'leave_chat',
});

export const SERVER_EVENTS = Object.freeze({
  SEARCHING: 'searching',
  MATCHED: 'matched',
  RECEIVE_MESSAGE: 'receive_message',
  STRANGER_TYPING: 'stranger_typing',
  STRANGER_STOP_TYPING: 'stranger_stop_typing',
  STRANGER_DISCONNECTED: 'stranger_disconnected',
  CHAT_ENDED: 'chat_ended',
  ERROR: 'error',
});

/** Error codes sent to the client with user-friendly messages. */
export const ERRORS = Object.freeze({
  INVALID_EVENT: 'This action is not supported.',
  INVALID_MESSAGE: 'That message could not be sent.',
  EMPTY_MESSAGE: 'You cannot send an empty message.',
  MESSAGE_TOO_LONG: `Messages can be at most ${MAX_MESSAGE_LENGTH} characters.`,
  NOT_IN_CHAT: 'You are not connected to a stranger right now.',
  ALREADY_CHATTING: 'You are already in a chat.',
  NO_TARGET: 'There is no stranger to apply this to.',
  INVALID_REASON: 'Please choose a valid reason.',
  RATE_LIMITED: 'You are doing that too fast. Please slow down.',
  MATCH_TIMEOUT: 'No strangers are available right now. Please try again in a moment.',
  REPORTS_UNAVAILABLE: 'Reports are temporarily unavailable. Please try again later.',
  SERVER_ERROR: 'Something went wrong. Please try again.',
});
