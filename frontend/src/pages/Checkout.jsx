import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useOrders } from '../context/OrderContext';
import ProtectedRoute from '../components/ProtectedRoute';
import LoadingSpinner from '../components/LoadingSpinner';

function CheckoutContent() {
  const { items, cartTotal, refreshCart } = useCart();
  const { user } = useAuth();
  const { createOrder } = useOrders();
  const navigate = useNavigate();
  const [processing, setProcessing] = useState(false);
  const [success, setSuccess] = useState(false);
  const [orderId, setOrderId] = useState(null);
  const [error, setError] = useState('');

  if (items.length === 0 && !success) {
    return (
      <div className="page container">
        <div className="empty-state">
          <h3>Your cart is empty</h3>
          <Link to="/products" className="btn btn-primary">Browse Products</Link>
        </div>
      </div>
    );
  }

  const handleCheckout = async () => {
    setProcessing(true);
    setError('');
    try {
      const order = await createOrder();
      await refreshCart();
      setOrderId(order.id);
      setSuccess(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setProcessing(false);
    }
  };

  if (success) {
    return (
      <div className="page container">
        <div className="empty-state">
          <h3>Order Placed Successfully!</h3>
          <p>Your order #{orderId} has been placed. Payment simulated successfully.</p>
          <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', marginTop: '1rem' }}>
            <Link to="/orders" className="btn btn-primary">View Orders</Link>
            <button onClick={() => navigate('/products')} className="btn btn-secondary">Continue Shopping</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page container">
      <h1 className="page-title">Checkout</h1>
      {error && <div className="alert alert-error">{error}</div>}
      <div className="cart-layout">
        <div>
          <div className="card">
            <div className="card-body">
              <h3>Shipping to</h3>
              <p><strong>{user.name}</strong></p>
              <p>{user.email}</p>
            </div>
          </div>

          <div className="card" style={{ marginTop: '1rem' }}>
            <div className="card-body">
              <h3>Order Items</h3>
              {items.map((item) => (
                <div key={item.productId} className="summary-row">
                  <span>{item.name} x{item.quantity}</span>
                  <span>${(item.price * item.quantity).toFixed(2)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="cart-summary card">
          <div className="card-body">
            <h3>Payment Summary</h3>
            <p style={{ color: 'var(--color-text-muted)', fontSize: '0.875rem', marginBottom: '1rem' }}>
              Payment is simulated for this demo project.
            </p>
            <div className="summary-row total">
              <strong>Total</strong>
              <strong>${cartTotal.toFixed(2)}</strong>
            </div>
            <button
              onClick={handleCheckout}
              disabled={processing}
              className="btn btn-primary"
              style={{ width: '100%', marginTop: '1rem' }}
            >
              {processing ? 'Processing...' : 'Place Order'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Checkout() {
  return (
    <ProtectedRoute>
      <CheckoutContent />
    </ProtectedRoute>
  );
}
