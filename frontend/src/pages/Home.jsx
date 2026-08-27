import { Link } from 'react-router-dom';
import { useProducts } from '../context/ProductContext';
import ProductGrid from '../components/ProductGrid';
import './Home.css';

export default function Home() {
  const { products } = useProducts();
  const featured = products.slice(0, 4);

  return (
    <div className="page">
      <section className="hero">
        <div className="container">
          <h1>Welcome to ShopSphere</h1>
          <p>Discover amazing products at great prices. Shop electronics, clothing, and home essentials.</p>
          <Link to="/products" className="btn btn-primary">Browse Products</Link>
        </div>
      </section>

      <section className="container featured-section">
        <h2 className="page-title">Featured Products</h2>
        <ProductGrid products={featured} />
        <div className="view-all">
          <Link to="/products" className="btn btn-secondary">View All Products</Link>
        </div>
      </section>
    </div>
  );
}
