'use strict';

const authRoutes = require('./routes/auth');
const productRoutes = require('./routes/products');
const cartRoutes = require('./routes/cart');
const orderRoutes = require('./routes/orders');
const { error } = require('./utils/response');
const logger = require('./utils/logger');

const routes = [
  { method: 'POST', pattern: /^\/auth\/register$/, handler: (e) => authRoutes.register(JSON.parse(e.body || '{}')) },
  { method: 'POST', pattern: /^\/auth\/login$/, handler: (e) => authRoutes.login(JSON.parse(e.body || '{}')) },
  { method: 'GET', pattern: /^\/auth\/me$/, handler: (e) => authRoutes.me(e) },

  { method: 'GET', pattern: /^\/products$/, handler: (e) => productRoutes.listProducts(e) },
  { method: 'GET', pattern: /^\/products\/(\d+)$/, handler: (e) => productRoutes.getProduct(e), paramName: 'id' },
  { method: 'POST', pattern: /^\/products$/, handler: (e) => productRoutes.createProduct(e) },
  { method: 'PUT', pattern: /^\/products\/(\d+)$/, handler: (e) => productRoutes.updateProduct(e), paramName: 'id' },
  { method: 'DELETE', pattern: /^\/products\/(\d+)$/, handler: (e) => productRoutes.deleteProduct(e), paramName: 'id' },

  { method: 'GET', pattern: /^\/cart$/, handler: (e) => cartRoutes.getCart(e) },
  { method: 'POST', pattern: /^\/cart$/, handler: (e) => cartRoutes.addToCart(e) },
  { method: 'PUT', pattern: /^\/cart\/(\d+)$/, handler: (e) => cartRoutes.updateCartItem(e), paramName: 'productId' },
  { method: 'DELETE', pattern: /^\/cart\/(\d+)$/, handler: (e) => cartRoutes.removeCartItem(e), paramName: 'productId' },

  { method: 'POST', pattern: /^\/orders$/, handler: (e) => orderRoutes.createOrder(e) },
  { method: 'GET', pattern: /^\/orders$/, handler: (e) => orderRoutes.listOrders(e) },
  { method: 'GET', pattern: /^\/orders\/(\d+)$/, handler: (e) => orderRoutes.getOrder(e), paramName: 'id' },

  { method: 'GET', pattern: /^\/admin\/orders$/, handler: (e) => orderRoutes.listAdminOrders(e) },
  { method: 'PATCH', pattern: /^\/admin\/orders\/(\d+)$/, handler: (e) => orderRoutes.updateOrderStatus(e), paramName: 'id' },
];

function getPath(event) {
  const raw = event.rawPath || event.path || '/';
  const stage = event.requestContext?.stage;
  if (stage && stage !== '$default' && raw.startsWith(`/${stage}`)) {
    return raw.slice(stage.length + 1) || '/';
  }
  return raw;
}

async function router(event) {
  const method = event.requestContext?.http?.method || event.httpMethod || 'GET';
  const path = getPath(event);

  if (method === 'OPTIONS') {
    return {
      statusCode: 204,
      headers: {
        'Access-Control-Allow-Origin': process.env.CORS_ORIGIN || 'http://localhost:5173',
        'Access-Control-Allow-Headers': 'Content-Type,Authorization',
        'Access-Control-Allow-Methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS',
      },
      body: '',
    };
  }

  logger.info('Request received', { method, path });

  for (const route of routes) {
    if (route.method !== method) continue;
    const match = path.match(route.pattern);
    if (match) {
      if (route.paramName) {
        event.pathParameters = { ...event.pathParameters, [route.paramName]: match[1] };
      }
      return route.handler(event);
    }
  }

  return error('Not found', 404);
}

exports.main = async (event) => {
  try {
    return await router(event);
  } catch (err) {
    logger.error('Unhandled error', { message: err.message });
    return error('Internal server error', 500);
  }
};
