import mongoose from 'mongoose';
import dbConfig from '../config/db.config';
import Setting from '../models/setting.model';
import TimeAdjustment from '../models/time-adjustment.model';

async function migrateTimeAdjustments(): Promise<void> {
  console.log('Starting time adjustments migration...');

  try {
    // Connect to MongoDB
    await mongoose.connect(dbConfig.mongoDbUri!, {
      dbName: dbConfig.dbName
    });

    // Get all settings documents
    const settings = await Setting.find().lean();
    console.log(
      `Found ${settings.length} settings documents to process`
    );

    let totalMigrated = 0;
    let totalSkipped = 0;

    // Process each settings document
    for (const setting of settings) {
      if (
        !setting.time_adjustments ||
        setting.time_adjustments.length === 0
      ) {
        console.log(
          'No time adjustments found in this settings document'
        );
        continue;
      }

      console.log(
        `Processing ${setting.time_adjustments.length} time adjustments`
      );

      // Process each time adjustment
      for (const adjustment of setting.time_adjustments) {
        // Check if this adjustment already exists in TimeAdjustment collection
        const existingAdjustment = await TimeAdjustment.findOne({
          time_change: adjustment.time_change,
          type: adjustment.type,
          created_at: adjustment.created_at
        });

        if (existingAdjustment) {
          console.log('Skipping duplicate adjustment');
          totalSkipped++;
          continue;
        }

        // Create new time adjustment
        await TimeAdjustment.create({
          time_change: adjustment.time_change,
          type: adjustment.type,
          created_at: adjustment.created_at,
          updated_at: adjustment.updated_at
        });

        totalMigrated++;
      }
    }

    console.log('Migration completed successfully!');
    console.log(`Total adjustments migrated: ${totalMigrated}`);
    console.log(
      `Total adjustments skipped (duplicates): ${totalSkipped}`
    );
  } catch (error) {
    console.error('Error during migration:', error);
    throw error;
  } finally {
    await mongoose.disconnect();
  }
}

// Run the migration
migrateTimeAdjustments()
  .then(() => {
    console.log('Migration script completed');
    process.exit(0);
  })
  .catch((error) => {
    console.error('Migration script failed:', error);
    process.exit(1);
  });
