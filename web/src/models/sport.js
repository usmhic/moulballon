import mongoose from 'mongoose';

const sportSchema = new mongoose.Schema({
  sportName: {
    type: String,
    required: true,
    unique: true,
  },
  // Other sport-related fields can be added here
});

const Sport = mongoose.model('Sport', sportSchema);

export default Sport;
