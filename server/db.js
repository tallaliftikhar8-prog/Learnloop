const mongoose = require('mongoose');

// Every document is sent to the client with `id` (no _id / __v)
mongoose.set('toJSON', {
  virtuals: true,
  versionKey: false,
  transform: (doc, ret) => { delete ret._id; }
});

async function connect() {
  const uri = process.env.MONGO_URI;
  if (!uri) throw new Error('MONGO_URI is missing. Add your MongoDB connection string to the .env file.');
  if (!uri.startsWith('mongodb://') && !uri.startsWith('mongodb+srv://')) {
    throw new Error('MONGO_URI must start with mongodb:// or mongodb+srv://.');
  }
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri, {
    dbName: process.env.MONGO_DB_NAME || 'learnloop',
    serverSelectionTimeoutMS: 12000,
    maxPoolSize: 10
  });
  console.log(`MongoDB connected -> ${mongoose.connection.name}`);
}

module.exports = { connect };
