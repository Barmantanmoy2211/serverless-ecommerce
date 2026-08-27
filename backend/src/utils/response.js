'use strict';

const CORS_ORIGIN = process.env.CORS_ORIGIN || 'http://localhost:5173';

function json(statusCode, body) {
  return {
    statusCode,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': CORS_ORIGIN,
      'Access-Control-Allow-Headers': 'Content-Type,Authorization',
      'Access-Control-Allow-Methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS',
    },
    body: JSON.stringify(body),
  };
}

function success(data, statusCode = 200) {
  return json(statusCode, data);
}

function error(message, statusCode = 400) {
  return json(statusCode, { error: message });
}

module.exports = { json, success, error };
