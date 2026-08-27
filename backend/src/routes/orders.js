'use strict';

const { success, error } = require('../utils/response');
const { validateOrderStatus } = require('../utils/validation');
const { getCartItems, clearCart } = require('../services/dynamo');
const { query, getPool } = require('../services/postgres');
const { getImageUrl } = require('../services/s3');
const { authenticate, requireAdmin } = require('../middleware/auth');
const logger = require('../utils/logger');

async function enrichOrderItems(items) {
  return Promise.all(items.map(async (item) => ({
    ...item,
    productId: Number(item.product_id),
    quantity: Number(item.quantity),
    price: Number(item.price),
    name: item.name,
    imageUrl: item.image_key ? await getImageUrl(item.image_key) : null,
  })));
}

async function getOrderWithItems(orderId) {
  const orderResult = await query('SELECT * FROM orders WHERE id = $1', [orderId]);
  if (orderResult.rows.length === 0) return null;

  const itemsResult = await query(
    `SELECT oi.*, p.name, p.image_key FROM order_items oi
     JOIN products p ON p.id = oi.product_id WHERE oi.order_id = $1`,
    [orderId]
  );

  const order = orderResult.rows[0];
  return {
    id: order.id,
    userId: order.user_id,
    totalAmount: Number(order.total_amount),
    status: order.status,
    createdAt: order.created_at,
    updatedAt: order.updated_at,
    items: await enrichOrderItems(itemsResult.rows),
  };
}

async function createOrder(event) {
  const auth = await authenticate(event);
  if (auth.error) return auth.error;

  const pool = getPool();
  const client = await pool.connect();

  try {
    const cartItems = await getCartItems(auth.user.userId);
    if (cartItems.length === 0) return error('Cart is empty', 400);

    await client.query('BEGIN');

    let totalAmount = 0;
    const lineItems = [];

    for (const cartItem of cartItems) {
      const productResult = await client.query(
        'SELECT id, name, price, stock FROM products WHERE id = $1 FOR UPDATE',
        [cartItem.productId]
      );

      if (productResult.rows.length === 0) {
        await client.query('ROLLBACK');
        return error(`Product ${cartItem.productId} not found`, 400);
      }

      const product = productResult.rows[0];
      const qty = cartItem.quantity;

      if (product.stock < qty) {
        await client.query('ROLLBACK');
        return error(`Insufficient stock for ${product.name}`, 400);
      }

      const lineTotal = Number(product.price) * qty;
      totalAmount += lineTotal;
      lineItems.push({
        productId: product.id,
        name: product.name,
        quantity: qty,
        price: Number(product.price),
      });

      await client.query('UPDATE products SET stock = stock - $1, updated_at = NOW() WHERE id = $2', [qty, product.id]);
    }

    const orderResult = await client.query(
      `INSERT INTO orders (user_id, total_amount, status) VALUES ($1, $2, 'PROCESSING') RETURNING id`,
      [auth.user.userId, totalAmount]
    );
    const orderId = orderResult.rows[0].id;

    for (const item of lineItems) {
      await client.query(
        'INSERT INTO order_items (order_id, product_id, quantity, price) VALUES ($1, $2, $3, $4)',
        [orderId, item.productId, item.quantity, item.price]
      );
    }

    await client.query('COMMIT');
    await clearCart(auth.user.userId);

    logger.info('Order created', { orderId, userId: auth.user.userId, totalAmount });

    const order = await getOrderWithItems(orderId);
    return success({ order }, 201);
  } catch (err) {
    await client.query('ROLLBACK');
    logger.error('Failed to create order', { message: err.message, userId: auth.user.userId });
    return error('Failed to create order', 500);
  } finally {
    client.release();
  }
}

async function listOrders(event) {
  const auth = await authenticate(event);
  if (auth.error) return auth.error;

  try {
    const result = await query(
      'SELECT * FROM orders WHERE user_id = $1 ORDER BY created_at DESC',
      [auth.user.userId]
    );

    const orders = await Promise.all(result.rows.map(async (order) => {
      const itemsResult = await query(
        `SELECT oi.*, p.name, p.image_key FROM order_items oi
         JOIN products p ON p.id = oi.product_id WHERE oi.order_id = $1`,
        [order.id]
      );
      return {
        id: order.id,
        userId: order.user_id,
        totalAmount: Number(order.total_amount),
        status: order.status,
        createdAt: order.created_at,
        items: await enrichOrderItems(itemsResult.rows),
      };
    }));

    return success({ orders });
  } catch (err) {
    logger.error('Failed to list orders', { message: err.message });
    return error('Failed to fetch orders', 500);
  }
}

async function getOrder(event) {
  const auth = await authenticate(event);
  if (auth.error) return auth.error;

  const id = event.pathParameters?.id;
  try {
    const order = await getOrderWithItems(id);
    if (!order) return error('Order not found', 404);
    if (order.userId !== auth.user.userId && auth.user.role !== 'ADMIN') {
      return error('Access denied', 403);
    }
    return success({ order });
  } catch (err) {
    logger.error('Failed to get order', { message: err.message });
    return error('Failed to fetch order', 500);
  }
}

async function listAdminOrders(event) {
  const auth = await authenticate(event);
  if (auth.error) return auth.error;
  const adminError = requireAdmin(auth.user);
  if (adminError) return adminError;

  try {
    const result = await query('SELECT * FROM orders ORDER BY created_at DESC');
    const orders = await Promise.all(result.rows.map(async (order) => {
      const itemsResult = await query(
        `SELECT oi.*, p.name FROM order_items oi
         JOIN products p ON p.id = oi.product_id WHERE oi.order_id = $1`,
        [order.id]
      );
      return {
        id: order.id,
        userId: order.user_id,
        totalAmount: Number(order.total_amount),
        status: order.status,
        createdAt: order.created_at,
        items: itemsResult.rows.map((i) => ({
          productId: Number(i.product_id),
          name: i.name,
          quantity: Number(i.quantity),
          price: Number(i.price),
        })),
      };
    }));
    return success({ orders });
  } catch (err) {
    logger.error('Failed to list admin orders', { message: err.message });
    return error('Failed to fetch orders', 500);
  }
}

async function updateOrderStatus(event) {
  const auth = await authenticate(event);
  if (auth.error) return auth.error;
  const adminError = requireAdmin(auth.user);
  if (adminError) return adminError;

  const id = event.pathParameters?.id;
  const body = JSON.parse(event.body || '{}');
  const validationError = validateOrderStatus(body.status);
  if (validationError) return error(validationError);

  try {
    const result = await query(
      'UPDATE orders SET status = $1, updated_at = NOW() WHERE id = $2 RETURNING *',
      [body.status, id]
    );
    if (result.rows.length === 0) return error('Order not found', 404);

    logger.info('Order status updated', { orderId: id, status: body.status, userId: auth.user.userId });
    const order = await getOrderWithItems(id);
    return success({ order });
  } catch (err) {
    logger.error('Failed to update order status', { message: err.message });
    return error('Failed to update order status', 500);
  }
}

module.exports = {
  createOrder,
  listOrders,
  getOrder,
  listAdminOrders,
  updateOrderStatus,
};
