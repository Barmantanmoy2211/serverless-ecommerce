import { CATEGORIES } from '../data/mockProducts';
import './SearchFilterBar.css';

export default function SearchFilterBar({ search, onSearchChange, category, onCategoryChange }) {
  return (
    <div className="search-filter-bar">
      <input
        type="text"
        placeholder="Search products..."
        value={search}
        onChange={(e) => onSearchChange(e.target.value)}
        className="search-input"
      />
      <select value={category} onChange={(e) => onCategoryChange(e.target.value)} className="category-select">
        <option value="">All Categories</option>
        {CATEGORIES.map((cat) => (
          <option key={cat} value={cat}>{cat}</option>
        ))}
      </select>
    </div>
  );
}
