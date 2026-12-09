import React, { useState } from 'react';
import { Plus, Minus, Clock, Flame, Eye } from 'lucide-react';
import Button from '../Button';
import { formatCurrency } from '../../data/menuData';
import { useCart } from '../../context/CartContext';

export default function FoodCard({ item, onAddToCart, onViewDetail }) {
  const [imgError, setImgError] = useState(false);
  const { addToCart, increaseQuantity, decreaseQuantity, getItemQuantity } = useCart();
  const quantityInCart = getItemQuantity(item.id);

  const handleAdd = () => {
    if (onAddToCart) {
      onAddToCart(item);
    } else {
      addToCart(item);
    }
  };

  const fallbackImage = '/images/ga-doi-nuong.jpg';

  return (
    <article
      className="food-card"
      style={{
        backgroundColor: 'var(--white)',
        borderRadius: 'var(--radius-lg)',
        overflow: 'hidden',
        boxShadow: 'var(--shadow-sm)',
        display: 'flex',
        flexDirection: 'column',
        border: '1px solid var(--border)',
        position: 'relative'
      }}
    >
      {/* Nhãn món bán chạy */}
      {item.isPopular && (
        <div
          style={{
            position: 'absolute',
            top: '12px',
            left: '12px',
            background: 'linear-gradient(135deg, #E2622D 0%, #BA4214 100%)',
            color: 'var(--white)',
            padding: '4px 10px',
            borderRadius: 'var(--radius-full)',
            fontSize: '0.73rem',
            fontWeight: '700',
            letterSpacing: '0.02em',
            display: 'flex',
            alignItems: 'center',
            gap: '4px',
            zIndex: 2,
            boxShadow: '0 4px 12px rgba(186, 66, 20, 0.35)'
          }}
        >
          <Flame size={13} /> Bán chạy
        </div>
      )}

      {/* Khung ảnh món ăn (bấm xem chi tiết) */}
      <div
        onClick={() => onViewDetail && onViewDetail(item)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if ((e.key === 'Enter' || e.key === ' ') && onViewDetail) {
            e.preventDefault();
            onViewDetail(item);
          }
        }}
        title="Bấm để xem chi tiết món ăn"
        style={{
          width: '100%',
          height: '205px',
          overflow: 'hidden',
          backgroundColor: '#E9DFCE',
          position: 'relative',
          cursor: 'pointer'
        }}
      >
        <img
          src={imgError ? fallbackImage : item.image}
          alt={item.name}
          onError={() => setImgError(true)}
          className="food-card-img"
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover'
          }}
          loading="lazy"
        />

        {/* Scrim nhẹ đáy ảnh giúp badge dễ đọc */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: 'linear-gradient(to top, rgba(7, 34, 30, 0.42) 0%, transparent 45%)',
            pointerEvents: 'none'
          }}
        />

        <div
          style={{
            position: 'absolute',
            bottom: '10px',
            left: '10px',
            backgroundColor: 'rgba(255, 253, 249, 0.9)',
            color: 'var(--primary)',
            padding: '3px 8px',
            borderRadius: 'var(--radius-full)',
            fontSize: '0.72rem',
            fontWeight: '700',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '4px',
            backdropFilter: 'blur(4px)'
          }}
        >
          <Eye size={12} color="var(--accent)" /> Chi tiết
        </div>

        <div
          style={{
            position: 'absolute',
            bottom: '10px',
            right: '10px',
            backgroundColor: 'rgba(13, 51, 46, 0.84)',
            color: 'var(--white)',
            padding: '3px 9px',
            borderRadius: 'var(--radius-full)',
            fontSize: '0.73rem',
            fontWeight: '600',
            display: 'flex',
            alignItems: 'center',
            gap: '4px',
            backdropFilter: 'blur(4px)',
            border: '1px solid rgba(255, 253, 249, 0.16)'
          }}
        >
          <Clock size={12} color="#F59A5B" /> {item.prepTime || '10 phút'}
        </div>
      </div>

      {/* Nội dung món */}
      <div
        style={{
          padding: '1.2rem 1.25rem 1.25rem',
          display: 'flex',
          flexDirection: 'column',
          flex: 1,
          justifyContent: 'space-between'
        }}
      >
        <div>
          <span
            style={{
              color: 'var(--gold)',
              fontSize: '0.73rem',
              fontWeight: '700',
              textTransform: 'uppercase',
              letterSpacing: '0.09em'
            }}
          >
            {item.category}
          </span>
          <h3
            className="font-display"
            onClick={() => onViewDetail && onViewDetail(item)}
            style={{
              fontSize: '1.18rem',
              fontWeight: '800',
              color: 'var(--primary)',
              marginTop: '4px',
              marginBottom: '8px',
              lineHeight: '1.28',
              cursor: 'pointer'
            }}
          >
            {item.name}
          </h3>
          <p
            style={{
              color: 'var(--text-muted)',
              fontSize: '0.86rem',
              lineHeight: '1.56',
              marginBottom: '1.05rem',
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden'
            }}
          >
            {item.description}
          </p>
        </div>

        {/* Giá & Nút chọn món */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.75rem',
            paddingTop: '0.85rem',
            borderTop: '1px dashed var(--border)'
          }}
        >
          <div>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: '600' }}>
              Giá phục vụ
            </div>
            <div
              style={{
                fontSize: '1.22rem',
                fontWeight: '800',
                color: 'var(--accent)',
                fontVariantNumeric: 'tabular-nums',
                lineHeight: 1.15
              }}
            >
              {formatCurrency(item.price)}
            </div>
          </div>

          {quantityInCart > 0 && !onAddToCart ? (
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
                backgroundColor: 'var(--surface)',
                padding: '3px',
                borderRadius: 'var(--radius-full)',
                border: '1.5px solid var(--accent)'
              }}
            >
              <button
                type="button"
                onClick={() => decreaseQuantity(item.id)}
                aria-label={`Giảm ${item.name}`}
                style={{
                  width: '30px',
                  height: '30px',
                  borderRadius: '50%',
                  backgroundColor: 'var(--white)',
                  color: 'var(--primary)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: 'var(--shadow-sm)'
                }}
              >
                <Minus size={14} />
              </button>
              <span
                style={{
                  minWidth: '24px',
                  textAlign: 'center',
                  fontWeight: '800',
                  fontSize: '0.92rem',
                  color: 'var(--primary)',
                  fontVariantNumeric: 'tabular-nums'
                }}
              >
                {quantityInCart}
              </span>
              <button
                type="button"
                onClick={() => increaseQuantity(item.id)}
                aria-label={`Tăng ${item.name}`}
                style={{
                  width: '30px',
                  height: '30px',
                  borderRadius: '50%',
                  backgroundColor: 'var(--accent)',
                  color: 'var(--white)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: 'var(--shadow-sm)'
                }}
              >
                <Plus size={14} />
              </button>
            </div>
          ) : (
            <Button
              variant="accent"
              size="sm"
              onClick={handleAdd}
              icon={<Plus size={15} />}
              style={{ borderRadius: 'var(--radius-full)', padding: '0.5rem 0.95rem' }}
            >
              Chọn món
            </Button>
          )}
        </div>
      </div>
    </article>
  );
}
