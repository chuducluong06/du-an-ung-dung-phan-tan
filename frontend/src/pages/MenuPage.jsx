import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Mountain } from 'lucide-react';
import { getMenu } from '../services/menuService';
import { matchesSearch } from '../utils/textUtils';
import CategoryList from '../components/menu/CategoryList';
import FoodList from '../components/menu/FoodList';
import SearchBar from '../components/menu/SearchBar';
import LiveClock from '../components/menu/LiveClock';
import Loading from '../components/Loading';
import ErrorState from '../components/ErrorState';

export default function MenuPage({ onAddToCart }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialSearch = searchParams.get('search') || '';
  const initialCategory = searchParams.get('category') || 'Tất cả';

  const [menuItems, setMenuItems] = useState([]);
  const [categories, setCategories] = useState(['Tất cả']);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState(initialSearch);
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [sortBy, setSortBy] = useState('default');

  const loadMenu = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getMenu();
      setMenuItems(data.items);
      setCategories(data.categories);
    } catch (err) {
      setError(err?.message || 'Không thể tải thực đơn. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMenu();
  }, [loadMenu]);

  useEffect(() => {
    const urlSearch = searchParams.get('search');
    if (urlSearch !== null) setSearch(urlSearch);

    const urlCategory = searchParams.get('category');
    if (urlCategory !== null && categories.includes(urlCategory)) {
      setSelectedCategory(urlCategory);
    }
  }, [searchParams, categories]);

  const handleCategoryChange = (category) => {
    setSelectedCategory(category);
    if (category === 'Tất cả') {
      searchParams.delete('category');
    } else {
      searchParams.set('category', category);
    }
    setSearchParams(searchParams, { replace: true });
  };

  const handleSearchChange = (val) => {
    setSearch(val);
    if (!val) {
      searchParams.delete('search');
    } else {
      searchParams.set('search', val);
    }
    setSearchParams(searchParams, { replace: true });
  };

  const handleResetFilters = () => {
    setSearch('');
    setSelectedCategory('Tất cả');
    setSearchParams({}, { replace: true });
  };

  const categoryCounts = useMemo(() => {
    const counts = { 'Tất cả': menuItems.length };
    menuItems.forEach((item) => {
      counts[item.category] = (counts[item.category] || 0) + 1;
    });
    return counts;
  }, [menuItems]);

  const filteredItems = menuItems
    .filter((item) => {
      const matchName =
        matchesSearch(item.name, search) ||
        matchesSearch(item.description, search) ||
        matchesSearch(item.category, search);

      const matchCategory =
        selectedCategory === 'Tất cả' || item.category === selectedCategory;

      return matchName && matchCategory;
    })
    .sort((a, b) => {
      if (sortBy === 'price_asc') return a.price - b.price;
      if (sortBy === 'price_desc') return b.price - a.price;
      if (sortBy === 'name_asc') return a.name.localeCompare(b.name, 'vi');
      return 0;
    });

  return (
    <div className="fade-in" style={{ padding: '0.5rem 0' }}>
      <div className="menu-header-row">
        <div style={{ flex: '1 1 340px', minWidth: 0 }}>
          <div style={{ marginBottom: '1.15rem' }}>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
                color: 'var(--accent)',
                fontSize: '0.78rem',
                fontWeight: '700',
                letterSpacing: '0.1em',
                textTransform: 'uppercase',
                marginBottom: '0.35rem'
              }}
            >
              <Mountain size={15} /> Tinh hoa ẩm thực vùng cao
            </div>
            <h1
              style={{
                color: 'var(--primary)',
                fontSize: 'clamp(1.75rem, 3.2vw, 2.3rem)',
                fontWeight: '800',
                marginBottom: '0.45rem',
                lineHeight: 1.15
              }}
            >
              Thực Đơn Đặc Sản Lai Châu
            </h1>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.96rem', maxWidth: '560px' }}>
              Đặc sản Thu Lũm, Mường Tè, Sìn Hồ, Tam Đường & Phong Thổ — chế biến nóng hổi ngay tại bếp củi.
            </p>
          </div>

          <SearchBar
            value={search}
            onChange={handleSearchChange}
            onClear={() => handleSearchChange('')}
            placeholder="Tìm đặc sản Tây Bắc (VD: trâu gác bếp, pa pỉnh tộp, cơm lam...)"
          />
        </div>

        {/* Đồng hồ Giờ : Phút : Giây trực tiếp bên phải */}
        <LiveClock />
      </div>

      {/* Hàng danh mục trải rộng toàn khung kèm số lượng món */}
      <CategoryList
        categories={categories}
        selectedCategory={selectedCategory}
        categoryCounts={categoryCounts}
        onSelectCategory={handleCategoryChange}
      />

      {loading ? (
        <Loading text="Đang tải danh sách món ăn..." />
      ) : error ? (
        <ErrorState
          title="Không thể tải thực đơn"
          message={error}
          onRetry={loadMenu}
        />
      ) : (
        <>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '1.25rem',
              flexWrap: 'wrap',
              gap: '0.5rem'
            }}
          >
            <span style={{ fontSize: '0.92rem', color: 'var(--text-muted)' }}>
              Hiển thị <strong style={{ color: 'var(--primary)' }}>{filteredItems.length}</strong> món ăn
              {selectedCategory !== 'Tất cả' && (
                <span> trong danh mục <strong style={{ color: 'var(--primary)' }}>{selectedCategory}</strong></span>
              )}
              {search.trim() && (
                <span> khớp với từ khóa "<strong style={{ color: 'var(--accent)' }}>{search.trim()}</strong>"</span>
              )}
            </span>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                aria-label="Sắp xếp món ăn"
                style={{
                  padding: '0.45rem 0.95rem',
                  borderRadius: 'var(--radius-full)',
                  border: '1.5px solid var(--border)',
                  backgroundColor: 'var(--white)',
                  color: 'var(--primary)',
                  fontSize: '0.85rem',
                  fontWeight: '600',
                  outline: 'none',
                  cursor: 'pointer'
                }}
              >
                <option value="default">Sắp xếp: Mặc định</option>
                <option value="price_asc">Giá: Thấp → Cao</option>
                <option value="price_desc">Giá: Cao → Thấp</option>
                <option value="name_asc">Tên món: A → Z</option>
              </select>

              {(search || selectedCategory !== 'Tất cả') && (
                <button
                  onClick={handleResetFilters}
                  style={{
                    fontSize: '0.85rem',
                    color: 'var(--accent)',
                    fontWeight: '700',
                    textDecoration: 'underline',
                    cursor: 'pointer',
                    background: 'none',
                    border: 'none'
                  }}
                >
                  Xóa bộ lọc
                </button>
              )}
            </div>
          </div>

          <FoodList
            items={filteredItems}
            onAddToCart={onAddToCart}
            searchQuery={search}
            selectedCategory={selectedCategory}
            onResetFilters={handleResetFilters}
          />
        </>
      )}
    </div>
  );
}
