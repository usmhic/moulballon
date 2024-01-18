import connectDb from '../../mongodb';
import ActivityGroup from '../../models/activityGroup';

export default async function handler(req, res) {
  try {
    await connectDb();

    if (req.method === 'GET') {
      const groups = await ActivityGroup.find();
      res.status(200).json(groups);
    } else if (req.method === 'POST') {
      const { groupName, sportId, creatorUserId } = req.body;
      const newGroup = new ActivityGroup({ groupName, sportId, creatorUserId });
      await newGroup.save();
      res.status(201).json(newGroup);
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
}
