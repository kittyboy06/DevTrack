import mongoose from 'mongoose';

export const PROJECT_STATUSES = ['planned', 'active', 'paused', 'complete'];

const projectSchema = new mongoose.Schema(
  {
    organization: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      required: true
    },
    team: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Team',
      required: [true, 'Owning team is required.']
    },
    name: {
      type: String,
      required: [true, 'Project name is required.'],
      trim: true,
      minlength: [2, 'Project name must be at least 2 characters.'],
      maxlength: [120, 'Project name must be at most 120 characters.']
    },
    description: {
      type: String,
      trim: true,
      maxlength: [1000, 'Description must be at most 1000 characters.'],
      default: ''
    },
    status: {
      type: String,
      enum: {
        values: PROJECT_STATUSES,
        message: 'Status must be planned, active, paused, or complete.'
      },
      default: 'planned',
      required: true
    },
    isArchived: {
      type: Boolean,
      default: false
    },
    targetDate: {
      type: Date,
      default: null
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    }
  },
  { timestamps: true }
);

projectSchema.index({ organization: 1, isArchived: 1, status: 1 });
projectSchema.index({ organization: 1, team: 1 });

export const Project = mongoose.model('Project', projectSchema);
