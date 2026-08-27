'use strict';

const SENSITIVE_KEYS = ['password', 'passwordHash', 'token', 'authorization'];

function sanitize(obj) {
  if (!obj || typeof obj !== 'object') return obj;
  const copy = { ...obj };
  for (const key of SENSITIVE_KEYS) {
    if (key in copy) delete copy[key];
  }
  return copy;
}

function log(level, message, meta = {}) {
  const entry = {
    level,
    message,
    timestamp: new Date().toISOString(),
    ...sanitize(meta),
  };
  console.log(JSON.stringify(entry));
}

module.exports = {
  info: (msg, meta) => log('INFO', msg, meta),
  warn: (msg, meta) => log('WARN', msg, meta),
  error: (msg, meta) => log('ERROR', msg, meta),
};
