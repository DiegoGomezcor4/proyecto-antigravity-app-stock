import { useState } from 'react';
import { toast } from 'sonner';
import { PAYMENT_METHODS } from '../hooks/useSales';
import { formatCurrency } from '../lib/formatters';

const QUICK_ADJUSTMENTS = [-15, -10, -5, 0, 10];

export function SalesRegister({ products, customers, onSell }) {
    const [cart, setCart] = useState([]);
    const [selectedProduct, setSelectedProduct] = useState('');
    const [selectedCustomer, setSelectedCustomer] = useState('');
    const [paymentMethod, setPaymentMethod] = useState('Efectivo');
    const [discountPercent, setDiscountPercent] = useState(0);
    const [notes, setNotes] = useState('');
    const [qty, setQty] = useState(1);
    const [searchTerm, setSearchTerm] = useState('');

    const product = products.find(p => p.id === selectedProduct);

    const addToCart = (e) => {
        e.preventDefault();
        if (!product) return;

        const qtyNum = Number(qty);
        const existingItemIndex = cart.findIndex(item => item.product.id === product.id);
        const currentCartQty = existingItemIndex >= 0 ? cart[existingItemIndex].quantity : 0;

        if (product.quantity < currentCartQty + qtyNum) {
            toast.error('No hay suficiente stock para esa cantidad');
            return;
        }

        if (existingItemIndex >= 0) {
            setCart(prev => prev.map((item, idx) =>
                idx === existingItemIndex
                    ? {
                        ...item,
                        quantity: item.quantity + qtyNum,
                        subtotal: product.price * (item.quantity + qtyNum),
                        cost: (product.cost || 0) * (item.quantity + qtyNum)
                    }
                    : item
            ));
        } else {
            setCart(prev => [...prev, {
                product,
                quantity: qtyNum,
                subtotal: product.price * qtyNum,
                cost: (product.cost || 0) * qtyNum
            }]);
        }

        setSelectedProduct('');
        setQty(1);
        setSearchTerm('');
    };

    const removeFromCart = (idxToRemove) => {
        setCart(prev => prev.filter((_, idx) => idx !== idxToRemove));
    };

    const subtotal = cart.reduce((acc, item) => acc + item.subtotal, 0);
    const adjustNum = Number(discountPercent) || 0;
    const adjustmentAmount = subtotal * (adjustNum / 100);
    const grandTotal = Math.max(0, subtotal + adjustmentAmount);

    const handleCheckout = () => {
        if (cart.length === 0) return;

        const saleData = {
            customerId: selectedCustomer,
            paymentMethod,
            discountPercent: adjustNum,
            notes: notes.trim(),
            items: cart,
            total: grandTotal,
            totalCost: cart.reduce((acc, item) => acc + (item.cost || 0), 0)
        };

        onSell(saleData);
        setCart([]);
        setSelectedCustomer('');
        setPaymentMethod('Efectivo');
        setDiscountPercent(0);
        setNotes('');
    };

    return (
        <div className="sales-register card">
            <h2 style={{ marginBottom: '1rem' }}>Registrar Venta</h2>

            <div className="form-row">
                <div className="form-group">
                    <label>Cliente (Opcional)</label>
                    <select value={selectedCustomer} onChange={e => setSelectedCustomer(e.target.value)}>
                        <option value="">Consumidor Final</option>
                        {customers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                </div>
                <div className="form-group">
                    <label>Medio de Pago</label>
                    <select value={paymentMethod} onChange={e => setPaymentMethod(e.target.value)}>
                        {PAYMENT_METHODS.map((m) => (
                            <option key={m} value={m}>{m}</option>
                        ))}
                    </select>
                </div>
            </div>

            <form onSubmit={addToCart} className="sales-add-form">
                <div className="form-group sales-add-form__product">
                    <label>Producto</label>
                    <input
                        type="text"
                        placeholder="Buscar producto..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        style={{ marginBottom: '0.5rem' }}
                    />
                    <select value={selectedProduct} onChange={e => setSelectedProduct(e.target.value)} required>
                        <option value="">Seleccionar...</option>
                        {products
                            .filter(p => p.quantity > 0)
                            .filter(p => p.name.toLowerCase().includes(searchTerm.toLowerCase()))
                            .sort((a, b) => a.name.localeCompare(b.name, 'es', { sensitivity: 'base' }))
                            .map(p => (
                                <option key={p.id} value={p.id}>{p.name} ({formatCurrency(p.price)}) - Stock: {p.quantity}</option>
                            ))}
                    </select>
                </div>
                <div className="form-group">
                    <label>Cant.</label>
                    <input
                        type="number"
                        min="1"
                        max={product?.quantity || 999}
                        value={qty}
                        onChange={e => setQty(e.target.value)}
                    />
                </div>
                <div className="form-group">
                    <button className="btn btn-add-cart" type="submit">Agregar</button>
                </div>
            </form>

            {cart.length > 0 && (
                <div className="cart-preview" style={{ marginTop: '1.25rem', borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: '1rem' }}>
                    <h4 style={{ marginBottom: '0.5rem' }}>Carrito</h4>
                    <ul style={{ listStyle: 'none', marginBottom: '1rem' }}>
                        {cart.map((item, idx) => (
                            <li key={idx} className="sales-cart-item">
                                <span>{item.quantity}x {item.product.name}</span>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexShrink: 0 }}>
                                    <strong>{formatCurrency(item.subtotal)}</strong>
                                    <button
                                        type="button"
                                        className="btn-icon btn-icon--sm"
                                        onClick={() => removeFromCart(idx)}
                                        aria-label="Quitar producto"
                                    >
                                        ✕
                                    </button>
                                </div>
                            </li>
                        ))}
                    </ul>

                    <div className="form-group" style={{ marginBottom: '0.85rem' }}>
                        <label>Descuento (-) / Recargo (+) %</label>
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
                                type="number"
                                step="1"
                                min="-100"
                                max="200"
                                value={discountPercent}
                                onChange={(e) => setDiscountPercent(e.target.value)}
                                className="discount-input"
                                aria-label="Porcentaje de descuento o recargo"
                            />
                        </div>
                    </div>

                    <div className="form-group" style={{ marginBottom: '1rem' }}>
                        <label>Comentarios / Notas (Opcional)</label>
                        <textarea
                            rows="2"
                            placeholder="Ej: Pago combinado, envío, comprobante..."
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                        />
                    </div>

                    {adjustNum !== 0 && (
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem', color: 'var(--color-text-secondary)', marginBottom: '0.35rem' }}>
                            <span>Subtotal: {formatCurrency(subtotal)}</span>
                            <span>{adjustNum < 0 ? `Dto ${adjustNum}%` : `Recargo +${adjustNum}%`}</span>
                        </div>
                    )}

                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.25rem', fontWeight: 'bold', marginBottom: '1rem' }}>
                        <span>Total</span>
                        <span>{formatCurrency(grandTotal)}</span>
                    </div>
                    <button onClick={handleCheckout} className="btn btn-primary" style={{ backgroundColor: 'var(--color-success)' }}>
                        ✓ CONFIRMAR VENTA
                    </button>
                </div>
            )}
        </div>
    );
}
