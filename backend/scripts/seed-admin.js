'use strict';

const { v4: uuidv4 } = require('uuid');
const bcrypt = require('bcryptjs');
const { DynamoDBClient } = require('@aws-sdk/client-dynamodb');
const { DynamoDBDocumentClient, PutCommand, QueryCommand } = require('@aws-sdk/lib-dynamodb');
require('dotenv').config();

const client = DynamoDBDocumentClient.from(new DynamoDBClient(
  process.env.DYNAMODB_ENDPOINT
    ? {
        endpoint: process.env.DYNAMODB_ENDPOINT,
        region: process.env.AWS_REGION || 'us-east-1',
        credentials: { accessKeyId: 'local', secretAccessKey: 'local' },
      }
    : {}
));
const TABLE = process.env.USERS_TABLE || 'shopsphere-users-dev';

async function seedAdmin() {
  const email = 'admin@shopsphere.com';
  const result = await client.send(new QueryCommand({
    TableName: TABLE,
    IndexName: 'email-index',
    KeyConditionExpression: 'email = :email',
    ExpressionAttributeValues: { ':email': email },
  }));

  if (result.Items?.length > 0) {
    console.log('Admin user already exists');
    return;
  }

  const passwordHash = await bcrypt.hash('admin123', 10);
  const admin = {
    userId: uuidv4(),
    email,
    name: 'Admin User',
    passwordHash,
    role: 'ADMIN',
    createdAt: new Date().toISOString(),
  };

  await client.send(new PutCommand({ TableName: TABLE, Item: admin }));
  console.log('Admin user created: admin@shopsphere.com / admin123');
}

seedAdmin().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});
