import Log, { LogType } from '../models/log.model';

async function createLog(log: LogType) {
  try {
    await Log.create(log);
  } catch (error) {
    console.error(error);
  }
}

export default { createLog };
