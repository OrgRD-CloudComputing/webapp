// utils/s3Client.js
'use strict';

const AWS = require('aws-sdk');

// Configure region (required)
const s3 = new AWS.S3({
  region: process.env.AWS_REGION || 'us-east-1',
  // credentials automatically loaded from:
  // - EC2 instance role (AWS default)
  // - or local AWS CLI profile when testing
});

module.exports = s3;
