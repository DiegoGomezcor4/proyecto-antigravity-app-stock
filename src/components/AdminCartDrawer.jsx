import { useState, useEffect } from 'react';
import { toast } from 'sonner';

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
    const grandTotal = cart.reduce((acc, item) => acc + item.subtotal, 0);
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
            notes: notes.trim(),
            items: cart,
            total: grandTotal,
            totalCost: grandCost
        });

        setSelectedCustomer('');
        setNotes('');
        onClose();
        toast.success('Venta confirmada y stock actualizado');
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
                                                ${Number(item.product.price).toFixed(2)} c/u · Stock: {item.product.quantity}
                                            </small>
                                        </div>
                                        <span style={{ fontWeight: '700', whiteSpace: 'nowrap' }}>
                                            ${item.subtotal.toFixed(2)}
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
                            <div className="form-group" style={{ marginBottom: '0.75rem' }}>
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

                            <div className="form-group" style={{ marginBottom: '0.85rem' }}>
                                <label htmlFor="admin-cart-notes">Comentarios / Notas (opcional)</label>
                                <textarea
                                    id="admin-cart-notes"
                                    rows="2"
                                    placeholder="Ej: Pago en efectivo, transferencia, entrega a domicilio..."
                                    value={notes}
                                    onChange={(e) => setNotes(e.target.value)}
                                />
                            </div>

                            <div className="admin-cart-drawer__summary">
                                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.2rem', fontWeight: '700' }}>
                                    <span>Total</span>
                                    <span>${grandTotal.toFixed(2)}</span>
                                </div>
                                {grandCost > 0 && (
                                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', color: 'var(--color-success)' }}>
                                        <span>Ganancia estimada</span>
                                        <span>${estimatedProfit.toFixed(2)}</span>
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
