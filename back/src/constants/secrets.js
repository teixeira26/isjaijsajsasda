export const SECRETS_ENVS = {
  DEVELOPMENT: 'development',
  PRODUCTION: 'production',
  TESTING: 'testing'
};

export const SECRETS_FILE_PER_ENV = {
  [SECRETS_ENVS.DEVELOPMENT]: '.env.development',
  [SECRETS_ENVS.PRODUCTION]: '.env',
  [SECRETS_ENVS.TESTING]: '.env.test'
};
