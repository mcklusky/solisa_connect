import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

export async function createUploadUrl({ key, contentType, contentLength }) { if (!process.env.AWS_S3_BUCKET || !process.env.AWS_REGION) { const error = new Error('S3 storage is not configured'); error.status = 503; throw error; } if (contentLength > 10 * 1024 * 1024) { const error = new Error('File exceeds the 10 MB upload limit'); error.status = 413; throw error; } const client = new S3Client({ region: process.env.AWS_REGION }); const command = new PutObjectCommand({ Bucket: process.env.AWS_S3_BUCKET, Key: key, ContentType: contentType, ServerSideEncryption: 'AES256' }); return getSignedUrl(client, command, { expiresIn: 300 }); }
