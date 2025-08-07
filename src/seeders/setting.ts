import mongoose from 'mongoose';
import dbConfig from '../config/db.config';
import Setting from '../models/setting.model';
import { isEmpty } from 'lodash';

export default async function seedSetting(): Promise<void> {
  console.log('Seeding Setting...');

  try {
    await mongoose.connect(dbConfig.mongoDbUri!, {
      dbName: dbConfig.dbName
    });

    const settings = await Setting.findOne();

    if (!isEmpty(settings)) {
      console.error(
        'Error: Settings document already exists. No new settings were seeded.'
      );
      process.exit(1);
    }

    await Setting.create({ total_time: 0 });

    console.log('Setting seeded.');
  } catch (error) {
    console.error('Error seeding Setting:', error);
  } finally {
    await mongoose.disconnect();
  }
}
