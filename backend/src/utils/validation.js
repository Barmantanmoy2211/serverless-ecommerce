'use strict';

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function validateRegister({ name, email, password }) {
  if (!name || name.trim().length < 2) return 'Name must be at least 2 characters';
  if (!email || !isValidEmail(email)) return 'Valid email is required';
  if (!password || password.length < 6) return 'Password must be at least 6 characters';
  return null;
}

function validateLogin({ email, password }) {
  if (!email || !isValidEmail(email)) return 'Valid email is required';
  if (!password) return 'Password is required';
  return null;
}

function validateProduct({ name, description, price, category, stock }) {
  if (!name || name.trim().length < 2) return 'Name must be at least 2 characters';
  if (!description || description.trim().length < 5) return 'Description must be at least 5 characters';
  const p = Number(price);
  if (isNaN(p) || p < 0) return 'Price must be a non-negative number';
  if (!category || category.trim().length < 2) return 'Category is required';
  const s = Number(stock);
  if (isNaN(s) || s < 0 || !Number.isInteger(s)) return 'Stock must be a non-negative integer';
  return null;
}

function validateCartItem({ productId, quantity }) {
  if (!productId) return 'Product ID is required';
  const q = Number(quantity);
  if (isNaN(q) || q < 1 || !Number.isInteger(q)) return 'Quantity must be a positive integer';
  return null;
}

const ORDER_STATUSES = ['PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED'];

function validateOrderStatus(status) {
  if (!ORDER_STATUSES.includes(status)) return `Status must be one of: ${ORDER_STATUSES.join(', ')}`;
  return null;
}

module.exports = {
  isValidEmail,
  validateRegister,
  validateLogin,
  validateProduct,
  validateCartItem,
  validateOrderStatus,
  ORDER_STATUSES,
};
