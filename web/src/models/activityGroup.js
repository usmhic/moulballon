import mongoose from 'mongoose';

const activityGroupSchema = new mongoose.Schema({
  groupName: {
    type: String,
    required: true,
  },
  sportId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Sport',
  },
  creatorUserId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
  created_at: {
    type: Date,
    default: Date.now,
  },
  // Other group-related fields can be added here
});

const ActivityGroup = mongoose.model('ActivityGroup', activityGroupSchema);

export default ActivityGroup;
