#!/usr/bin/env bash
set -euo pipefail

STAGE="${1:-prod}"
BUCKET="shopsphere-frontend-${STAGE}"

echo "Building frontend..."
cd frontend
npm run build

echo "Deploying to s3://${BUCKET}..."
aws s3 sync dist/ "s3://${BUCKET}" --delete

echo "Frontend deployed to s3://${BUCKET}"
echo "Enable static website hosting on the bucket and set index.html as the index document."
