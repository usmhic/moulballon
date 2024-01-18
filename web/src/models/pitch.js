import mongoose from 'mongoose';

const pitchSchema = new mongoose.Schema({
  sportId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Sport',
  },
  availabilityStatus: {
    type: String,
    enum: ['Available', 'Booked'],
    default: 'Available',
  },
  // Other pitch-related fields can be added here
});

const Pitch = mongoose.model('Pitch', pitchSchema);

export default Pitch;
