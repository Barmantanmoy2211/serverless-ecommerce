import { useState, useMemo } from 'react';
import { useProducts } from '../context/ProductContext';
import SearchFilterBar from '../components/SearchFilterBar';
import ProductGrid from '../components/ProductGrid';
import LoadingSpinner from '../components/LoadingSpinner';

export default function Products() {
  const { products, loading, error, fetchProducts } = useProducts();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');

  const handleSearchChange = (value) => {
    setSearch(value);
    fetchProducts({ search: value, category });
  };

  const handleCategoryChange = (value) => {
    setCategory(value);
    fetchProducts({ search, category: value });
  };

  const filtered = useMemo(() => {
    if (!search && !category) return products;
    return products.filter((p) => {
      const matchesSearch =
        !search ||
        p.name.toLowerCase().includes(search.toLowerCase()) ||
        p.description.toLowerCase().includes(search.toLowerCase());
      const matchesCategory = !category || p.category === category;
      return matchesSearch && matchesCategory;
    });
  }, [products, search, category]);

  if (loading && products.length === 0) return <LoadingSpinner />;

  return (
    <div className="page container">
      <h1 className="page-title">Products</h1>
      <p className="page-subtitle">Browse our collection of {products.length} products</p>
      {error && <div className="alert alert-error">{error}</div>}
      <SearchFilterBar
        search={search}
        onSearchChange={handleSearchChange}
        category={category}
        onCategoryChange={handleCategoryChange}
      />
      <ProductGrid products={filtered} />
    </div>
  );
}
