import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useProducts } from '../context/ProductContext';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import LoadingSpinner from '../components/LoadingSpinner';
import './ProductDetails.css';

export default function ProductDetails() {
  const { id } = useParams();
  const { getProduct } = useProducts();
  const { addToCart } = useCart();
  const { user } = useAuth();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    getProduct(id)
      .then(setProduct)
      .catch(() => setProduct(null))
      .finally(() => setLoading(false));
  }, [id, getProduct]);

  if (loading) return <LoadingSpinner />;
  if (!product) {
    return (
      <div className="page container">
        <div className="empty-state">
          <h3>Product not found</h3>
          <Link to="/products" className="btn btn-primary">Back to Products</Link>
        </div>
      </div>
    );
  }

  const handleAddToCart = async () => {
    if (!user) {
      setError('Please login to add items to cart');
      return;
    }
    try {
      await addToCart(product, quantity);
      setAdded(true);
      setError('');
      setTimeout(() => setAdded(false), 2000);
    } catch (err) {
      setError(err.message);
    }
  };

  const imageSrc = product.imageUrl || product.image || 'https://via.placeholder.com/600x400?text=No+Image';

  return (
    <div className="page container">
      <div className="product-details">
        <div className="product-details-image">
          <img src={imageSrc} alt={product.name} />
        </div>
        <div className="product-details-info">
          <span className="product-category">{product.category}</span>
          <h1>{product.name}</h1>
          <p className="product-details-price">${Number(product.price).toFixed(2)}</p>
          <p className="product-details-desc">{product.description}</p>
          <p className={`product-stock ${product.stock <= 5 ? 'low' : ''}`}>
            {product.stock > 0 ? `${product.stock} in stock` : 'Out of stock'}
          </p>

          {error && <div className="alert alert-error">{error}</div>}

          {product.stock > 0 && (
            <div className="product-details-actions">
              <div className="quantity-control">
                <button onClick={() => setQuantity(Math.max(1, quantity - 1))} className="btn btn-secondary btn-sm">-</button>
                <span>{quantity}</span>
                <button onClick={() => setQuantity(Math.min(product.stock, quantity + 1))} className="btn btn-secondary btn-sm">+</button>
              </div>
              <button onClick={handleAddToCart} className="btn btn-primary">Add to Cart</button>
            </div>
          )}

          {added && <p className="added-message">Added to cart!</p>}
        </div>
      </div>
    </div>
  );
}
