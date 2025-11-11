// config/envConfig.js
export const environments = {
  live: {
    baseUrl: 'https://www.ozstickerprinting.com/',
  },
  dev: {
    baseUrl: 'https://dev.ozstickerprinting.com/',
  },
};

// Detect environment from ENV variable (default: live)
const ENV = process.env.ENV || 'live';
export const currentEnv = environments[ENV];
console.log(`🌍 Running tests on: ${ENV.toUpperCase()} (${currentEnv.baseUrl})`);
