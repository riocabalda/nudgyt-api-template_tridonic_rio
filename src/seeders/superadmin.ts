import mongoose from 'mongoose';
import bcrypt from 'bcrypt';
import dbConfig from '../config/db.config';
import User from '../models/user.model';
import seederConfig from '../config/seeder.config';

export default async function seedSuperAdmin(): Promise<void> {
  console.log('Seeding Super Admin...');

  const email = seederConfig.superAdminEmail;
  const password = seederConfig.superAdminPassword;

  try {
    await mongoose.connect(dbConfig.mongoDbUri!, {
      dbName: dbConfig.dbName
    });

    const hashedPassword: string = await bcrypt.hash(password, 10);

    const superAdmin = await User.findOneAndUpdate(
      { user_type: 'Super Admin' },
      {
        email,
        fullname: 'Super Admin',
        user_type: 'Super Admin',
        approved_at: new Date(),
        email_verified_at: new Date(),
        password: hashedPassword
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    if (superAdmin) {
      console.log('Super Admin seeded.');
    }
  } catch (error) {
    console.error('Error seeding Super Admin:', error);
  } finally {
    await mongoose.disconnect();
  }
}
