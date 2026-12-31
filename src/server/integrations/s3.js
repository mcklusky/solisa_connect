import { S3Client, GetObjectCommand, PutObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { httpError } from '../http';

const EXPIRES_IN = 300;

function storage() {
  if (!process.env.AWS_S3_BUCKET || !process.env.AWS_REGION) throw httpError(503, 'S3 storage is not configured');
  return { client: new S3Client({ region: process.env.AWS_REGION }), Bucket: process.env.AWS_S3_BUCKET };
}

export async function createUploadUrl({ key, contentType, contentLength }) {
  const { client, Bucket } = storage();
  if (contentLength > 10 * 1024 * 1024) throw httpError(413, 'File exceeds the 10 MB upload limit');
  return getSignedUrl(client, new PutObjectCommand({ Bucket, Key: key, ContentType: contentType, ServerSideEncryption: 'AES256' }), { expiresIn: EXPIRES_IN });
}

export async function createDownloadUrl({ key }) {
  const { client, Bucket } = storage();
  // Always a download: uploaded files are never rendered as pages.
  const filename = key.split('/').pop().replace(/^[0-9a-f-]{36}-/, '').replace(/[^a-zA-Z0-9._-]/g, '_');
  return getSignedUrl(client, new GetObjectCommand({ Bucket, Key: key, ResponseContentDisposition: `attachment; filename="${filename}"` }), { expiresIn: EXPIRES_IN });
}
