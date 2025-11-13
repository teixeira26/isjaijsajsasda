import { NODE_ENVS } from '#constants/envs.js';

export const isDevelopmentEnv = () => process.env.NODE_ENV === NODE_ENVS.DEVELOPMENT;

export const isTestingEnv = () => process.env.NODE_ENV === NODE_ENVS.TESTING;
