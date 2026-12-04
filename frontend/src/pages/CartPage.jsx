import React from 'react';
import { ShoppingBag, ArrowLeft, Plus, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import Button from '../components/Button';
import CartList from '../components/cart/CartList';
import CartSummary from '../components/cart/CartSummary';
import { useCart } from '../context/CartContext';
import { menuItems, formatCurrency } from '../data/menuData';

export default function CartPage() {
  const {
    cartItems,
    totalItems,
    totalPrice,
    addToCart,
    increaseQuantity,
    decreaseQuantity,
    removeFromCart,
    clearCart
  } = useCart();

  // Gợi ý tối đa 3 món chưa có trong giỏ hàng (ưu tiên Cơm Lam & Đồ Uống trước, sau đó các đặc sản khác)
  const cartIds = new Set(cartItems.map((i) => i.id));
  const remainingItems = menuItems.filter((item) => !cartIds.has(item.id));
  const preferred = remainingItems.filter(
    (item) =>
      item.category === 'Cơm Lam & Xôi' || item.category === 'Đồ Uống Núi Rừng'
  );
  const others = remainingItems.filter(
    (item) =>
      item.category !== 'Cơm Lam & Xôi' && item.category !== 'Đồ Uống Núi Rừng'
  );
  const quickSuggestions = [...preferred, ...others].slice(0, 3);

  if (cartItems.length === 0) {
    return (
      <div className="fade-in" style={{ padding: '2rem 0', textAlign: 'center' }}>
        <div
          style={{
            backgroundColor: 'var(--white)',
            padding: '3.5rem 2rem',
            borderRadius: 'var(--radius-lg)',
            boxShadow: 'var(--shadow-sm)',
            maxWidth: '620px',
            margin: '0 auto',
            border: '1px dashed var(--border)'
          }}
        >
          <div
            style={{
              width: '70px',
              height: '70px',
              backgroundColor: 'rgba(1, 50, 48, 0.08)',
              color: 'var(--primary)',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 1.5rem'
            }}
          >
            <ShoppingBag size={34} />
          </div>
          <h2 style={{ color: 'var(--primary)', marginBottom: '0.75rem', fontSize: '1.65rem', fontWeight: '800' }}>
            Giỏ hàng của bạn đang trống
          </h2>
          <p style={{ color: 'var(--text-muted)', marginBottom: '1.75rem', lineHeight: '1.6' }}>
            Hãy ghé qua thực đơn để lựa chọn những món ăn thơm ngon và gửi đơn trực tiếp tới bộ phận bếp nhé!
          </p>
          <Link to="/menu">
            <Button variant="accent" size="lg" icon={<ArrowLeft size={18} />}>
              Xem thực đơn chọn món
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="fade-in" style={{ padding: '0.5rem 0' }}>
      <div style={{ marginBottom: '1.5rem' }}>
        <h1
          style={{
            color: 'var(--primary)',
            fontSize: '2rem',
            fontWeight: '800',
            marginBottom: '0.4rem'
          }}
        >
          🛒 Giỏ Hàng Của Bạn
        </h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem' }}>
          Bạn đang có <strong>{totalItems}</strong> món ăn trong giỏ hàng
        </p>
      </div>

      <div className="cart-grid">
        {/* Cột trái: Danh sách món trong giỏ */}
        <div style={{ minWidth: 0 }}>
          <CartList
            items={cartItems}
            onIncrease={increaseQuantity}
            onDecrease={decreaseQuantity}
            onRemove={removeFromCart}
          />
        </div>

        {/* Cột phải: Tóm tắt thanh toán + Gợi ý gọi thêm ngay bên dưới */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <CartSummary
            items={cartItems}
            totalItems={totalItems}
            totalPrice={totalPrice}
            onClearCart={clearCart}
          />

          {quickSuggestions.length > 0 && (
            <div
              style={{
                backgroundColor: 'var(--white)',
                borderRadius: 'var(--radius-lg)',
                padding: '1rem 1.1rem',
                border: '1px solid var(--border)',
                boxShadow: 'var(--shadow-sm)'
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  fontSize: '0.86rem',
                  fontWeight: '800',
                  color: 'var(--primary)',
                  marginBottom: '0.7rem'
                }}
              >
                <Sparkles size={15} color="var(--accent)" />
                <span>Gợi ý gọi thêm</span>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
                {quickSuggestions.map((item) => (
                  <div
                    key={item.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.6rem',
                      padding: '0.5rem',
                      borderRadius: 'var(--radius-md)',
                      backgroundColor: 'var(--background)',
                      border: '1px solid var(--border)'
                    }}
                  >
                    <img
                      src={item.image}
                      alt={item.name}
                      style={{
                        width: '42px',
                        height: '42px',
                        borderRadius: 'var(--radius-sm)',
                        objectFit: 'cover',
                        flexShrink: 0
                      }}
                    />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div
                        style={{
                          fontSize: '0.82rem',
                          fontWeight: '700',
                          color: 'var(--primary)',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis'
                        }}
                      >
                        {item.name}
                      </div>
                      <div style={{ fontSize: '0.78rem', fontWeight: '800', color: 'var(--accent)' }}>
                        {formatCurrency(item.price)}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => addToCart(item)}
                      aria-label={`Thêm ${item.name}`}
                      style={{
                        width: '28px',
                        height: '28px',
                        borderRadius: '50%',
                        backgroundColor: 'var(--accent)',
                        color: 'var(--white)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0
                      }}
                    >
                      <Plus size={14} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
