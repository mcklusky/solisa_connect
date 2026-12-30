import { config } from 'dotenv';
config({ path: '.env.local' });
config();

const required = ['DATABASE_URL', 'AUTH_SECRET', 'NEXTAUTH_URL'];
const productionServices = ['AWS_REGION', 'AWS_S3_BUCKET', 'AWS_ACCESS_KEY_ID', 'AWS_SECRET_ACCESS_KEY', 'ABLY_API_KEY'];
const missing = required.filter((key) => !process.env[key]);
const optionalServicesMissing = productionServices.filter((key) => !process.env[key]);
if (missing.length) { console.error(`Missing required environment variables: ${missing.join(', ')}`); process.exit(1); }
console.log(`Required environment configured: ${required.join(', ')}`);
if (optionalServicesMissing.length) console.warn(`Optional service configuration missing: ${optionalServicesMissing.join(', ')}`);
else console.log('S3 and Ably service configuration detected.');
