import { createContext, useContext, useCallback } from 'react';
import api from '../services/api';

const OrderContext = createContext(null);

export function OrderProvider({ children }) {
  const getUserOrders = useCallback(async () => {
    const data = await api.get('/orders');
    return data.orders || [];
  }, []);

  const getAllOrders = useCallback(async () => {
    const data = await api.get('/admin/orders');
    return data.orders || [];
  }, []);

  const createOrder = useCallback(async () => {
    const data = await api.post('/orders', {});
    return data.order;
  }, []);

  const updateOrderStatus = useCallback(async (orderId, status) => {
    const data = await api.patch(`/admin/orders/${orderId}`, { status });
    return data.order;
  }, []);

  return (
    <OrderContext.Provider value={{ getUserOrders, getAllOrders, createOrder, updateOrderStatus }}>
      {children}
    </OrderContext.Provider>
  );
}

export function useOrders() {
  const ctx = useContext(OrderContext);
  if (!ctx) throw new Error('useOrders must be used within OrderProvider');
  return ctx;
}
