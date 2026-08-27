import { Link } from 'react-router-dom';
import './ProductCard.css';

export default function ProductCard({ product }) {
  const imageSrc = product.image || product.imageUrl || 'https://via.placeholder.com/400x300?text=No+Image';

  return (
    <div className="card product-card">
      <Link to={`/products/${product.id}`}>
        <div className="product-card-image">
          <img src={imageSrc} alt={product.name} loading="lazy" />
        </div>
      </Link>
      <div className="card-body">
        <span className="product-category">{product.category}</span>
        <Link to={`/products/${product.id}`}>
          <h3 className="product-name">{product.name}</h3>
        </Link>
        <div className="product-card-footer">
          <span className="product-price">${Number(product.price).toFixed(2)}</span>
          <span className={`product-stock ${product.stock <= 5 ? 'low' : ''}`}>
            {product.stock > 0 ? `${product.stock} in stock` : 'Out of stock'}
          </span>
        </div>
      </div>
    </div>
  );
}
