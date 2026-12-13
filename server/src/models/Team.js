import mongoose from 'mongoose';

const teamSchema = new mongoose.Schema(
  {
    organization: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      required: true
    },
    name: {
      type: String,
      required: [true, 'Team name is required.'],
      trim: true,
      minlength: [2, 'Team name must be at least 2 characters.'],
      maxlength: [80, 'Team name must be at most 80 characters.']
    },
    members: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
      }
    ]
  },
  { timestamps: true }
);

teamSchema.index({ organization: 1, name: 1 }, { unique: true });

export const Team = mongoose.model('Team', teamSchema);
