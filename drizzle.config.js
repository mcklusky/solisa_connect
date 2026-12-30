import 'dotenv/config';
const config = { schema: './src/db/schema.js', out: './src/db/migrations', dialect: 'postgresql', dbCredentials: { url: process.env.DATABASE_URL || '' } };
export default config;
