// mongodb.js
import mongoose from 'mongoose';

const uri = process.env.MONGODB_URI;
const options = {
  useNewUrlParser: true,
  useUnifiedTopology: true,
};

let connection;

const connectDb = async () => {
  if (!connection) {
    connection = await mongoose.connect(uri, options);
  }
  return connection.connection.db;
};

export default connectDb;
