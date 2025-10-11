import * as dotenv from 'dotenv';
import { Config } from './types';

export function loadConfig(): Config {
  dotenv.config();

  const userId = process.env.USER_ID;
  const userPassword = process.env.USER_PASSWORD;
  const startUrl = process.env.START_URL;
  const csvFilename = process.env.CSV_FILENAME;

  if (!userId || !userPassword || !startUrl || !csvFilename) {
    throw new Error(
      'Missing required environment variables. Please check .env file.\n' +
      'Required: USER_ID, USER_PASSWORD, START_URL, CSV_FILENAME'
    );
  }

  return {
    userId,
    userPassword,
    startUrl,
    csvFilename,
  };
}
