import { useState } from 'react';
import { toast } from 'sonner';

export function SalesRegister({ products, customers, onSell }) {
    const [cart, setCart] = useState([]);
    const [selectedProduct, setSelectedProduct] = useState('');
    const [selectedCustomer, setSelectedCustomer] = useState('');
    const [notes, setNotes] = useState('');
    const [qty, setQty] = useState(1);
    const [searchTerm, setSearchTerm] = useState('');

    const product = products.find(p => p.id === selectedProduct);

    const addToCart = (e) => {
        e.preventDefault();
        if (!product) return;

        const qtyNum = Number(qty);
        // Check if existing in cart
        const existingItemIndex = cart.findIndex(item => item.product.id === product.id);
        const currentCartQty = existingItemIndex >= 0 ? cart[existingItemIndex].quantity : 0;

        // Check if enough stock
        if (product.quantity < currentCartQty + qtyNum) {
            toast.error('No hay suficiente stock para esa cantidad');
            return;
        }

        if (existingItemIndex >= 0) {
            setCart(prev => {
                const newCart = [...prev];
                newCart[existingItemIndex].quantity += qtyNum;
                newCart[existingItemIndex].subtotal = product.price * newCart[existingItemIndex].quantity;
                newCart[existingItemIndex].cost = product.cost * newCart[existingItemIndex].quantity;
                return newCart;
            });
        } else {
            setCart(prev => [...prev, {
                product,
                quantity: qtyNum,
                subtotal: product.price * qtyNum,
                cost: product.cost * qtyNum 
            }]);
        }

        setSelectedProduct('');
        setQty(1);
        setSearchTerm(''); // Optional: clear search after adding
    };

    const handleCheckout = () => {
        if (cart.length === 0) return;

        const saleData = {
            customerId: selectedCustomer,
            notes: notes.trim(),
            items: cart,
            total: cart.reduce((acc, item) => acc + item.subtotal, 0),
            totalCost: cart.reduce((acc, item) => acc + (item.cost || 0), 0)
        };

        onSell(saleData);
        setCart([]);
        setSelectedCustomer('');
        setNotes('');
        toast.success('Venta registrada con éxito');
    };

    const removeFromCart = (idxToRemove) => {
        setCart(prev => prev.filter((_, idx) => idx !== idxToRemove));
    };

    const grandTotal = cart.reduce((acc, item) => acc + item.subtotal, 0);

    return (
        <div className="sales-register card">
            <h2 style={{ marginBottom: '1rem' }}>Registrar Venta</h2>

            <div className="form-group">
                <label>Cliente (Opcional)</label>
                <select value={selectedCustomer} onChange={e => setSelectedCustomer(e.target.value)}>
                    <option value="">Consumidor Final</option>
                    {customers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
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
                            .map(p => (
                                <option key={p.id} value={p.id}>{p.name} (${p.price}) - Stock: {p.quantity}</option>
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
                    <button className="btn btn-primary" type="submit">Agregar</button>
                </div>
            </form>

            {/* Cart Preview */}
            {cart.length > 0 && (
                <div className="cart-preview" style={{ marginTop: '1.25rem', borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: '1rem' }}>
                    <h4 style={{ marginBottom: '0.5rem' }}>Carrito</h4>
                    <ul style={{ listStyle: 'none', marginBottom: '1rem' }}>
                        {cart.map((item, idx) => (
                            <li key={idx} className="sales-cart-item">
                                <span>{item.quantity}x {item.product.name}</span>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexShrink: 0 }}>
                                    <strong>${item.subtotal.toFixed(2)}</strong>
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
                    <div className="form-group" style={{ marginBottom: '1rem' }}>
                        <label>Comentarios / Notas (Opcional)</label>
                        <textarea
                            rows="2"
                            placeholder="Ej: Pago en efectivo, transferencia, entrega..."
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                        />
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.2rem', fontWeight: 'bold', marginBottom: '1rem' }}>
                        <span>Total</span>
                        <span>${grandTotal.toFixed(2)}</span>
                    </div>
                    <button onClick={handleCheckout} className="btn btn-primary" style={{ backgroundColor: 'var(--color-success)' }}>
                        CONFIRMAR VENTA
                    </button>
                </div>
            )}
        </div>
    );
}
