import React from 'react';

export default function CategoryList({
  categories = [],
  selectedCategory = 'Tất cả',
  categoryCounts = null,
  onSelectCategory
}) {
  return (
    <div
      role="tablist"
      aria-label="Danh mục món ăn"
      className="category-list"
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: '0.45rem',
        paddingBottom: '0.35rem',
        marginBottom: '1.35rem'
      }}
    >
      {categories.map((cat) => {
        const isSelected = selectedCategory === cat;
        const count = categoryCounts ? categoryCounts[cat] : null;
        return (
          <button
            key={cat}
            role="tab"
            aria-selected={isSelected}
            className="category-pill"
            onClick={() => onSelectCategory && onSelectCategory(cat)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.38rem',
              padding: '0.46rem 0.9rem',
              borderRadius: 'var(--radius-full)',
              fontWeight: '700',
              fontSize: '0.85rem',
              whiteSpace: 'nowrap',
              border: isSelected ? '1.5px solid var(--primary)' : '1.5px solid var(--border)',
              backgroundColor: isSelected ? 'var(--primary)' : 'var(--white)',
              color: isSelected ? 'var(--white)' : 'var(--text)',
              boxShadow: isSelected ? '0 5px 14px rgba(13, 51, 46, 0.2)' : 'var(--shadow-sm)',
              cursor: 'pointer'
            }}
          >
            <span>{cat}</span>
            {typeof count === 'number' && (
              <span
                style={{
                  fontSize: '0.72rem',
                  fontWeight: '800',
                  padding: '1px 6px',
                  borderRadius: 'var(--radius-full)',
                  backgroundColor: isSelected ? 'var(--accent)' : 'var(--background)',
                  color: isSelected ? 'var(--white)' : 'var(--text-muted)',
                  fontVariantNumeric: 'tabular-nums'
                }}
              >
                {count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
