import createHttpError from 'http-errors';
import Setting from '../../models/setting.model';
import { ClientSession } from 'mongoose';
import { convertMilliseconds } from '../../utils/metric-date-and-time-helpers';
import TimeAdjustment from '../../models/time-adjustment.model';

async function addTime(timeInMS: number, session?: ClientSession) {
  const setting = await Setting.findOne().session(session || null);

  if (!setting) {
    throw createHttpError.NotFound('Settings not found.');
  }

  const timeAdjustment = await new TimeAdjustment({
    time_change: timeInMS,
    type: 'add'
  }).save({ session });

  if (!timeAdjustment) {
    throw createHttpError.InternalServerError(
      'Failed to add time adjustment.'
    );
  }

  setting.total_time += timeInMS;

  await setting.save({ session });

  return setting;
}

async function deductTime(timeInMS: number, session?: ClientSession) {
  const setting = await Setting.findOne().session(session || null);

  if (!setting) {
    throw createHttpError.NotFound('Settings not found.');
  }

  const timeAdjustment = await new TimeAdjustment({
    time_change: timeInMS,
    type: 'deduct'
  }).save({ session });

  if (!timeAdjustment) {
    throw createHttpError.InternalServerError(
      'Failed to deduct time adjustment.'
    );
  }

  setting.total_time -= timeInMS;

  await setting.save({ session });

  return setting;
}

async function getSetting() {
  const setting = await Setting.findOne().lean();

  if (!setting) {
    throw createHttpError.NotFound('Settings not found.');
  }

  const overAllTotalMinutes = convertMilliseconds(
    setting.total_time,
    false
  );

  return {
    ...setting,
    formatted_total_time: overAllTotalMinutes.timeString
  };
}

export default {
  addTime,
  deductTime,
  getSetting
};
