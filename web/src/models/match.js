import mongoose from 'mongoose';

const matchSchema = new mongoose.Schema({
  groupId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'ActivityGroup',
  },
  scheduledDateTime: {
    type: Date,
    required: true,
  },
  created_at: {
    type: Date,
    default: Date.now,
  },
  // Other match-related fields can be added here
});

const Match = mongoose.model('Match', matchSchema);

export default Match;
