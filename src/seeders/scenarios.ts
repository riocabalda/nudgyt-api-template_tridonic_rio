import mongoose from 'mongoose';
import dbConfig from '../config/db.config';
import Scenario from '../models/scenario.model';
import scenarios from './data/scenarios.json';

export default async function seedScenarios(): Promise<void> {
  console.log('Seeding Scenarios...');

  try {
    await mongoose.connect(dbConfig.mongoDbUri!, {
      dbName: dbConfig.dbName
    });

    for (const scenario of scenarios) {
      await Scenario.findOneAndUpdate(
        { scenario_number: scenario.scenario_number },
        {
          simulation_link: scenario.simulation_link,
          title: scenario.title,
          summary: scenario.summary,
          thumbnail: scenario.thumbnail
        },
        { new: true, upsert: true }
      );
    }

    console.log('Scenarios seeded.');
  } catch (error) {
    console.error('Error seeding Scenarios:', error);
  } finally {
    await mongoose.disconnect();
  }
}
