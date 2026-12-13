import mongoose from 'mongoose';

export const ORG_ROLES = ['admin', 'lead', 'member'];

const membershipSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    organization: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      required: true
    },
    role: {
      type: String,
      enum: {
        values: ORG_ROLES,
        message: 'Role must be admin, lead, or member.'
      },
      default: 'member',
      required: true
    },
    joinedAt: {
      type: Date,
      default: Date.now
    }
  },
  { timestamps: true }
);

membershipSchema.index({ user: 1, organization: 1 }, { unique: true });
membershipSchema.index({ organization: 1, role: 1 });

export const Membership = mongoose.model('Membership', membershipSchema);
