import dotenv from 'dotenv';

dotenv.config();

const getEnv = (key: string, required: boolean = true): string => {
  const value = process.env[key];
  if (required && !value) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value || '';
};

export const config = {
  PORT: process.env.PORT || 4000,
  alchemy: {
    ethHttpUrl: getEnv('ALCHEMY_ETH_HTTP_URL', false),
    baseHttpUrl: getEnv('ALCHEMY_BASE_HTTP_URL', false),
  },
  ankr: {
    ethHttpUrl: getEnv('ANKR_ETH_HTTP_URL', false),
    baseHttpUrl: getEnv('ANKR_BASE_HTTP_URL', false),
  },
};
