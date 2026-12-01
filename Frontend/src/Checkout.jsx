import { useEffect, useRef, useState } from 'react';
import api from './api.js';
import { Field, Icon, PAY, run, vnd } from './ui.jsx';

const methods = [
  { value: 'cod', icon: 'truck', description: 'Trả tiền cho nhân viên giao hàng khi nhận đơn.' },
  { value: 'wallet', icon: 'wallet', description: 'Ghi nhận lựa chọn ví điện tử cho đơn hàng demo.' },
  { value: 'qr', icon: 'qr', description: 'Ghi nhận lựa chọn thanh toán bằng QR cho đơn hàng demo.' }
];

export function cartHasStockIssue(cart) {
  return cart.some(item => item.quantity > item.product.stock);
}

export function CartTotal({ cart }) {
  const total = cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  return (
    <div className="order-total">
      <span>Tổng tiền hàng</span>
      <strong>{vnd(total)}</strong>
    </div>
  );
}

export default function Checkout({ user, cart, onCart, onLogin, onPlaced, onOrders, order }) {
  const [form, setForm] = useState(() => ({
    fullName: user?.displayName || '',
    phone: user?.phone || '',
    address: user?.address || '',
    paymentMethod: 'cod'
  }));
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const heading = useRef(null);
  const stockIssue = cartHasStockIssue(cart || []);
  const set = key => event => {
    const value = event.target.value;
    setForm(previous => ({ ...previous, [key]: value }));
  };

  useEffect(() => {
    window.scrollTo(0, 0);
    heading.current?.focus({ preventScroll: true });
  }, [order]);

  async function submit(event) {
    event.preventDefault();
    if (busy || !cart?.length || stockIssue) return;
    setBusy(true);
    setError('');
    const placed = await run(
      () =>
        api.placeOrder({
          ...form,
          fullName: form.fullName.trim(),
          phone: form.phone.trim(),
          address: form.address.trim()
        }),
      setError
    );
    if (placed) onPlaced(placed);
    setBusy(false);
  }

  return (
    <main className="checkout-page">
      <a className="checkout-back" href="#/">
        Về cửa hàng
      </a>
      <h1 ref={heading} tabIndex={-1}>
        {order ? 'Đặt hàng thành công' : 'Đặt hàng'}
      </h1>
      {order ? (
        <section className="checkout-panel checkout-message">
          <span className="panel-icon">
            <Icon name="check" size={26} />
          </span>
          <h2>Đơn hàng #{order.id}</h2>
          <p>Đơn hàng của bạn đang chờ xác nhận.</p>
          <button className="btn main" onClick={onOrders}>
            Xem đơn hàng
          </button>
        </section>
      ) : !user || !cart?.length ? (
        <section className="checkout-panel checkout-message">
          <Icon name="cart" size={32} />
          <p>
            {!user ? 'Đăng nhập để tiếp tục đặt hàng.' : cart ? 'Giỏ hàng của bạn đang trống.' : 'Đang tải giỏ hàng…'}
          </p>
          {!user && (
            <button className="btn main" onClick={onLogin}>
              Đăng nhập
            </button>
          )}
          {cart?.length === 0 && user && (
            <a className="btn main" href="#/">
              Tiếp tục mua sắm
            </a>
          )}
        </section>
      ) : (
        <form className="checkout-layout" onSubmit={submit}>
          <div className="checkout-details">
            <section className="checkout-panel">
              <h2>
                <Icon name="truck" /> Thông tin giao hàng
              </h2>
              <div className="fgrid">
                <Field
                  id="oName"
                  label="Họ tên người nhận"
                  autoComplete="shipping name"
                  required
                  value={form.fullName}
                  onChange={set('fullName')}
                />
                <Field
                  id="oPhone"
                  label="Số điện thoại"
                  type="tel"
                  autoComplete="shipping tel"
                  pattern="[0-9]{9,11}"
                  title="9 đến 11 chữ số"
                  required
                  value={form.phone}
                  onChange={set('phone')}
                />
              </div>
              <Field
                id="oAddr"
                label="Địa chỉ giao hàng"
                autoComplete="shipping street-address"
                required
                value={form.address}
                onChange={set('address')}
              />
            </section>
            <fieldset className="checkout-panel payment-panel">
              <legend>Phương thức thanh toán</legend>
              {methods.map(({ value, icon, description }) => (
                <label className="payment-option" key={value}>
                  <input
                    type="radio"
                    name="paymentMethod"
                    value={value}
                    checked={form.paymentMethod === value}
                    onChange={set('paymentMethod')}
                  />
                  <span className="panel-icon">
                    <Icon name={icon} />
                  </span>
                  <span>
                    <strong>{PAY[value]}</strong>
                    <small>{description}</small>
                  </span>
                </label>
              ))}
              {form.paymentMethod !== 'cod' && (
                <p className="payment-note">Đơn hàng demo không phát sinh giao dịch hoặc yêu cầu chuyển tiền.</p>
              )}
            </fieldset>
          </div>
          <aside className="checkout-panel checkout-summary">
            <h2>
              <Icon name="box" /> Tóm tắt đơn hàng
            </h2>
            <ul className="checkout-items">
              {cart.map(item => (
                <li key={item.productId}>
                  {item.product.imageUrl ? (
                    <img src={item.product.imageUrl} alt="" />
                  ) : (
                    <span className="panel-icon">
                      <Icon name="box" />
                    </span>
                  )}
                  <span>
                    <strong>{item.product.name}</strong>
                    <small>Số lượng: {item.quantity}</small>
                  </span>
                  <b>{vnd(item.product.price * item.quantity)}</b>
                </li>
              ))}
            </ul>
            <button type="button" className="link-btn" disabled={busy} onClick={onCart}>
              Chỉnh sửa giỏ hàng
            </button>
            <CartTotal cart={cart} />
            {(error || stockIssue) && (
              <p className="err" role="alert">
                {error || 'Vui lòng cập nhật số lượng trong giỏ hàng trước khi đặt.'}
              </p>
            )}
            <button className="btn main block" disabled={busy || stockIssue}>
              {busy ? 'Đang đặt hàng…' : 'Xác nhận đặt hàng'}
            </button>
          </aside>
        </form>
      )}
    </main>
  );
}
