import { Link } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import LoadingSpinner from '../components/LoadingSpinner';
import './Cart.css';

export default function Cart() {
  const { items, updateQuantity, removeFromCart, cartTotal, loading } = useCart();

  if (loading) return <LoadingSpinner />;

  if (items.length === 0) {
    return (
      <div className="page container">
        <h1 className="page-title">Shopping Cart</h1>
        <div className="empty-state">
          <h3>Your cart is empty</h3>
          <p>Add some products to get started!</p>
          <Link to="/products" className="btn btn-primary">Browse Products</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="page container">
      <h1 className="page-title">Shopping Cart</h1>
      <div className="cart-layout">
        <div className="cart-items">
          {items.map((item) => (
            <div key={item.productId} className="cart-item card">
              <img src={item.imageUrl || 'https://via.placeholder.com/80'} alt={item.name} className="cart-item-image" />
              <div className="cart-item-info">
                <h3>{item.name}</h3>
                <p className="cart-item-price">${Number(item.price).toFixed(2)} each</p>
              </div>
              <div className="cart-item-quantity">
                <button onClick={() => updateQuantity(item.productId, item.quantity - 1)} className="btn btn-secondary btn-sm">-</button>
                <span>{item.quantity}</span>
                <button onClick={() => updateQuantity(item.productId, item.quantity + 1)} className="btn btn-secondary btn-sm">+</button>
              </div>
              <p className="cart-item-subtotal">${(item.price * item.quantity).toFixed(2)}</p>
              <button onClick={() => removeFromCart(item.productId)} className="btn btn-danger btn-sm">Remove</button>
            </div>
          ))}
        </div>

        <div className="cart-summary card">
          <div className="card-body">
            <h3>Order Summary</h3>
            <div className="summary-row">
              <span>Subtotal</span>
              <span>${cartTotal.toFixed(2)}</span>
            </div>
            <div className="summary-row">
              <span>Shipping</span>
              <span>Free</span>
            </div>
            <div className="summary-row total">
              <strong>Total</strong>
              <strong>${cartTotal.toFixed(2)}</strong>
            </div>
            <Link to="/checkout" className="btn btn-primary" style={{ width: '100%', marginTop: '1rem' }}>
              Proceed to Checkout
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
