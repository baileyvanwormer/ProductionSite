/**
 * Vercel Serverless Function
 * Generates pre-signed URLs for S3 audio files
 * 
 * Environment variables needed in Vercel:
 * - AWS_ACCESS_KEY_ID
 * - AWS_SECRET_ACCESS_KEY
 * - AWS_REGION
 * - S3_BUCKET_NAME
 * - SECRET_TOKEN (optional, for extra security)
 */

const AWS = require('aws-sdk');

// Configure AWS SDK with credentials from environment variables
const s3 = new AWS.S3({
  accessKeyId: process.env.AWS_ACCESS_KEY_ID,
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  region: process.env.AWS_REGION || 'us-east-2'
});

const BUCKET_NAME = process.env.S3_BUCKET_NAME;
const EXPIRATION_TIME = 3600; // 1 hour

module.exports = async function handler(req, res) {
  // Enable CORS
  res.setHeader('Access-Control-Allow-Origin', process.env.ALLOWED_ORIGIN || '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  // Handle preflight OPTIONS request
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  // Only allow GET requests
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    // Note: Token authentication removed - not secure for client-side use
    // Security is provided by:
    // 1. IAM credentials stored server-side only
    // 2. Pre-signed URLs that expire after 1 hour
    // 3. IAM user limited to s3:GetObject permission only

    // Get the S3 key from query parameters
    const s3Key = req.query.key;
    
    if (!s3Key) {
      return res.status(400).json({ error: 'Missing required parameter: key' });
    }

    if (!BUCKET_NAME) {
      return res.status(500).json({ error: 'S3_BUCKET_NAME not configured' });
    }

    // Generate pre-signed URL
    const params = {
      Bucket: BUCKET_NAME,
      Key: s3Key,
      Expires: EXPIRATION_TIME
    };

    const presignedUrl = await s3.getSignedUrlPromise('getObject', params);

    return res.status(200).json({
      url: presignedUrl,
      expiresIn: EXPIRATION_TIME
    });
  } catch (error) {
    console.error('Error generating pre-signed URL:', error);
    return res.status(500).json({ 
      error: 'Failed to generate pre-signed URL',
      message: error.message,
      code: error.code || 'UNKNOWN'
    });
  }
}

