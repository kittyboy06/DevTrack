import mongoose from 'mongoose';

export const ACTIVITY_RESOURCE_TYPES = ['project', 'task'];
export const ACTIVITY_ACTIONS = [
  'project.created',
  'project.updated',
  'project.archived',
  'task.created',
  'task.updated',
  'task.status_changed',
  'task.assigned',
  'task.deleted'
];

const activitySchema = new mongoose.Schema(
  {
    organization: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      required: true
    },
    actor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    resourceType: {
      type: String,
      enum: ACTIVITY_RESOURCE_TYPES,
      required: true
    },
    resourceId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true
    },
    action: {
      type: String,
      enum: ACTIVITY_ACTIONS,
      required: true
    },
    summary: {
      type: String,
      required: true,
      trim: true,
      maxlength: 300
    },
    changes: {
      type: mongoose.Schema.Types.Mixed,
      default: undefined
    },
    createdAt: {
      type: Date,
      default: Date.now
    }
  },
  { versionKey: false }
);

activitySchema.index({ organization: 1, createdAt: -1 });

export const Activity = mongoose.model('Activity', activitySchema);
