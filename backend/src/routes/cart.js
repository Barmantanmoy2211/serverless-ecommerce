'use strict';

const { success, error } = require('../utils/response');
const { validateCartItem } = require('../utils/validation');
const { getCartItems, upsertCartItem, deleteCartItem } = require('../services/dynamo');
const { query } = require('../services/postgres');
const { getImageUrl } = require('../services/s3');
const { authenticate } = require('../middleware/auth');
const logger = require('../utils/logger');

async function enrichCartItem(item) {
  const result = await query('SELECT id, name, price, stock, image_key FROM products WHERE id = $1', [item.productId]);
  if (result.rows.length === 0) return null;
  const product = result.rows[0];
  return {
    productId: Number(item.productId),
    quantity: item.quantity,
    name: product.name,
    price: Number(product.price),
    stock: Number(product.stock),
    imageUrl: await getImageUrl(product.image_key),
  };
}

async function getCart(event) {
  const auth = await authenticate(event);
  if (auth.error) return auth.error;

  try {
    const items = await getCartItems(auth.user.userId);
    const enriched = (await Promise.all(items.map(enrichCartItem))).filter(Boolean);
    const total = enriched.reduce((sum, item) => sum + item.price * item.quantity, 0);
    return success({ items: enriched, total });
  } catch (err) {
    logger.error('Failed to get cart', { message: err.message, userId: auth.user.userId });
    return error('Failed to fetch cart', 500);
  }
}

async function addToCart(event) {
  const auth = await authenticate(event);
  if (auth.error) return auth.error;

  const body = JSON.parse(event.body || '{}');
  const validationError = validateCartItem(body);
  if (validationError) return error(validationError);

  try {
    const product = await query('SELECT id, stock FROM products WHERE id = $1', [body.productId]);
    if (product.rows.length === 0) return error('Product not found', 404);

    const existing = await getCartItems(auth.user.userId);
    const current = existing.find((i) => i.productId === String(body.productId));
    const newQty = (current?.quantity || 0) + Number(body.quantity);

    if (newQty > product.rows[0].stock) {
      return error('Not enough stock available', 400);
    }

    await upsertCartItem(auth.user.userId, body.productId, newQty);
    logger.info('Cart item added', { userId: auth.user.userId, productId: body.productId });
    return getCart(event);
  } catch (err) {
    logger.error('Failed to add to cart', { message: err.message });
    return error('Failed to add to cart', 500);
  }
}

async function updateCartItem(event) {
  const auth = await authenticate(event);
  if (auth.error) return auth.error;

  const productId = event.pathParameters?.productId;
  const body = JSON.parse(event.body || '{}');
  const validationError = validateCartItem({ productId, quantity: body.quantity });
  if (validationError) return error(validationError);

  try {
    const product = await query('SELECT id, stock FROM products WHERE id = $1', [productId]);
    if (product.rows.length === 0) return error('Product not found', 404);
    if (body.quantity > product.rows[0].stock) return error('Not enough stock available', 400);

    await upsertCartItem(auth.user.userId, productId, body.quantity);
    return getCart(event);
  } catch (err) {
    logger.error('Failed to update cart', { message: err.message });
    return error('Failed to update cart', 500);
  }
}

async function removeCartItem(event) {
  const auth = await authenticate(event);
  if (auth.error) return auth.error;

  const productId = event.pathParameters?.productId;
  try {
    await deleteCartItem(auth.user.userId, productId);
    return getCart(event);
  } catch (err) {
    logger.error('Failed to remove cart item', { message: err.message });
    return error('Failed to remove cart item', 500);
  }
}

module.exports = { getCart, addToCart, updateCartItem, removeCartItem };
