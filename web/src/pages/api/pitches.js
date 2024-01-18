import connectDb from '../../mongodb';
import Pitch from '../../models/pitch';

export default async function handler(req, res) {
  try {
    await connectDb();

    if (req.method === 'GET') {
      const pitches = await Pitch.find();
      res.status(200).json(pitches);
    } else if (req.method === 'POST') {
      const { sportId, availabilityStatus } = req.body;
      const newPitch = new Pitch({ sportId, availabilityStatus });
      await newPitch.save();
      res.status(201).json(newPitch);
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
}
