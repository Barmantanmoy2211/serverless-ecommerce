export const ORDER_STATUSES = ['PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED'];

export const mockOrders = [
  {
    id: 1001,
    userId: 'user-1',
    totalAmount: 229.98,
    status: 'DELIVERED',
    createdAt: '2026-08-20T10:30:00Z',
    items: [
      { productId: 1, name: 'Wireless Headphones', quantity: 1, price: 149.99 },
      { productId: 6, name: 'Cotton T-Shirt Pack', quantity: 2, price: 39.99 },
    ],
  },
  {
    id: 1002,
    userId: 'user-1',
    totalAmount: 299.99,
    status: 'SHIPPED',
    createdAt: '2026-08-22T14:15:00Z',
    items: [
      { productId: 2, name: 'Smart Watch', quantity: 1, price: 299.99 },
    ],
  },
  {
    id: 1003,
    userId: 'user-1',
    totalAmount: 89.99,
    status: 'PROCESSING',
    createdAt: '2026-08-25T09:00:00Z',
    items: [
      { productId: 5, name: 'Classic Denim Jacket', quantity: 1, price: 89.99 },
    ],
  },
  {
    id: 1004,
    userId: 'user-2',
    totalAmount: 154.97,
    status: 'DELIVERED',
    createdAt: '2026-08-18T16:45:00Z',
    items: [
      { productId: 9, name: 'Ceramic Coffee Mug Set', quantity: 1, price: 34.99 },
      { productId: 10, name: 'Scented Candle Collection', quantity: 4, price: 29.99 },
    ],
  },
  {
    id: 1005,
    userId: 'user-2',
    totalAmount: 79.99,
    status: 'CANCELLED',
    createdAt: '2026-08-24T11:20:00Z',
    items: [
      { productId: 3, name: 'Bluetooth Speaker', quantity: 1, price: 79.99 },
    ],
  },
];
