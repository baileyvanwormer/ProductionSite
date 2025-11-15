/**
 * AWS Lambda Function Example
 * This generates pre-signed URLs for S3 audio files
 * 
 * Deploy this as a Lambda function with API Gateway or Function URL
 * 
 * Required IAM permissions for the Lambda execution role:
 * - s3:GetObject on your music bucket
 */

const AWS = require('aws-sdk');
const s3 = new AWS.S3();

// Configuration - Set these as environment variables in Lambda
const BUCKET_NAME = process.env.S3_BUCKET_NAME || 'your-music-bucket';
const EXPIRATION_TIME = 3600; // URL expires in 1 hour (3600 seconds)

exports.handler = async (event) => {
    // Enable CORS
    const headers = {
        'Access-Control-Allow-Origin': '*', // Change to your domain in production
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Allow-Methods': 'GET, OPTIONS',
        'Content-Type': 'application/json'
    };

    // Handle preflight OPTIONS request
    if (event.requestContext?.http?.method === 'OPTIONS' || event.httpMethod === 'OPTIONS') {
        return {
            statusCode: 200,
            headers,
            body: ''
        };
    }

    try {
        // Get the S3 key from query parameters
        const s3Key = event.queryStringParameters?.key || event.queryParameters?.key;
        
        if (!s3Key) {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ error: 'Missing required parameter: key' })
            };
        }

        // Generate pre-signed URL
        const params = {
            Bucket: BUCKET_NAME,
            Key: s3Key,
            Expires: EXPIRATION_TIME
        };

        const presignedUrl = await s3.getSignedUrlPromise('getObject', params);

        return {
            statusCode: 200,
            headers,
            body: JSON.stringify({
                url: presignedUrl,
                expiresIn: EXPIRATION_TIME
            })
        };
    } catch (error) {
        console.error('Error generating pre-signed URL:', error);
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({ 
                error: 'Failed to generate pre-signed URL',
                message: error.message 
            })
        };
    }
};

