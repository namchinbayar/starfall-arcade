# Starfall Arcade

A small, single-page browser game by [bayar.dev](https://bayar.dev). Built with plain HTML, CSS, JavaScript and Canvas; no build step is needed to play. Catch stars, avoid meteors, and beat your locally saved best score. Use Left/Right or A/D on a keyboard, or drag on a touch screen. Space pauses the game.

**[Play Starfall Arcade](https://d3b79fq5cwwe9t.cloudfront.net/)**

## Play locally

```bash
python -m http.server 4173 --directory public
```

Open <http://127.0.0.1:4173/>.

## Development checks

Install the Node.js dependencies and run the TypeScript and JavaScript syntax checks:

```bash
npm ci
npm run check
npm run synth
```

## AWS deployment

The CDK stack deploys the static files to a private, encrypted S3 bucket and serves them over HTTPS through CloudFront Origin Access Control in Region `us-west-1`.

Configure an AWS CLI profile with permission to deploy the CDK stack in `us-west-1`. Bootstrap CDK for the account and region first if needed. Review the diff before deploying:

```bash
npm ci
npm run check
npm run diff
npm run deploy
```

AWS charges depend on S3 storage, requests, and CloudFront traffic. See [S3 pricing](https://aws.amazon.com/s3/pricing/) and [CloudFront pricing](https://aws.amazon.com/cloudfront/pricing/). The CDK bootstrap stack remains in the account independently of this game stack.
