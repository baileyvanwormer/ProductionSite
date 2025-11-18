# Cost Estimate for S3 Audio Integration

## AWS Costs

### S3 Storage
- **Cost**: ~$0.023 per GB per month
- **Example**: 1 GB of audio files = ~$0.023/month (~$0.28/year)
- **Example**: 10 GB of audio files = ~$0.23/month (~$2.76/year)

### S3 Data Transfer (Bandwidth)
This is typically the main cost for serving audio files.

- **First 100 GB/month**: FREE
- **After 100 GB/month**: ~$0.09 per GB

**Example calculations:**
- 1 GB audio file downloaded 100 times = 100 GB transfer
- 1 GB audio file downloaded 1,000 times = 1,000 GB = $90/month (after free tier)
- 10 MB audio file downloaded 1,000 times = 10 GB = FREE (within free tier)

**Realistic scenario for a portfolio site:**
- Average audio file: 5-10 MB
- 100 plays per month per track = ~500 MB - 1 GB
- 10 tracks × 1 GB = 10 GB/month = **FREE** (within 100 GB free tier)

## Vercel Costs

### Serverless Functions
- **Free Tier**: 
  - 100 GB-hours execution time/month
  - 1 million requests/month
- **After Free Tier**: 
  - $0.18 per million requests
  - $0.000002 per GB-second

**Realistic scenario:**
- Each audio load = 1 API request
- 1,000 audio loads/month = well within free tier
- Even 10,000 loads/month = still free

## Total Cost Estimate

### Small Portfolio Site (Low Traffic)
- **Storage**: 1-5 GB = ~$0.02-0.12/month
- **Bandwidth**: < 100 GB/month = **FREE**
- **Vercel**: < 1M requests = **FREE**
- **Total**: ~$0.02-0.12/month (~$0.24-1.44/year)

### Medium Traffic Site
- **Storage**: 5-10 GB = ~$0.12-0.23/month
- **Bandwidth**: 100-500 GB/month = $0-36/month
- **Vercel**: Still likely free tier
- **Total**: ~$0.12-36/month

### High Traffic Site
- **Storage**: 10+ GB = ~$0.23+/month
- **Bandwidth**: 500+ GB/month = $36+/month
- **Vercel**: May exceed free tier = $0.18+ per million requests
- **Total**: $36+/month

## Cost Optimization Tips

1. **Compress audio files**: Smaller files = less bandwidth
2. **Use appropriate formats**: MP3 is smaller than WAV for web
3. **Monitor usage**: Set up AWS billing alerts
4. **Consider CloudFront**: Can reduce costs for high traffic (but adds complexity)

## AWS Free Tier

AWS offers a 12-month free tier for new accounts:
- 5 GB S3 storage
- 20,000 GET requests
- 2,000 PUT requests

After 12 months, you pay the standard rates above.

## Bottom Line

For a **personal portfolio site** with moderate traffic:
- **Expected cost**: $0-5/month (likely $0 if under 100 GB bandwidth)
- **Very affordable** for serving audio files
- Most small sites stay within free tiers

