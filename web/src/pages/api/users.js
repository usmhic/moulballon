import connectDb from '../../mongodb';
import User from '../../models/user';

export default async function handler(req, res) {
  try {
    await connectDb();

    if (req.method === 'GET') {
      const users = await User.find();
      res.status(200).json(users);
    } else if (req.method === 'POST') {
      const { username, email, password } = req.body;
      const newUser = new User({ username, email, password });
      await newUser.save();
      res.status(201).json(newUser);
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
}
