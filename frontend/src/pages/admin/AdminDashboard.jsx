import { Link } from 'react-router-dom';
import { useProducts } from '../../context/ProductContext';

export default function AdminDashboard() {
  const { products } = useProducts();

  const stats = [
    { label: 'Total Products', value: products.length, link: '/admin/products' },
    { label: 'Low Stock Items', value: products.filter((p) => p.stock <= 5).length, link: '/admin/products' },
  ];

  return (
    <div>
      <h1 className="page-title">Dashboard</h1>
      <p className="page-subtitle">Overview of your store</p>
      <div className="grid grid-2">
        {stats.map((stat) => (
          <Link key={stat.label} to={stat.link} className="card" style={{ textDecoration: 'none' }}>
            <div className="card-body">
              <p style={{ color: 'var(--color-text-muted)', fontSize: '0.875rem' }}>{stat.label}</p>
              <p style={{ fontSize: '2rem', fontWeight: 700, color: 'var(--color-primary)' }}>{stat.value}</p>
            </div>
          </Link>
        ))}
        <Link to="/admin/orders" className="card" style={{ textDecoration: 'none' }}>
          <div className="card-body">
            <p style={{ color: 'var(--color-text-muted)', fontSize: '0.875rem' }}>Manage Orders</p>
            <p style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--color-primary)' }}>View all orders →</p>
          </div>
        </Link>
      </div>
    </div>
  );
}
