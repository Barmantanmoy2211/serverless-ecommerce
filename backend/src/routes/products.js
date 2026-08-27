'use strict';

const Busboy = require('busboy');
const { success, error } = require('../utils/response');
const { validateProduct } = require('../utils/validation');
const { query } = require('../services/postgres');
const { uploadProductImage, deleteProductImage, getImageUrl } = require('../services/s3');
const { authenticate, requireAdmin } = require('../middleware/auth');
const logger = require('../utils/logger');

async function enrichProduct(product) {
  if (!product) return null;
  return {
    ...product,
    price: Number(product.price),
    stock: Number(product.stock),
    imageUrl: await getImageUrl(product.image_key),
  };
}

async function listProducts(event) {
  const params = event.queryStringParameters || {};
  let sql = 'SELECT * FROM products WHERE 1=1';
  const values = [];

  if (params.category) {
    values.push(params.category);
    sql += ` AND category = $${values.length}`;
  }
  if (params.search) {
    values.push(`%${params.search}%`);
    sql += ` AND (name ILIKE $${values.length} OR description ILIKE $${values.length})`;
  }
  sql += ' ORDER BY created_at DESC';

  try {
    const result = await query(sql, values);
    const products = await Promise.all(result.rows.map(enrichProduct));
    return success({ products });
  } catch (err) {
    logger.error('Failed to list products', { message: err.message });
    return error('Failed to fetch products', 500);
  }
}

async function getProduct(event) {
  const id = event.pathParameters?.id;
  try {
    const result = await query('SELECT * FROM products WHERE id = $1', [id]);
    if (result.rows.length === 0) return error('Product not found', 404);
    return success({ product: await enrichProduct(result.rows[0]) });
  } catch (err) {
    logger.error('Failed to get product', { message: err.message });
    return error('Failed to fetch product', 500);
  }
}

function parseMultipart(event) {
  return new Promise((resolve, reject) => {
    const contentType = event.headers['content-type'] || event.headers['Content-Type'] || '';
    if (!contentType.includes('multipart/form-data')) {
      return resolve({ fields: {}, file: null });
    }

    const busboy = Busboy({ headers: { 'content-type': contentType } });
    const fields = {};
    let file = null;

    const body = event.isBase64Encoded
      ? Buffer.from(event.body, 'base64')
      : Buffer.from(event.body || '');

    busboy.on('file', (fieldname, stream, info) => {
      if (fieldname !== 'image') {
        stream.resume();
        return;
      }
      const chunks = [];
      stream.on('data', (chunk) => chunks.push(chunk));
      stream.on('end', () => {
        file = {
          buffer: Buffer.concat(chunks),
          filename: info.filename,
          mimeType: info.mimeType,
        };
      });
    });

    busboy.on('field', (name, val) => {
      fields[name] = val;
    });

    busboy.on('finish', () => resolve({ fields, file }));
    busboy.on('error', reject);
    busboy.end(body);
  });
}

async function createProduct(event) {
  const auth = await authenticate(event);
  if (auth.error) return auth.error;
  const adminError = requireAdmin(auth.user);
  if (adminError) return adminError;

  const { fields, file } = await parseMultipart(event);
  const productData = event.body && !event.headers['content-type']?.includes('multipart')
    ? JSON.parse(event.body)
    : fields;

  const validationError = validateProduct(productData);
  if (validationError) return error(validationError);

  try {
    let imageKey = null;
    if (file && file.buffer.length > 0) {
      imageKey = await uploadProductImage(file.buffer, file.mimeType, file.filename);
    }

    const result = await query(
      `INSERT INTO products (name, description, price, category, stock, image_key)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [
        productData.name.trim(),
        productData.description.trim(),
        Number(productData.price),
        productData.category.trim(),
        Number(productData.stock),
        imageKey,
      ]
    );

    logger.info('Product created', { productId: result.rows[0].id, userId: auth.user.userId });
    return success({ product: await enrichProduct(result.rows[0]) }, 201);
  } catch (err) {
    logger.error('Failed to create product', { message: err.message });
    return error('Failed to create product', 500);
  }
}

async function updateProduct(event) {
  const auth = await authenticate(event);
  if (auth.error) return auth.error;
  const adminError = requireAdmin(auth.user);
  if (adminError) return adminError;

  const id = event.pathParameters?.id;
  const { fields, file } = await parseMultipart(event);
  const productData = event.body && !event.headers['content-type']?.includes('multipart')
    ? JSON.parse(event.body)
    : fields;

  const validationError = validateProduct(productData);
  if (validationError) return error(validationError);

  try {
    const existing = await query('SELECT * FROM products WHERE id = $1', [id]);
    if (existing.rows.length === 0) return error('Product not found', 404);

    let imageKey = existing.rows[0].image_key;
    if (file && file.buffer.length > 0) {
      if (imageKey) await deleteProductImage(imageKey);
      imageKey = await uploadProductImage(file.buffer, file.mimeType, file.filename);
    }

    const result = await query(
      `UPDATE products SET name=$1, description=$2, price=$3, category=$4, stock=$5, image_key=$6, updated_at=NOW()
       WHERE id=$7 RETURNING *`,
      [
        productData.name.trim(),
        productData.description.trim(),
        Number(productData.price),
        productData.category.trim(),
        Number(productData.stock),
        imageKey,
        id,
      ]
    );

    logger.info('Product updated', { productId: id, userId: auth.user.userId });
    return success({ product: await enrichProduct(result.rows[0]) });
  } catch (err) {
    logger.error('Failed to update product', { message: err.message });
    return error('Failed to update product', 500);
  }
}

async function deleteProductHandler(event) {
  const auth = await authenticate(event);
  if (auth.error) return auth.error;
  const adminError = requireAdmin(auth.user);
  if (adminError) return adminError;

  const id = event.pathParameters?.id;
  try {
    const existing = await query('SELECT * FROM products WHERE id = $1', [id]);
    if (existing.rows.length === 0) return error('Product not found', 404);

    if (existing.rows[0].image_key) {
      await deleteProductImage(existing.rows[0].image_key);
    }
    await query('DELETE FROM products WHERE id = $1', [id]);

    logger.info('Product deleted', { productId: id, userId: auth.user.userId });
    return success({ message: 'Product deleted' });
  } catch (err) {
    logger.error('Failed to delete product', { message: err.message });
    return error('Failed to delete product', 500);
  }
}

module.exports = {
  listProducts,
  getProduct,
  createProduct,
  updateProduct,
  deleteProduct: deleteProductHandler,
};
