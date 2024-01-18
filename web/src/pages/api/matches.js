import connectDb from '../../mongodb';
import Match from '../../models/match';

export default async function handler(req, res) {
  try {
    await connectDb();

    if (req.method === 'GET') {
      const matches = await Match.find();
      res.status(200).json(matches);
    } else if (req.method === 'POST') {
      const { groupId, scheduledDateTime } = req.body;
      const newMatch = new Match({ groupId, scheduledDateTime });
      await newMatch.save();
      res.status(201).json(newMatch);
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
}
