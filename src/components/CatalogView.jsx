import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { WhatsAppButton } from './WhatsAppButton';
import { BrandLogo } from './BrandLogo';
import { ImageLightbox } from './ImageLightbox';
import { buildWhatsAppUrl } from '../hooks/useBusinessSettings';

export function CatalogView({ onRequestLogin, onOpenContact, businessSettings }) {
    const [products, setProducts] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [stockFilter, setStockFilter] = useState('all');
    const [sortOrder, setSortOrder] = useState('asc');
    const [viewMode, setViewMode] = useState('grid');
    const [cart, setCart] = useState([]);
    const [isCartOpen, setIsCartOpen] = useState(false);
    const [previewProduct, setPreviewProduct] = useState(null);


    useEffect(() => {
        fetchPublicProducts();
    }, []);

    async function fetchPublicProducts() {
        // We fetch all, but in UI we filter/display only what we want.
        // Ideally, RLS would filter columns, but for now we just don't render sensitive info.
        const { data, error } = await supabase
            .from('products')
            .select('id, name, price, description, image, quantity') // Include quantity just to check availability, but won't show number
            .order('created_at', { ascending: false });

        if (error) console.error('Error fetching catalog:', error);
        else setProducts(data || []);
    }

    const filteredProducts = products
        .filter(product => {
            const matchesSearch = product.name.toLowerCase().includes(searchTerm.toLowerCase());
            const matchesStock =
                stockFilter === 'all' ? true :
                stockFilter === 'in_stock' ? product.quantity > 0 :
                product.quantity === 0;

            return matchesSearch && matchesStock;
        })
        .sort((a, b) => {
            const cmp = a.name.localeCompare(b.name, 'es', { sensitivity: 'base' });
            return sortOrder === 'asc' ? cmp : -cmp;
        });

    const addToCart = (product) => {
        setCart(prev => {
            const existing = prev.find(item => item.id === product.id);
            if (existing) {
                return prev.map(item => item.id === product.id ? { ...item, qty: item.qty + 1 } : item);
            }
            return [...prev, { ...product, qty: 1 }];
        });
        setIsCartOpen(true);
    };

    const removeFromCart = (id) => {
        setCart(prev => prev.filter(item => item.id !== id));
    };

    const updateQty = (id, delta) => {
        setCart(prev => prev.map(item => {
            if (item.id === id) {
                return { ...item, qty: Math.max(1, item.qty + delta) };
            }
            return item;
        }));
    };

    const total = cart.reduce((acc, item) => acc + (item.price * item.qty), 0);

    const handleWhatsAppOrder = () => {
        if (cart.length === 0) return;

        let message = "Hola! Me interesa hacer el siguiente pedido:\n\n";
        cart.forEach(item => {
            message += `• ${item.qty}x ${item.name} ($${item.price})\n`;
        });
        message += `\n*Total Estimado: $${total.toFixed(2)}*`;

        const url = buildWhatsAppUrl(businessSettings?.whatsapp, message);
        window.open(url, '_blank');
    };

    const totalItems = cart.reduce((a, c) => a + c.qty, 0);

    return (
        <div className="catalog-view">
            <header className="catalog-header">
                <div className="catalog-header__inner">
                    <BrandLogo size="sm" subtitle="Catálogo Online" />
                    <div className="catalog-header__actions">
                        <button
                            className="cart-trigger-btn"
                            onClick={() => setIsCartOpen(!isCartOpen)}
                            aria-label="Abrir carrito"
                        >
                            <span>🛒</span>
                            <span className="cart-trigger-btn__label">Carrito</span>
                            <span className="cart-trigger-btn__badge">{totalItems}</span>
                        </button>
                        {onOpenContact && (
                            <button
                                className="admin-login-btn"
                                onClick={onOpenContact}
                                title="Ver contacto y ubicación"
                            >
                                📍
                            </button>
                        )}
                        <button
                            className="admin-login-btn"
                            onClick={onRequestLogin}
                        >
                            Admin
                        </button>
                    </div>
                </div>
            </header>

            <div className={`catalog-layout ${isCartOpen ? 'catalog-layout--cart-open' : ''}`}>
                {/* Product Grid / List */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', minWidth: 0 }}>
                    <div className="search-toolbar search-toolbar--with-sort">
                        <input
                            type="text"
                            placeholder="Buscar en el catálogo..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="search-toolbar__input"
                        />
                        <select
                            value={stockFilter}
                            onChange={(e) => setStockFilter(e.target.value)}
                            className="search-toolbar__select"
                        >
                            <option value="all">Todos los productos</option>
                            <option value="in_stock">Con stock</option>
                            <option value="out_of_stock">Sin stock</option>
                        </select>
                        <button
                            type="button"
                            className="sort-toggle-btn"
                            onClick={() => setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'))}
                            title={sortOrder === 'asc' ? 'Ordenado A → Z (tocar para Z → A)' : 'Ordenado Z → A (tocar para A → Z)'}
                            aria-label="Cambiar orden alfabético"
                        >
                            {sortOrder === 'asc' ? 'A→Z' : 'Z→A'}
                        </button>
                        <div className="view-toggle">
                            <button
                                className={viewMode === 'grid' ? 'active' : ''}
                                onClick={() => setViewMode('grid')}
                                title="Vista Cuadrícula"
                                aria-label="Vista Cuadrícula"
                            >
                                ⊞
                            </button>
                            <button
                                className={viewMode === 'list' ? 'active' : ''}
                                onClick={() => setViewMode('list')}
                                title="Vista Lista"
                                aria-label="Vista Lista"
                            >
                                ☰
                            </button>
                        </div>
                    </div>

                    {filteredProducts.length > 0 && (
                        <div className="catalog-results-meta">
                            <span>
                                {filteredProducts.length} {filteredProducts.length === 1 ? 'producto' : 'productos'}
                            </span>
                            <span>Tocá una foto para ampliar</span>
                        </div>
                    )}

                    {filteredProducts.length === 0 ? (
                        <div className="empty-state card">
                            <p style={{ fontSize: '1.1rem' }}>No encontramos lo que buscas.</p>
                            <small>Prueba con otro término de búsqueda.</small>
                        </div>
                    ) : (
                        <div className={viewMode === 'grid' ? 'product-grid' : 'product-list-view'}>
                            {filteredProducts.map(product => {
                                const isAvailable = product.quantity > 0;
                                return (
                                    <div key={product.id} className="product-card card">
                                        {product.image && (
                                            <button
                                                type="button"
                                                className="product-image-container product-image-trigger"
                                                onClick={() => setPreviewProduct(product)}
                                                aria-label={`Ampliar foto de ${product.name}`}
                                            >
                                                <img
                                                    src={product.image}
                                                    alt={product.name}
                                                    className="product-image"
                                                    loading="lazy"
                                                    onError={(e) => { e.currentTarget.parentElement.style.display = 'none'; }}
                                                />
                                                <span className="product-image-zoom-hint" aria-hidden="true">🔍</span>
                                            </button>
                                        )}
                                        <div className="product-info">
                                            <div className="product-header">
                                                <h3>{product.name}</h3>
                                                {isAvailable ? (
                                                    <span className="stock-badge in-stock">Disponible</span>
                                                ) : (
                                                    <span className="stock-badge low-stock">Agotado</span>
                                                )}
                                            </div>
                                            <p className="product-price">${Number(product.price).toFixed(2)}</p>
                                            {product.description && <p className="product-desc">{product.description}</p>}
                                        </div>

                                        {isAvailable && (
                                            <div className="product-actions" style={{ justifyContent: 'center' }}>
                                                <button className="btn btn-add-cart" onClick={() => addToCart(product)}>
                                                    🛒 Agregar
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>

                {/* Desktop Sidebar / Mobile Bottom Sheet Cart */}
                {isCartOpen && (
                    <>
                        <div
                            className="cart-backdrop"
                            onClick={() => setIsCartOpen(false)}
                            aria-hidden="true"
                        />
                        <aside className="card cart-drawer" aria-label="Tu Pedido">
                            <div className="cart-drawer__header">
                                <h2>Tu Pedido ({totalItems})</h2>
                                <button
                                    className="btn-icon btn-icon--sm"
                                    onClick={() => setIsCartOpen(false)}
                                    aria-label="Cerrar carrito"
                                >
                                    ✕
                                </button>
                            </div>
                            {cart.length === 0 ? (
                                <p style={{ color: 'var(--color-text-secondary)', padding: '1rem 0' }}>El carrito está vacío.</p>
                            ) : (
                                <>
                                    <ul className="cart-drawer__list">
                                        {cart.map(item => (
                                            <li key={item.id} className="cart-drawer__item">
                                                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem', marginBottom: '0.5rem' }}>
                                                    <span style={{ fontWeight: '500' }}>{item.name}</span>
                                                    <span style={{ fontWeight: '600', whiteSpace: 'nowrap' }}>${(item.price * item.qty).toFixed(2)}</span>
                                                </div>
                                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                                    <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                                                        <button className="btn-icon btn-icon--sm" onClick={() => updateQty(item.id, -1)} aria-label="Disminuir cantidad">-</button>
                                                        <span style={{ minWidth: '24px', textAlign: 'center', fontWeight: '600' }}>{item.qty}</span>
                                                        <button className="btn-icon btn-icon--sm" onClick={() => updateQty(item.id, 1)} aria-label="Aumentar cantidad">+</button>
                                                    </div>
                                                    <button className="btn-danger-outline" style={{ padding: '0.25rem 0.6rem', minHeight: '32px' }} onClick={() => removeFromCart(item.id)}>Quitar</button>
                                                </div>
                                            </li>
                                        ))}
                                    </ul>
                                    <div className="cart-drawer__footer">
                                        <div style={{ marginBottom: '1rem', fontSize: '1.2rem', fontWeight: 'bold', display: 'flex', justifyContent: 'space-between' }}>
                                            <span>Total</span>
                                            <span>${total.toFixed(2)}</span>
                                        </div>
                                        <button
                                            className="btn"
                                            style={{ backgroundColor: '#25D366', color: 'white', width: '100%' }}
                                            onClick={handleWhatsAppOrder}
                                        >
                                            📱 Pedir por WhatsApp
                                        </button>
                                    </div>
                                </>
                            )}
                        </aside>
                    </>
                )}
            </div>
            {!isCartOpen && !previewProduct && <WhatsAppButton whatsapp={businessSettings?.whatsapp} />}
            <ImageLightbox
                product={previewProduct}
                onClose={() => setPreviewProduct(null)}
                onAddToCart={addToCart}
            />
        </div>
    );
}
