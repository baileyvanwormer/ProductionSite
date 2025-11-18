# S3 Audio Integration Setup

This guide will help you connect your S3 bucket to your frontend using a Vercel serverless function.

## Prerequisites

✅ You have:
- Files uploaded to your S3 bucket
- IAM user with S3 read permissions
- Vercel account (or planning to deploy to Vercel)

## Step 1: Install Dependencies

```bash
npm install
```

This installs `aws-sdk` which is needed for the Vercel serverless function.

## Step 2: Set Up Local Environment Variables (Optional)

For local development and testing, create a `.env` file in your project root:

1. Copy the example file:
   ```bash
   cp .env.example .env
   ```

2. Edit `.env` and add your actual credentials:
   ```
   AWS_ACCESS_KEY_ID=your-actual-access-key
   AWS_SECRET_ACCESS_KEY=your-actual-secret-key
   AWS_REGION=us-east-2
   S3_BUCKET_NAME=your-bucket-name
   SECRET_TOKEN=
   ALLOWED_ORIGIN=*
   ```

**Note**: The `.env` file is already in `.gitignore`, so it won't be committed to git.

To test locally with Vercel:
```bash
npx vercel dev
```

This will automatically read your `.env` file and start a local development server.

## Step 3: Configure Your S3 File Paths

Edit `js/audio-loader.js` and update the `TRACK_CONFIG` object with your actual S3 file paths:

```javascript
const TRACK_CONFIG = {
    'wanna-fall-in-love': {
        s3Key: 'music/wanna-fall-in-love.wav',  // Update this path
        title: 'Wanna Fall In Love (Indie Pop)'
    },
    // ... add your other tracks
};
```

**Important**: The `s3Key` should match the exact path in your S3 bucket (including folder structure).

## Step 4: Set Environment Variables in Vercel

1. Go to your Vercel project dashboard
2. Navigate to **Settings** → **Environment Variables**
3. Add these variables:

| Variable Name | Value | Description |
|--------------|-------|-------------|
| `AWS_ACCESS_KEY_ID` | Your IAM user access key | From AWS IAM console |
| `AWS_SECRET_ACCESS_KEY` | Your IAM user secret key | From AWS IAM console |
| `AWS_REGION` | `us-east-2` (or your region) | Your S3 bucket region |
| `S3_BUCKET_NAME` | Your bucket name | e.g., `my-music-bucket` |
| `SECRET_TOKEN` | (optional) | Leave empty or set a random string for extra security |
| `ALLOWED_ORIGIN` | `*` (or your domain) | CORS origin - use `*` for testing, your domain for production |

## Step 5: Update Secret Token (Optional)

If you set a `SECRET_TOKEN` in Vercel, also update it in `js/audio-loader.js`:

```javascript
const API_SECRET_TOKEN = 'your-secret-token-here';
```

If you leave `SECRET_TOKEN` empty in Vercel, leave `API_SECRET_TOKEN` as empty string `''` in the frontend.

## Step 6: Verify IAM User Permissions

Your IAM user needs this policy:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "s3:GetObject"
      ],
      "Resource": "arn:aws:s3:::YOUR-BUCKET-NAME/*"
    }
  ]
}
```

Replace `YOUR-BUCKET-NAME` with your actual bucket name.

## Step 7: Deploy to Vercel

1. Push your code to GitHub (if not already)
2. Vercel will automatically deploy
3. Or run `vercel` in your terminal if using Vercel CLI

## Step 8: Test

Visit your music page (`/music.html`) and check:
- Browser console for any errors
- Audio players should load and play your S3 files

## Troubleshooting

### 403 Forbidden
- Check that your IAM user has `s3:GetObject` permission
- Verify the bucket name in environment variables
- Check that the S3 key paths in `TRACK_CONFIG` match your actual files

### 500 Error
- Check Vercel function logs in the dashboard
- Verify all environment variables are set correctly
- Make sure `aws-sdk` is installed (`npm install`)

### CORS Errors
- Make sure `ALLOWED_ORIGIN` is set correctly
- For local testing, use `*`
- For production, use your exact domain (e.g., `https://yourdomain.com`)

### Audio Not Loading
- Check browser console for errors
- Verify the `data-track-id` in your HTML matches keys in `TRACK_CONFIG`
- Make sure file paths in S3 match the `s3Key` values exactly

## File Structure

```
ProductionSite/
├── api/
│   └── get-audio-url.js    # Vercel serverless function
├── js/
│   └── audio-loader.js     # Frontend script
├── music.html              # Music page with audio players
└── package.json            # Dependencies
```

## Security Notes

✅ **Secure because**:
- IAM credentials are stored in Vercel environment variables (server-side only)
- Never exposed to client-side JavaScript
- Pre-signed URLs expire after 1 hour
- Optional secret token adds extra protection

⚠️ **Important**:
- Never commit credentials to git
- Rotate your IAM credentials periodically
- Use a strong `SECRET_TOKEN` if you enable it

