import { useState, useEffect } from 'react';
import { useOrders } from '../../context/OrderContext';
import { ORDER_STATUSES } from '../../data/mockOrders';
import OrderCard from '../../components/OrderCard';
import LoadingSpinner from '../../components/LoadingSpinner';
import './ManageOrders.css';

export default function ManageOrders() {
  const { getAllOrders, updateOrderStatus } = useOrders();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadOrders = () => {
    setLoading(true);
    getAllOrders()
      .then(setOrders)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadOrders();
  }, [getAllOrders]);

  const handleStatusChange = async (orderId, status) => {
    try {
      await updateOrderStatus(orderId, status);
      loadOrders();
    } catch (err) {
      alert(err.message);
    }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div>
      <h1 className="page-title">Manage Orders</h1>
      <p className="page-subtitle">{orders.length} orders</p>
      {error && <div className="alert alert-error">{error}</div>}

      {orders.length === 0 ? (
        <div className="empty-state">
          <h3>No orders yet</h3>
        </div>
      ) : (
        orders.map((order) => (
          <div key={order.id} className="admin-order-item">
            <OrderCard order={order} showUser />
            <div className="status-control">
              <label>Update Status:</label>
              <select
                value={order.status}
                onChange={(e) => handleStatusChange(order.id, e.target.value)}
              >
                {ORDER_STATUSES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
          </div>
        ))
      )}
    </div>
  );
}
