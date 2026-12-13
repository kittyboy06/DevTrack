import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';
import { Membership } from '../models/Membership.js';
import { AppError } from '../middleware/errorHandler.js';

const BCRYPT_ROUNDS = 10;

function signAuthToken(userId, config) {
  return jwt.sign({ sub: String(userId) }, config.jwtSecret, {
    expiresIn: config.jwtExpiresIn
  });
}

function formatSafeUser(userDoc) {
  return {
    _id: userDoc._id,
    name: userDoc.name,
    email: userDoc.email,
    createdAt: userDoc.createdAt
  };
}

export async function listUserMemberships(userId) {
  const rows = await Membership.find({ user: userId })
    .populate('organization', '_id name createdAt')
    .sort({ joinedAt: 1 })
    .lean();

  return rows
    .filter((row) => row.organization)
    .map((row) => ({
      _id: row._id,
      role: row.role,
      joinedAt: row.joinedAt,
      organization: {
        _id: row.organization._id,
        name: row.organization.name,
        createdAt: row.organization.createdAt
      }
    }));
}

export async function registerUser({ name, email, password }, config) {
  if (typeof password !== 'string' || password.length < 8 || password.length > 128) {
    throw new AppError(400, 'Password must be between 8 and 128 characters.');
  }
  if (typeof email !== 'string' || !email.trim()) {
    throw new AppError(400, 'Email is required.');
  }

  const normalizedEmail = email.trim().toLowerCase();
  const existing = await User.findOne({ email: normalizedEmail }).lean();
  if (existing) {
    throw new AppError(409, 'An account with this email already exists.');
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  const created = await User.create({
    name,
    email: normalizedEmail,
    passwordHash
  });

  const token = signAuthToken(created._id, config);
  return {
    token,
    user: formatSafeUser(created),
    memberships: []
  };
}

export async function loginUser({ email, password }, config) {
  if (typeof email !== 'string' || typeof password !== 'string' || !email.trim() || !password) {
    throw new AppError(400, 'Email and password are required.');
  }

  const normalizedEmail = email.trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail }).select('+passwordHash');
  if (!user) {
    throw new AppError(401, 'Invalid email or password.');
  }

  const isMatch = await bcrypt.compare(password, user.passwordHash);
  if (!isMatch) {
    throw new AppError(401, 'Invalid email or password.');
  }

  const token = signAuthToken(user._id, config);
  const memberships = await listUserMemberships(user._id);

  return {
    token,
    user: formatSafeUser(user),
    memberships
  };
}

export async function getCurrentProfile(user) {
  const memberships = await listUserMemberships(user._id);
  return {
    user,
    memberships
  };
}
