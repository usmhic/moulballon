import connectDb from '../../mongodb';
import Sport from '../../models/sport';

export default async function handler(req, res) {
  try {
    await connectDb();

    if (req.method === 'GET') {
      const sports = await Sport.find();
      res.status(200).json(sports);
    } else if (req.method === 'POST') {
      const { sportName } = req.body;
      const newSport = new Sport({ sportName });
      await newSport.save();
      res.status(201).json(newSport);
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
}
