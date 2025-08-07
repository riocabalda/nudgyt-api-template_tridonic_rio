import mongoose from 'mongoose';
import dbConfig from '../config/db.config';

export default async () => {
  const response = await mongoose.connect(dbConfig.mongoDbUri!, {
    dbName: dbConfig.dbName
  });
  console.log(`Connected to ${response.connection.host}.`);
};
