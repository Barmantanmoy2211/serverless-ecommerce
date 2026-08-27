'use strict';

const { S3Client, PutObjectCommand, DeleteObjectCommand, GetObjectCommand } = require('@aws-sdk/client-s3');
const { getSignedUrl } = require('@aws-sdk/s3-request-presigner');
const { v4: uuidv4 } = require('uuid');

const s3 = new S3Client({});
const BUCKET = process.env.PRODUCT_IMAGES_BUCKET;

async function uploadProductImage(buffer, contentType, filename) {
  if (!BUCKET || process.env.SKIP_S3 === 'true') {
    return null;
  }
  try {
    const key = `products/${uuidv4()}-${filename.replace(/[^a-zA-Z0-9.-]/g, '_')}`;
    await s3.send(new PutObjectCommand({
      Bucket: BUCKET,
      Key: key,
      Body: buffer,
      ContentType: contentType,
    }));
    return key;
  } catch (err) {
    console.warn('S3 upload failed, continuing without image:', err.message);
    return null;
  }
}

async function deleteProductImage(key) {
  if (!key) return;
  await s3.send(new DeleteObjectCommand({ Bucket: BUCKET, Key: key }));
}

async function getImageUrl(key) {
  if (!key) return null;
  if (key.startsWith('http')) return key;
  if (!BUCKET) return key;
  return getSignedUrl(s3, new GetObjectCommand({ Bucket: BUCKET, Key: key }), { expiresIn: 3600 });
}

module.exports = { uploadProductImage, deleteProductImage, getImageUrl };
