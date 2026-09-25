# Starfall Arcade

A single page browser game. Catch stars, avoid meteors, and beat your locally saved best score. Use Left/Right or A/D on a keyboard, or drag on a touch screen. Space pauses the game.

## Play locally

```bash
python -m http.server 4173 --directory public
```

Open <http://127.0.0.1:4173/>.

## AWS deployment

The CDK stack deploys the static files to a private, encrypted S3 bucket and serves them over HTTPS through CloudFront Origin Access Control in Region `us-west-1`.

Live game: <https://d3b79fq5cwwe9t.cloudfront.net/>

To publish an update:

```bash
npm ci
npm run check
AWS_PROFILE=bayar npm run diff
AWS_PROFILE=bayar npm run deploy -- --require-approval never
```

AWS charges depend on S3 storage, requests, and CloudFront traffic. See [S3 pricing](https://aws.amazon.com/s3/pricing/) and [CloudFront pricing](https://aws.amazon.com/cloudfront/pricing/). The CDK bootstrap stack remains in the account independently of this game stack.
