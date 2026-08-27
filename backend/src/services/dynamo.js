'use strict';

const { DynamoDBClient } = require('@aws-sdk/client-dynamodb');
const {
  DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
  UpdateCommand,
  DeleteCommand,
  QueryCommand,
  ScanCommand,
} = require('@aws-sdk/lib-dynamodb');

const client = DynamoDBDocumentClient.from(new DynamoDBClient(
  process.env.DYNAMODB_ENDPOINT
    ? {
        endpoint: process.env.DYNAMODB_ENDPOINT,
        region: process.env.AWS_REGION || 'us-east-1',
        credentials: { accessKeyId: 'local', secretAccessKey: 'local' },
      }
    : {}
));

const USERS_TABLE = process.env.USERS_TABLE;
const CART_TABLE = process.env.CART_TABLE;

async function getUserById(userId) {
  const result = await client.send(new GetCommand({
    TableName: USERS_TABLE,
    Key: { userId },
  }));
  return result.Item || null;
}

async function getUserByEmail(email) {
  const result = await client.send(new QueryCommand({
    TableName: USERS_TABLE,
    IndexName: 'email-index',
    KeyConditionExpression: 'email = :email',
    ExpressionAttributeValues: { ':email': email.toLowerCase() },
  }));
  return result.Items?.[0] || null;
}

async function createUser(user) {
  await client.send(new PutCommand({
    TableName: USERS_TABLE,
    Item: user,
    ConditionExpression: 'attribute_not_exists(userId)',
  }));
  return user;
}

async function getCartItems(userId) {
  const result = await client.send(new QueryCommand({
    TableName: CART_TABLE,
    KeyConditionExpression: 'userId = :userId',
    ExpressionAttributeValues: { ':userId': userId },
  }));
  return result.Items || [];
}

async function upsertCartItem(userId, productId, quantity) {
  await client.send(new PutCommand({
    TableName: CART_TABLE,
    Item: { userId, productId: String(productId), quantity },
  }));
}

async function deleteCartItem(userId, productId) {
  await client.send(new DeleteCommand({
    TableName: CART_TABLE,
    Key: { userId, productId: String(productId) },
  }));
}

async function clearCart(userId) {
  const items = await getCartItems(userId);
  await Promise.all(items.map((item) => deleteCartItem(userId, item.productId)));
}

module.exports = {
  getUserById,
  getUserByEmail,
  createUser,
  getCartItems,
  upsertCartItem,
  deleteCartItem,
  clearCart,
};
