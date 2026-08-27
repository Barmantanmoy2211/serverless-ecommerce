'use strict';

const { verifyToken } = require('../utils/jwt');
const { error } = require('../utils/response');
const { getUserById } = require('../services/dynamo');

function parseAuthHeader(headers) {
  const auth = headers?.authorization || headers?.Authorization || '';
  if (!auth.startsWith('Bearer ')) return null;
  return auth.slice(7);
}

async function authenticate(event) {
  const token = parseAuthHeader(event.headers);
  if (!token) return { error: error('Authentication required', 401) };

  try {
    const decoded = verifyToken(token);
    const user = await getUserById(decoded.userId);
    if (!user) return { error: error('User not found', 401) };
    return {
      user: {
        userId: user.userId,
        email: user.email,
        name: user.name,
        role: user.role,
      },
    };
  } catch {
    return { error: error('Invalid or expired token', 401) };
  }
}

function requireAdmin(user) {
  if (user.role !== 'ADMIN') return error('Admin access required', 403);
  return null;
}

module.exports = { authenticate, requireAdmin, parseAuthHeader };
