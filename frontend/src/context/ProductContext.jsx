import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../services/api';

const ProductContext = createContext(null);

export function ProductProvider({ children }) {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchProducts = useCallback(async (params = {}) => {
    setLoading(true);
    setError(null);
    try {
      const query = new URLSearchParams(params).toString();
      const path = query ? `/products?${query}` : '/products';
      const data = await api.get(path);
      setProducts(data.products || []);
    } catch (err) {
      setError(err.message);
      setProducts([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const getProduct = useCallback(async (id) => {
    const data = await api.get(`/products/${id}`);
    return data.product;
  }, []);

  const addProduct = async (formData) => {
    const data = await api.upload('/products', formData);
    await fetchProducts();
    return data.product;
  };

  const updateProduct = async (id, formData) => {
    const data = await api.upload(`/products/${id}`, formData, 'PUT');
    await fetchProducts();
    return data.product;
  };

  const deleteProduct = async (id) => {
    await api.delete(`/products/${id}`);
    await fetchProducts();
  };

  return (
    <ProductContext.Provider
      value={{ products, loading, error, fetchProducts, getProduct, addProduct, updateProduct, deleteProduct }}
    >
      {children}
    </ProductContext.Provider>
  );
}

export function useProducts() {
  const ctx = useContext(ProductContext);
  if (!ctx) throw new Error('useProducts must be used within ProductProvider');
  return ctx;
}
