import connectDb from '../../mongodb';
import Reservation from '../../models/reservation';

export default async function handler(req, res) {
  try {
    await connectDb();

    if (req.method === 'GET') {
      const reservations = await Reservation.find();
      res.status(200).json(reservations);
    } else if (req.method === 'POST') {
      const { userId, pitchId, reservedDateTime } = req.body;
      const newReservation = new Reservation({ userId, pitchId, reservedDateTime });
      await newReservation.save();
      res.status(201).json(newReservation);
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
}
