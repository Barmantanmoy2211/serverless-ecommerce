'use strict';

const { v4: uuidv4 } = require('uuid');
const { success, error } = require('../utils/response');
const { validateRegister, validateLogin } = require('../utils/validation');
const { hashPassword, comparePassword } = require('../utils/bcrypt');
const { signToken } = require('../utils/jwt');
const { getUserByEmail, getUserById, createUser } = require('../services/dynamo');
const { authenticate } = require('../middleware/auth');
const logger = require('../utils/logger');

function sanitizeUser(user) {
  const { passwordHash, ...safe } = user;
  return safe;
}

async function register(body) {
  const validationError = validateRegister(body);
  if (validationError) return error(validationError);

  const email = body.email.toLowerCase().trim();
  const existing = await getUserByEmail(email);
  if (existing) return error('Email already registered', 409);

  const passwordHash = await hashPassword(body.password);
  const user = {
    userId: uuidv4(),
    email,
    name: body.name.trim(),
    passwordHash,
    role: 'CUSTOMER',
    createdAt: new Date().toISOString(),
  };

  await createUser(user);
  logger.info('User registered', { userId: user.userId, email: user.email });

  const token = signToken({ userId: user.userId, role: user.role });
  return success({
    token,
    user: { userId: user.userId, email: user.email, name: user.name, role: user.role },
  }, 201);
}

async function login(body) {
  const validationError = validateLogin(body);
  if (validationError) return error(validationError);

  const email = body.email.toLowerCase().trim();
  const user = await getUserByEmail(email);
  if (!user) return error('Invalid email or password', 401);

  const valid = await comparePassword(body.password, user.passwordHash);
  if (!valid) return error('Invalid email or password', 401);

  logger.info('User logged in', { userId: user.userId });

  const token = signToken({ userId: user.userId, role: user.role });
  return success({
    token,
    user: { userId: user.userId, email: user.email, name: user.name, role: user.role },
  });
}

async function me(event) {
  const auth = await authenticate(event);
  if (auth.error) return auth.error;
  return success({ user: auth.user });
}

module.exports = { register, login, me };
