#!/bin/bash

# Deployment script for Bin Reminder
# This script builds and deploys the frontend to AWS S3

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${GREEN}🗑️ Bin Reminder Deployment Script${NC}"
echo "=================================="

# Check for required environment variables
if [ -z "$S3_BUCKET" ]; then
    echo -e "${RED}Error: S3_BUCKET environment variable not set${NC}"
    echo "Set it with: export S3_BUCKET=your-bucket-name"
    exit 1
fi

# Check for AWS CLI
if ! command -v aws &> /dev/null; then
    echo -e "${RED}Error: AWS CLI not found${NC}"
    echo "Install with: brew install awscli"
    exit 1
fi

# Check AWS credentials
echo -e "${YELLOW}Checking AWS credentials...${NC}"
if ! aws sts get-caller-identity &> /dev/null; then
    echo -e "${RED}Error: AWS credentials not configured${NC}"
    echo "Configure with: aws configure"
    exit 1
fi

# Build the frontend
echo -e "${YELLOW}Building frontend...${NC}"
npm run build

# Sync to S3
echo -e "${YELLOW}Deploying to S3 bucket: $S3_BUCKET${NC}"
aws s3 sync dist/ s3://$S3_BUCKET \
    --delete \
    --cache-control "public, max-age=31536000" \
    --exclude "index.html" \
    --exclude "*.json"

# Upload HTML and JSON with shorter cache
aws s3 cp dist/index.html s3://$S3_BUCKET/index.html \
    --cache-control "public, max-age=0, must-revalidate"

# Upload manifest with moderate cache
aws s3 cp dist/manifest.webmanifest s3://$S3_BUCKET/manifest.webmanifest \
    --cache-control "public, max-age=86400" \
    --content-type "application/manifest+json"

# Upload service worker with no cache
if [ -f dist/sw.js ]; then
    aws s3 cp dist/sw.js s3://$S3_BUCKET/sw.js \
        --cache-control "public, max-age=0, must-revalidate" \
        --content-type "application/javascript"
fi

echo -e "${GREEN}✅ Deployment complete!${NC}"
echo ""
echo "Website URL: http://$S3_BUCKET.s3-website-ap-southeast-2.amazonaws.com"
echo ""
echo -e "${YELLOW}Note: If using CloudFront, run cache invalidation:${NC}"
echo "aws cloudfront create-invalidation --distribution-id YOUR_DIST_ID --paths '/*'"
