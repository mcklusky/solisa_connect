import { config as loadEnv } from 'dotenv';
loadEnv({ path: '.env.local' });
loadEnv();

const config = { schema: './src/db/schema.js', out: './src/db/migrations', dialect: 'postgresql', dbCredentials: { url: process.env.DATABASE_URL || '' } };
export default config;
