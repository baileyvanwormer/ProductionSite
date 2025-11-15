# AWS S3 Audio Integration Setup Guide

This guide will help you set up secure access to your music files stored in AWS S3.

## Overview

The audio players on your music page will load audio files from AWS S3 using pre-signed URLs. This approach:
- ✅ Keeps your S3 bucket private
- ✅ Provides secure, time-limited access to files
- ✅ No AWS credentials exposed in client-side code
- ✅ Scalable and cost-effective

## Prerequisites

- AWS Account
- Music files uploaded to an S3 bucket
- Basic knowledge of AWS services

## Step 1: Set Up S3 Bucket

1. **Create an S3 bucket** (if you don't have one):
   - Go to AWS S3 Console
   - Click "Create bucket"
   - Choose a unique bucket name (e.g., `bailey-van-wormer-music`)
   - Choose your region
   - **Important**: Keep the bucket **private** (don't enable public access)

2. **Upload your music files**:
   - Create a folder structure like: `music/track-name.mp3`
   - Upload your audio files to the bucket
   - Note the exact path/key for each file (e.g., `music/wanna-fall-in-love.mp3`)

## Step 2: Create Lambda Function

1. **Go to AWS Lambda Console**:
   - Click "Create function"
   - Choose "Author from scratch"
   - Name: `get-audio-presigned-url`
   - Runtime: Node.js 18.x or later
   - Click "Create function"

2. **Add the code**:
   - Copy the code from `aws-lambda-example.js`
   - Paste it into the Lambda function editor
   - Update `BUCKET_NAME` or set it as an environment variable

3. **Set Environment Variables**:
   - In Lambda configuration, go to "Environment variables"
   - Add: `S3_BUCKET_NAME` = your bucket name (e.g., `bailey-van-wormer-music`)

4. **Configure IAM Role**:
   - Go to "Configuration" → "Permissions"
   - Click on the execution role
   - Add this policy to allow S3 access:
   ```json
   {
     "Version": "2012-10-17",
     "Statement": [
       {
         "Effect": "Allow",
         "Action": [
           "s3:GetObject"
         ],
         "Resource": "arn:aws:s3:::your-bucket-name/*"
       }
     ]
   }
   ```

## Step 3: Create API Endpoint

You have two options:

### Option A: Lambda Function URL (Easiest)

1. In Lambda function, go to "Configuration" → "Function URL"
2. Click "Create function URL"
3. Auth type: "NONE" (or "AWS_IAM" for more security)
4. CORS: Enable if needed
5. Copy the Function URL (e.g., `https://xxxxx.lambda-url.us-east-1.on.aws/`)

### Option B: API Gateway (More Control)

1. Go to API Gateway Console
2. Create a new REST API
3. Create a resource and method (GET)
4. Set integration type to Lambda Function
5. Select your Lambda function
6. Deploy the API
7. Copy the API endpoint URL

## Step 4: Update Your Website

1. **Update `js/audio-loader.js`**:
   - Replace `API_ENDPOINT` with your Lambda Function URL or API Gateway URL:
   ```javascript
   const API_ENDPOINT = 'https://your-lambda-url.lambda-url.us-east-1.on.aws/';
   ```

2. **Update track configuration**:
   - In `js/audio-loader.js`, update the `TRACK_CONFIG` object with your actual S3 keys:
   ```javascript
   const TRACK_CONFIG = {
       'wanna-fall-in-love': {
           s3Key: 'music/wanna-fall-in-love.mp3', // Your actual S3 key
           title: 'Wanna Fall In Love (Indie Pop)'
       },
       // Add more tracks...
   };
   ```

3. **Update `music.html`**:
   - Make sure each `<audio>` element has a `data-track-id` attribute matching the keys in `TRACK_CONFIG`

## Step 5: Test

1. Open your website
2. Navigate to the Music page
3. Check browser console for any errors
4. Try playing an audio file
5. Verify the pre-signed URL is generated correctly

## Security Best Practices

1. **Restrict CORS** (in production):
   - Update Lambda function to only allow your domain:
   ```javascript
   'Access-Control-Allow-Origin': 'https://www.baileyvanwormer.com'
   ```

2. **Use AWS_IAM Auth** (optional):
   - For Function URL, use AWS_IAM authentication
   - Sign requests using AWS SDK in your frontend

3. **Rate Limiting**:
   - Consider adding rate limiting via API Gateway
   - Or use CloudFront in front of your API

4. **Monitor Usage**:
   - Set up CloudWatch alarms for Lambda invocations
   - Monitor S3 access logs

## Troubleshooting

### Audio files not loading:
- Check browser console for errors
- Verify S3 bucket name and file paths are correct
- Ensure Lambda function has correct IAM permissions
- Check that pre-signed URLs are being generated (check Network tab)

### CORS errors:
- Ensure Lambda function returns proper CORS headers
- Check that your domain is allowed in CORS settings

### 403 Forbidden errors:
- Verify IAM role has `s3:GetObject` permission
- Check that S3 bucket policy allows Lambda access
- Ensure file paths in S3 match your configuration

## Alternative: Using CloudFront

For better performance and lower costs, consider using CloudFront:
1. Create a CloudFront distribution pointing to your S3 bucket
2. Use CloudFront signed URLs instead of S3 pre-signed URLs
3. Update Lambda function to generate CloudFront signed URLs

## Cost Considerations

- **Lambda**: First 1M requests/month are free, then $0.20 per 1M requests
- **S3**: Storage + data transfer costs (very low for audio files)
- **API Gateway** (if used): $3.50 per million requests

For a personal music site, costs should be minimal (< $1/month).

