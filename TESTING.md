# Testing Your S3 Audio Integration

## Prerequisites

1. ✅ `.env` file created with your AWS credentials
2. ✅ Dependencies installed (`npm install`)
3. ✅ S3 bucket has your `.wav` files uploaded
4. ✅ IAM user has `s3:GetObject` permission

## Testing Locally

### Option 1: Using Vercel CLI (Recommended)

1. **Install Vercel CLI** (if not already installed):
   ```bash
   npm i -g vercel
   ```

2. **Start local development server**:
   ```bash
   npx vercel dev
   ```

3. **Open your browser**:
   - Vercel will show you a local URL (usually `http://localhost:3000`)
   - Navigate to `/music.html` (e.g., `http://localhost:3000/music.html`)

4. **Check the browser console** (F12 → Console tab):
   - Look for any errors
   - You should see successful API calls to `/api/get-audio-url`

5. **Test the audio players**:
   - Click play on the audio players
   - Audio should load and play from S3

### Option 2: Using Live Server (Frontend Only - API Won't Work)

If you just want to test the frontend HTML/CSS:
```bash
npm run dev
```

**Note**: The API calls won't work with live-server alone. You need Vercel CLI for the serverless function.

## Troubleshooting

### "Failed to get pre-signed URL"
- Check that your `.env` file has correct credentials
- Verify your IAM user has `s3:GetObject` permission
- Make sure the bucket name in `.env` matches your actual bucket
- Check that the S3 key paths in `TRACK_CONFIG` match your actual files

### "403 Forbidden"
- Your IAM user doesn't have the right permissions
- Check the bucket name is correct
- Verify the S3 key path matches exactly (case-sensitive)

### "CORS error"
- Make sure `ALLOWED_ORIGIN=*` in your `.env` for local testing
- Check browser console for specific CORS error message

### Audio doesn't play
- Check browser console for errors
- Verify the file extension in `TRACK_CONFIG` matches (`.wav`)
- Make sure the audio file is actually uploaded to S3 at that path
- Try opening the pre-signed URL directly in browser (check Network tab)

## Verifying .env is Not Committed

Before pushing to GitHub, verify:

```bash
git status
```

You should **NOT** see `.env` in the list. If you do, check `.gitignore` includes `.env`.

## Testing Checklist

- [ ] `.env` file created with real credentials
- [ ] `npm install` completed
- [ ] `npx vercel dev` starts without errors
- [ ] Can access `/music.html` in browser
- [ ] Browser console shows no errors
- [ ] Audio players appear on page
- [ ] Clicking play loads audio from S3
- [ ] Audio actually plays
- [ ] `.env` is not in `git status`

