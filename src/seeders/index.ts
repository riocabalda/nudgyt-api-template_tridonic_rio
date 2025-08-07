import seedSuperAdmin from './superadmin';
import seedScenarios from './scenarios';
import seedSetting from './setting';

async function seedDatabase(): Promise<void> {
  const args = process.argv.slice(2); // Get command-line arguments
  const seedTypes = new Set(args); // Use a Set to handle duplicates

  const validSeedTypes = new Set([
    'superadmin',
    'scenarios',
    'setting'
  ]);

  const invalidSeedTypes = [...seedTypes].filter(
    (type) => !validSeedTypes.has(type)
  );

  if (invalidSeedTypes.length > 0) {
    console.error(
      `Invalid seed type(s): ${invalidSeedTypes.join(
        ', '
      )}. Valid types are ${[...validSeedTypes].join(', ')}.`
    );
    process.exit(1);
  }

  if (seedTypes.size === 0) {
    console.error(
      `No valid seed type provided. Use ${[...validSeedTypes]
        .map((type) => `"${type}"`)
        .join(', ')}.`
    );
    process.exit(1);
  }

  if (seedTypes.has('superadmin')) {
    await seedSuperAdmin();
  }

  if (seedTypes.has('scenarios')) {
    await seedScenarios();
  }

  if (seedTypes.has('setting')) {
    await seedSetting();
  }
}

seedDatabase().catch((error) => {
  console.error('Error during seeding:', error);
  process.exit(1);
});
