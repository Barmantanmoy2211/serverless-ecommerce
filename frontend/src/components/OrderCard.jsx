import StatusBadge from './StatusBadge';
import './OrderCard.css';

export default function OrderCard({ order, showUser = false }) {
  return (
    <div className="card order-card">
      <div className="card-body">
        <div className="order-header">
          <div>
            <h3 className="order-id">Order #{order.id}</h3>
            <p className="order-date">
              {new Date(order.createdAt).toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'long',
                day: 'numeric',
              })}
            </p>
            {showUser && <p className="order-user">User: {order.userId}</p>}
          </div>
          <StatusBadge status={order.status} />
        </div>

        <ul className="order-items">
          {order.items.map((item, idx) => (
            <li key={idx}>
              <span>{item.name} x{item.quantity}</span>
              <span>${(item.price * item.quantity).toFixed(2)}</span>
            </li>
          ))}
        </ul>

        <div className="order-total">
          <strong>Total</strong>
          <strong>${Number(order.totalAmount).toFixed(2)}</strong>
        </div>
      </div>
    </div>
  );
}
