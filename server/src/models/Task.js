import mongoose from 'mongoose';

export const TASK_PRIORITIES = ['low', 'medium', 'high'];
export const TASK_STATUSES = ['backlog', 'todo', 'in-progress', 'in-review', 'done'];

const taskSchema = new mongoose.Schema(
  {
    organization: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      required: true
    },
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: [true, 'Parent project is required.']
    },
    title: {
      type: String,
      required: [true, 'Task title is required.'],
      trim: true,
      minlength: [3, 'Task title must be at least 3 characters.'],
      maxlength: [120, 'Task title must be at most 120 characters.']
    },
    description: {
      type: String,
      trim: true,
      maxlength: [2000, 'Description must be at most 2000 characters.'],
      default: ''
    },
    assignee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },
    priority: {
      type: String,
      enum: {
        values: TASK_PRIORITIES,
        message: 'Priority must be low, medium, or high.'
      },
      default: 'medium',
      required: true
    },
    status: {
      type: String,
      enum: {
        values: TASK_STATUSES,
        message: 'Status must be backlog, todo, in-progress, in-review, or done.'
      },
      default: 'todo',
      required: true
    },
    dueDate: {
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

taskSchema.index({ organization: 1, status: 1 });
taskSchema.index({ organization: 1, project: 1 });
taskSchema.index({ organization: 1, assignee: 1 });

export const Task = mongoose.model('Task', taskSchema);
