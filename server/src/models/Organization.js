import mongoose from 'mongoose';

const organizationSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Organization name is required.'],
      trim: true,
      minlength: [2, 'Organization name must be at least 2 characters.'],
      maxlength: [80, 'Organization name must be at most 80 characters.']
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    }
  },
  { timestamps: true }
);

export const Organization = mongoose.model('Organization', organizationSchema);
