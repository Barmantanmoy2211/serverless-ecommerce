'use strict';

const { DynamoDBClient, CreateTableCommand, DescribeTableCommand } = require('@aws-sdk/client-dynamodb');
require('dotenv').config();

const endpoint = process.env.DYNAMODB_ENDPOINT || 'http://localhost:8000';
const client = new DynamoDBClient({ endpoint, region: 'us-east-1', credentials: { accessKeyId: 'local', secretAccessKey: 'local' } });

const USERS_TABLE = process.env.USERS_TABLE || 'shopsphere-users-dev';
const CART_TABLE = process.env.CART_TABLE || 'shopsphere-cart-dev';

async function createTableIfNotExists(params) {
  try {
    await client.send(new DescribeTableCommand({ TableName: params.TableName }));
    console.log(`Table ${params.TableName} already exists`);
  } catch {
    await client.send(new CreateTableCommand(params));
    console.log(`Created table ${params.TableName}`);
  }
}

async function setup() {
  await createTableIfNotExists({
    TableName: USERS_TABLE,
    AttributeDefinitions: [
      { AttributeName: 'userId', AttributeType: 'S' },
      { AttributeName: 'email', AttributeType: 'S' },
    ],
    KeySchema: [{ AttributeName: 'userId', KeyType: 'HASH' }],
    GlobalSecondaryIndexes: [{
      IndexName: 'email-index',
      KeySchema: [{ AttributeName: 'email', KeyType: 'HASH' }],
      Projection: { ProjectionType: 'ALL' },
    }],
    BillingMode: 'PAY_PER_REQUEST',
  });

  await createTableIfNotExists({
    TableName: CART_TABLE,
    AttributeDefinitions: [
      { AttributeName: 'userId', AttributeType: 'S' },
      { AttributeName: 'productId', AttributeType: 'S' },
    ],
    KeySchema: [
      { AttributeName: 'userId', KeyType: 'HASH' },
      { AttributeName: 'productId', KeyType: 'RANGE' },
    ],
    BillingMode: 'PAY_PER_REQUEST',
  });

  console.log('Local DynamoDB setup complete.');
}

setup().catch((err) => {
  console.error('Setup failed:', err.message);
  process.exit(1);
});
