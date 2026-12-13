import { Organization } from '../models/Organization.js';
import { Membership, ORG_ROLES } from '../models/Membership.js';
import { User } from '../models/User.js';
import { AppError } from '../middleware/errorHandler.js';
import { listUserMemberships } from './authService.js';

// Per-organization in-process mutex to serialize admin membership mutations
// without requiring a MongoDB replica-set transaction.
const orgLocks = new Map();

async function withOrgLock(orgId, fn) {
  const key = String(orgId);
  const previous = orgLocks.get(key) || Promise.resolve();
  let release;
  const next = new Promise((resolve) => {
    release = resolve;
  });
  orgLocks.set(key, next);
  try {
    await previous;
    return await fn();
  } finally {
    release();
    if (orgLocks.get(key) === next) {
      orgLocks.delete(key);
    }
  }
}

export async function getOrganizationsForUser(userId) {
  return listUserMemberships(userId);
}

export async function createOrganizationWithAdmin({ name }, userId) {
  const organization = await Organization.create({
    name,
    createdBy: userId
  });

  try {
    const membership = await Membership.create({
      user: userId,
      organization: organization._id,
      role: 'admin'
    });

    return {
      _id: membership._id,
      role: membership.role,
      joinedAt: membership.joinedAt,
      organization: {
        _id: organization._id,
        name: organization.name,
        createdAt: organization.createdAt
      }
    };
  } catch (err) {
    await Organization.deleteOne({ _id: organization._id });
    throw err;
  }
}

export async function listOrganizationMembers(orgId) {
  const members = await Membership.find({ organization: orgId })
    .populate('user', '_id name email')
    .sort({ joinedAt: 1 })
    .lean();

  return members
    .filter((item) => item.user)
    .map((item) => ({
      _id: item._id,
      role: item.role,
      joinedAt: item.joinedAt,
      user: item.user
    }));
}

export async function addOrganizationMember(orgId, { email, role = 'member' }) {
  if (typeof email !== 'string' || !email.trim()) {
    throw new AppError(400, 'Member email is required.');
  }
  if (!ORG_ROLES.includes(role)) {
    throw new AppError(400, 'Role must be admin, lead, or member.');
  }

  const user = await User.findOne({ email: email.trim().toLowerCase() })
    .select('_id name email')
    .lean();

  if (!user) {
    throw new AppError(404, 'No registered user found with that email.');
  }

  const existing = await Membership.findOne({
    user: user._id,
    organization: orgId
  }).lean();

  if (existing) {
    throw new AppError(409, 'User is already a member of this organization.');
  }

  const membership = await Membership.create({
    user: user._id,
    organization: orgId,
    role
  });

  return {
    _id: membership._id,
    role: membership.role,
    joinedAt: membership.joinedAt,
    user
  };
}

async function ensureNotLastAdmin(orgId, targetMembership, actionLabel) {
  if (targetMembership.role !== 'admin') {
    return;
  }
  const adminCount = await Membership.countDocuments({
    organization: orgId,
    role: 'admin'
  });
  if (adminCount <= 1) {
    throw new AppError(400, `Cannot ${actionLabel} the last organization administrator.`);
  }
}

export async function updateOrganizationMemberRole(orgId, memberId, { role }) {
  if (!ORG_ROLES.includes(role)) {
    throw new AppError(400, 'Role must be admin, lead, or member.');
  }

  return withOrgLock(orgId, async () => {
    const membership = await Membership.findOne({
      _id: memberId,
      organization: orgId
    });

    if (!membership) {
      throw new AppError(404, 'Organization member not found.');
    }

    const previousRole = membership.role;
    if (role !== 'admin') {
      await ensureNotLastAdmin(orgId, membership, 'demote');
    }

    membership.role = role;
    await membership.save();

    if (previousRole === 'admin' && role !== 'admin') {
      const remainingAdmins = await Membership.countDocuments({
        organization: orgId,
        role: 'admin'
      });
      if (remainingAdmins < 1) {
        membership.role = previousRole;
        await membership.save();
        throw new AppError(400, 'Cannot demote the last organization administrator.');
      }
    }

    await membership.populate('user', '_id name email');

    return {
      _id: membership._id,
      role: membership.role,
      joinedAt: membership.joinedAt,
      user: membership.user
    };
  });
}

export async function removeOrganizationMember(orgId, memberId) {
  return withOrgLock(orgId, async () => {
    const membership = await Membership.findOne({
      _id: memberId,
      organization: orgId
    });

    if (!membership) {
      throw new AppError(404, 'Organization member not found.');
    }

    await ensureNotLastAdmin(orgId, membership, 'remove');
    await Membership.deleteOne({ _id: membership._id });

    if (membership.role === 'admin') {
      const remainingAdmins = await Membership.countDocuments({
        organization: orgId,
        role: 'admin'
      });
      if (remainingAdmins < 1) {
        await Membership.create({
          _id: membership._id,
          user: membership.user,
          organization: membership.organization,
          role: membership.role,
          joinedAt: membership.joinedAt
        });
        throw new AppError(400, 'Cannot remove the last organization administrator.');
      }
    }
  });
}
