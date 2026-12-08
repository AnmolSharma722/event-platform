import mongoose from 'mongoose';

// A copy of the label and type is stored with every answer, so old
// registrations stay readable even after the organizer edits the form.
const answerSchema = new mongoose.Schema(
  {
    fieldId: String,
    label: String,
    type: { type: String },
    value: mongoose.Schema.Types.Mixed,
  },
  { _id: false }
);

const registrationSchema = new mongoose.Schema(
  {
    registrationId: { type: String, required: true, unique: true },
    event: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true },
    organization: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization', required: true },
    ticketCategoryId: { type: mongoose.Schema.Types.ObjectId, required: true },
    ticketCategoryName: { type: String, required: true },
    // Copied out of the answers so they can be searched and indexed.
    name: { type: String, required: true },
    email: { type: String, required: true, lowercase: true },
    phone: { type: String, default: '' },
    answers: [answerSchema],
    emailStatus: { type: String, enum: ['pending', 'sent', 'failed', 'logged'], default: 'pending' },
  },
  { timestamps: true }
);

registrationSchema.index({ event: 1, email: 1 }, { unique: true }); // one registration per email
registrationSchema.index({ event: 1, createdAt: -1 });
registrationSchema.index({ organization: 1, createdAt: -1 });

export const Registration = mongoose.model('Registration', registrationSchema);
