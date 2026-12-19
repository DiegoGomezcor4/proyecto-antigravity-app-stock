import { useState, useEffect } from 'react';
import { toast } from 'sonner';
import { PAYMENT_METHODS } from '../hooks/useSales';
import { formatCurrency } from '../lib/formatters';

const QUICK_ADJUSTMENTS = [-15, -10, -5, 0, 10];

export function AdminCartDrawer({
    isOpen,
    onClose,
    cart,
    customers,
    onUpdateQty,
    onRemoveItem,
    onClearCart,
    onConfirmSale
}) {
    const [selectedCustomer, setSelectedCustomer] = useState('');
    const [paymentMethod, setPaymentMethod] = useState('Efectivo');
    const [discountPercent, setDiscountPercent] = useState(0);
    const [notes, setNotes] = useState('');

    useEffect(() => {
        if (!isOpen) return;
        const onKeyDown = (e) => {
            if (e.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [isOpen, onClose]);

    if (!isOpen) return null;

    const totalItems = cart.reduce((acc, item) => acc + item.quantity, 0);
    const subtotalBeforeAdjust = cart.reduce((acc, item) => acc + item.subtotal, 0);
    const adjustNum = Number(discountPercent) || 0;
    const adjustmentAmount = subtotalBeforeAdjust * (adjustNum / 100);
    const grandTotal = Math.max(0, subtotalBeforeAdjust + adjustmentAmount);
    const grandCost = cart.reduce((acc, item) => acc + (item.cost || 0), 0);
    const estimatedProfit = grandTotal - grandCost;

    const handleConfirm = () => {
        if (cart.length === 0) return;

        const insufficient = cart.find(item => item.quantity > item.product.quantity);
        if (insufficient) {
            toast.error(`Stock insuficiente para ${insufficient.product.name} (disponible: ${insufficient.product.quantity})`);
            return;
        }

        onConfirmSale({
            customerId: selectedCustomer,
            paymentMethod,
            discountPercent: adjustNum,
            notes: notes.trim(),
            items: cart,
            total: grandTotal,
            totalCost: grandCost
        });

        setSelectedCustomer('');
        setPaymentMethod('Efectivo');
        setDiscountPercent(0);
        setNotes('');
        onClose();
    };

    return (
        <>
            <div
                className="admin-cart-backdrop"
                onClick={onClose}
                aria-hidden="true"
            />
            <aside className="card admin-cart-drawer" role="dialog" aria-modal="true" aria-label="Carrito de Venta">
                <div className="cart-drawer__header">
                    <div>
                        <h2>🛒 Carrito de Venta ({totalItems})</h2>
                        <small style={{ color: 'var(--color-text-secondary)' }}>
                            El stock se descuenta al confirmar
                        </small>
                    </div>
                    <button
                        type="button"
                        className="btn-icon btn-icon--sm"
                        onClick={onClose}
                        aria-label="Cerrar carrito"
                    >
                        ✕
                    </button>
                </div>

                {cart.length === 0 ? (
                    <div className="empty-state" style={{ padding: '2rem 0.5rem' }}>
                        <p>El carrito está vacío.</p>
                        <small>Tocá &ldquo;🛒 +1&rdquo; en cualquier producto del inventario para empezar una venta.</small>
                    </div>
                ) : (
                    <div className="admin-cart-drawer__body">
                        <ul className="admin-cart-drawer__list">
                            {cart.map((item) => (
                                <li key={item.product.id} className="cart-drawer__item">
                                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem', marginBottom: '0.45rem' }}>
                                        <div>
                                            <div style={{ fontWeight: '600' }}>{item.product.name}</div>
                                            <small style={{ color: 'var(--color-text-secondary)' }}>
                                                {formatCurrency(item.product.price)} c/u · Stock: {item.product.quantity}
                                            </small>
                                        </div>
                                        <span style={{ fontWeight: '700', whiteSpace: 'nowrap' }}>
                                            {formatCurrency(item.subtotal)}
                                        </span>
                                    </div>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                        <div style={{ display: 'flex', gap: '0.45rem', alignItems: 'center' }}>
                                            <button
                                                type="button"
                                                className="btn-icon btn-icon--sm"
                                                onClick={() => onUpdateQty(item.product.id, -1)}
                                                aria-label="Restar 1"
                                            >
                                                -
                                            </button>
                                            <span style={{ minWidth: '28px', textAlign: 'center', fontWeight: '600' }}>
                                                {item.quantity}
                                            </span>
                                            <button
                                                type="button"
                                                className="btn-icon btn-icon--sm"
                                                onClick={() => onUpdateQty(item.product.id, 1)}
                                                aria-label="Sumar 1"
                                            >
                                                +
                                            </button>
                                        </div>
                                        <button
                                            type="button"
                                            className="btn-danger-outline"
                                            style={{ padding: '0.2rem 0.55rem', minHeight: '30px', fontSize: '0.78rem' }}
                                            onClick={() => onRemoveItem(item.product.id)}
                                        >
                                            Quitar
                                        </button>
                                    </div>
                                </li>
                            ))}
                        </ul>

                        <div className="admin-cart-drawer__checkout">
                            <div className="form-row" style={{ marginBottom: '0.65rem' }}>
                                <div className="form-group" style={{ marginBottom: 0 }}>
                                    <label htmlFor="admin-cart-customer">Cliente</label>
                                    <select
                                        id="admin-cart-customer"
                                        value={selectedCustomer}
                                        onChange={(e) => setSelectedCustomer(e.target.value)}
                                    >
                                        <option value="">Consumidor Final</option>
                                        {customers.map((c) => (
                                            <option key={c.id} value={c.id}>{c.name}</option>
                                        ))}
                                    </select>
                                </div>
                                <div className="form-group" style={{ marginBottom: 0 }}>
                                    <label htmlFor="admin-cart-payment">Medio de Pago</label>
                                    <select
                                        id="admin-cart-payment"
                                        value={paymentMethod}
                                        onChange={(e) => setPaymentMethod(e.target.value)}
                                    >
                                        {PAYMENT_METHODS.map((m) => (
                                            <option key={m} value={m}>{m}</option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            <div className="form-group" style={{ marginBottom: '0.65rem' }}>
                                <label htmlFor="admin-cart-discount">Descuento (-) / Recargo (+) %</label>
                                <div className="discount-row">
                                    <div className="discount-chips">
                                        {QUICK_ADJUSTMENTS.map((val) => (
                                            <button
                                                key={val}
                                                type="button"
                                                className={`discount-chip ${adjustNum === val ? 'active' : ''}`}
                                                onClick={() => setDiscountPercent(val)}
                                            >
                                                {val > 0 ? `+${val}%` : `${val}%`}
                                            </button>
                                        ))}
                                    </div>
                                    <input
                                        id="admin-cart-discount"
                                        type="number"
                                        step="1"
                                        min="-100"
                                        max="200"
                                        value={discountPercent}
                                        onChange={(e) => setDiscountPercent(e.target.value)}
                                        className="discount-input"
                                        aria-label="Porcentaje personalizado"
                                    />
                                </div>
                            </div>

                            <div className="form-group" style={{ marginBottom: '0.75rem' }}>
                                <label htmlFor="admin-cart-notes">Comentarios / Notas (opcional)</label>
                                <textarea
                                    id="admin-cart-notes"
                                    rows="2"
                                    placeholder="Ej: Seña, entrega a domicilio, comprobante..."
                                    value={notes}
                                    onChange={(e) => setNotes(e.target.value)}
                                />
                            </div>

                            <div className="admin-cart-drawer__summary">
                                {adjustNum !== 0 && (
                                    <>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem', color: 'var(--color-text-secondary)' }}>
                                            <span>Subtotal</span>
                                            <span>{formatCurrency(subtotalBeforeAdjust)}</span>
                                        </div>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem', color: adjustNum < 0 ? '#38bdf8' : '#f59e0b' }}>
                                            <span>{adjustNum < 0 ? `Descuento (${adjustNum}%)` : `Recargo (+${adjustNum}%)`}</span>
                                            <span>{adjustmentAmount < 0 ? `-${formatCurrency(Math.abs(adjustmentAmount))}` : `+${formatCurrency(adjustmentAmount)}`}</span>
                                        </div>
                                    </>
                                )}
                                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.2rem', fontWeight: '700' }}>
                                    <span>Total</span>
                                    <span>{formatCurrency(grandTotal)}</span>
                                </div>
                                {grandCost > 0 && (
                                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', color: 'var(--color-success)' }}>
                                        <span>Ganancia estimada</span>
                                        <span>{formatCurrency(estimatedProfit)}</span>
                                    </div>
                                )}
                            </div>

                            <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.75rem' }}>
                                <button
                                    type="button"
                                    className="btn btn-secondary"
                                    style={{ width: 'auto', flexShrink: 0 }}
                                    onClick={onClearCart}
                                >
                                    Vaciar
                                </button>
                                <button
                                    type="button"
                                    className="btn"
                                    style={{ backgroundColor: 'var(--color-success)', color: 'white' }}
                                    onClick={handleConfirm}
                                >
                                    ✓ Confirmar Venta
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </aside>
        </>
    );
}
