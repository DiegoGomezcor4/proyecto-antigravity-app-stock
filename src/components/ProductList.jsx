import { useState, useMemo, useRef } from 'react';
import { toast } from 'sonner';
import { ImageLightbox } from './ImageLightbox';
import { ShareStatusModal } from './ShareStatusModal';
import { uploadProductImage } from '../lib/imageUpload';
import { formatCurrency } from '../lib/formatters';

export function ProductList({
    products,
    onDelete,
    onUpdateStock,
    onAddToCart,
    cart = [],
    businessSettings
}) {
    const [searchTerm, setSearchTerm] = useState('');
    const [statusProduct, setStatusProduct] = useState(null);
    const [previewProduct, setPreviewProduct] = useState(null);
    const [stockFilter, setStockFilter] = useState('all');
    const [selectedCategory, setSelectedCategory] = useState('all');
    const [sortBy, setSortBy] = useState('name_asc'); // name_asc | name_desc | price_asc | price_desc
    const [viewMode, setViewMode] = useState('list'); // 'grid' | 'list'

    // Inline editing state
    const [editingId, setEditingId] = useState(null);
    const [editForm, setEditForm] = useState(null);
    const [uploadingEditImage, setUploadingEditImage] = useState(false);
    const editFileInputRef = useRef(null);

    const categories = useMemo(() => {
        const set = new Set();
        products.forEach((p) => {
            const cat = (p.category || '').trim();
            if (cat) set.add(cat);
        });
        return Array.from(set).sort((a, b) => a.localeCompare(b, 'es', { sensitivity: 'base' }));
    }, [products]);

    const startEditing = (product) => {
        setEditingId(product.id);
        setEditForm({
            name: product.name || '',
            category: product.category || '',
            quantity: Number(product.quantity) || 0,
            minStock: Number(product.min_stock ?? product.minStock ?? 5),
            cost: product.cost ?? '',
            price: product.price ?? '',
            image: product.image || '',
            description: product.description || ''
        });
    };

    const cancelEditing = () => {
        setEditingId(null);
        setEditForm(null);
    };

    const handleEditChange = (field, value) => {
        setEditForm((prev) => ({ ...prev, [field]: value }));
    };

    const handleEditImageUpload = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setUploadingEditImage(true);
        try {
            const publicUrl = await uploadProductImage(file);
            handleEditChange('image', publicUrl);
            toast.success('Foto actualizada');
        } catch (err) {
            toast.error(err.message || 'Error al subir la foto');
        } finally {
            setUploadingEditImage(false);
            if (editFileInputRef.current) editFileInputRef.current.value = '';
        }
    };

    const handleEditMarginChange = (marginValue) => {
        setEditForm((prev) => {
            const costNum = Number(prev.cost) || 0;
            if (marginValue === '') {
                return { ...prev, price: costNum };
            }
            const newPrice = costNum * (1 + Number(marginValue) / 100);
            return { ...prev, price: newPrice.toFixed(2) };
        });
    };

    const handleSaveEdit = (e, productId) => {
        e.preventDefault();
        if (!editForm || !editForm.name.trim()) {
            toast.error('El nombre del producto es obligatorio');
            return;
        }

        onUpdateStock(productId, {
            name: editForm.name.trim(),
            category: (editForm.category || '').trim(),
            quantity: Math.max(0, Number(editForm.quantity) || 0),
            minStock: Math.max(0, Number(editForm.minStock) || 0),
            cost: Math.max(0, Number(editForm.cost) || 0),
            price: Math.max(0, Number(editForm.price) || 0),
            image: editForm.image.trim(),
            description: editForm.description.trim()
        });

        toast.success('Producto actualizado');
        cancelEditing();
    };

    const filteredProducts = products
        .filter((product) => {
            const q = searchTerm.toLowerCase();
            const matchesSearch =
                product.name.toLowerCase().includes(q) ||
                (product.category || '').toLowerCase().includes(q);
            const matchesStock =
                stockFilter === 'all' ? true :
                stockFilter === 'in_stock' ? product.quantity > 0 :
                product.quantity === 0;
            const matchesCategory =
                selectedCategory === 'all' ? true :
                (product.category || '').trim() === selectedCategory;

            return matchesSearch && matchesStock && matchesCategory;
        })
        .sort((a, b) => {
            if (sortBy === 'name_desc') return b.name.localeCompare(a.name, 'es', { sensitivity: 'base' });
            if (sortBy === 'price_asc') return (Number(a.price) || 0) - (Number(b.price) || 0);
            if (sortBy === 'price_desc') return (Number(b.price) || 0) - (Number(a.price) || 0);
            return a.name.localeCompare(b.name, 'es', { sensitivity: 'base' });
        });

    if (products.length === 0) {
        return (
            <div className="empty-state card">
                <p>No hay productos en el inventario.</p>
                <small>Agrega uno nuevo usando el formulario.</small>
            </div>
        );
    }

    return (
        <div className="product-list-container">
            <div className="search-toolbar search-toolbar--with-sort">
                <input
                    type="text"
                    placeholder="Buscar producto o categoría..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="search-toolbar__input"
                />
                <select
                    value={stockFilter}
                    onChange={(e) => setStockFilter(e.target.value)}
                    className="search-toolbar__select"
                    aria-label="Filtrar por stock"
                >
                    <option value="all">Todos</option>
                    <option value="in_stock">Con stock</option>
                    <option value="out_of_stock">Sin stock</option>
                </select>
                <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className="sort-select"
                    aria-label="Ordenar productos"
                >
                    <option value="name_asc">A → Z</option>
                    <option value="name_desc">Z → A</option>
                    <option value="price_asc">Menor $</option>
                    <option value="price_desc">Mayor $</option>
                </select>
                <div className="view-toggle">
                    <button
                        type="button"
                        className={viewMode === 'grid' ? 'active' : ''}
                        onClick={() => setViewMode('grid')}
                        title="Vista Cuadrícula"
                        aria-label="Vista Cuadrícula"
                    >
                        ⊞
                    </button>
                    <button
                        type="button"
                        className={viewMode === 'list' ? 'active' : ''}
                        onClick={() => setViewMode('list')}
                        title="Vista Lista"
                        aria-label="Vista Lista"
                    >
                        ☰
                    </button>
                </div>
            </div>

            {categories.length > 0 && (
                <div className="category-chips" role="tablist" aria-label="Filtrar por categoría">
                    <button
                        type="button"
                        className={`category-chip ${selectedCategory === 'all' ? 'active' : ''}`}
                        onClick={() => setSelectedCategory('all')}
                    >
                        Todos
                    </button>
                    {categories.map((cat) => (
                        <button
                            key={cat}
                            type="button"
                            className={`category-chip ${selectedCategory === cat ? 'active' : ''}`}
                            onClick={() => setSelectedCategory(cat)}
                        >
                            {cat}
                        </button>
                    ))}
                </div>
            )}

            {filteredProducts.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--color-text-secondary)' }}>
                    No se encontraron productos con esos filtros.
                </div>
            ) : (
                <div className={viewMode === 'grid' ? 'product-grid' : 'product-list-view'}>
                    {filteredProducts.map((product) => {
                        const isEditing = editingId === product.id && editForm;
                        const minStock = product.minStock ?? product.min_stock ?? 5;
                        const isLowStock = product.quantity < minStock;
                        const cartEntry = cart.find((item) => item.product.id === product.id);
                        const inCartQty = cartEntry ? cartEntry.quantity : 0;

                        if (isEditing) {
                            const costVal = Number(editForm.cost) || 0;
                            const priceVal = Number(editForm.price) || 0;
                            const marginPercent = (costVal > 0 && priceVal > 0)
                                ? (((priceVal - costVal) / costVal) * 100).toFixed(1)
                                : (costVal === 0 && priceVal > 0 ? '100' : '0');
                            const netProfit = priceVal - costVal;

                            return (
                                <form
                                    key={product.id}
                                    onSubmit={(e) => handleSaveEdit(e, product.id)}
                                    className="card product-card product-card--editing"
                                >
                                    <div className="inline-edit__header">
                                        <strong>✏️ Editando producto</strong>
                                        <button
                                            type="button"
                                            className="btn-icon btn-icon--sm"
                                            onClick={cancelEditing}
                                            aria-label="Cancelar edición"
                                        >
                                            ✕
                                        </button>
                                    </div>

                                    <div className="form-row">
                                        <div className="form-group">
                                            <label>Nombre</label>
                                            <input
                                                type="text"
                                                value={editForm.name}
                                                onChange={(e) => handleEditChange('name', e.target.value)}
                                                required
                                            />
                                        </div>
                                        <div className="form-group">
                                            <label>Categoría</label>
                                            <input
                                                type="text"
                                                list="inline-categories-list"
                                                value={editForm.category}
                                                onChange={(e) => handleEditChange('category', e.target.value)}
                                                placeholder="Ej: Periféricos..."
                                            />
                                            <datalist id="inline-categories-list">
                                                {categories.map((cat) => (
                                                    <option key={cat} value={cat} />
                                                ))}
                                            </datalist>
                                        </div>
                                    </div>

                                    <div className="form-row">
                                        <div className="form-group">
                                            <label>Stock (Cantidad)</label>
                                            <div className="inline-stock-stepper">
                                                <button
                                                    type="button"
                                                    className="btn-icon"
                                                    onClick={() => handleEditChange('quantity', Math.max(0, (Number(editForm.quantity) || 0) - 1))}
                                                    title="Disminuir Stock"
                                                    aria-label="Disminuir stock"
                                                >
                                                    -
                                                </button>
                                                <input
                                                    type="number"
                                                    min="0"
                                                    value={editForm.quantity}
                                                    onChange={(e) => handleEditChange('quantity', e.target.value)}
                                                    style={{ textAlign: 'center', fontWeight: '700' }}
                                                />
                                                <button
                                                    type="button"
                                                    className="btn-icon"
                                                    onClick={() => handleEditChange('quantity', (Number(editForm.quantity) || 0) + 1)}
                                                    title="Aumentar Stock"
                                                    aria-label="Aumentar stock"
                                                >
                                                    +
                                                </button>
                                            </div>
                                        </div>

                                        <div className="form-group">
                                            <label>Stock Mínimo</label>
                                            <input
                                                type="number"
                                                min="0"
                                                value={editForm.minStock}
                                                onChange={(e) => handleEditChange('minStock', e.target.value)}
                                            />
                                        </div>
                                    </div>

                                    <div className="form-row--3">
                                        <div className="form-group">
                                            <label>Costo ($)</label>
                                            <input
                                                type="number"
                                                min="0"
                                                step="0.01"
                                                value={editForm.cost}
                                                onChange={(e) => handleEditChange('cost', e.target.value)}
                                            />
                                        </div>
                                        <div className="form-group">
                                            <label>Margen %</label>
                                            <input
                                                type="number"
                                                min="0"
                                                step="0.1"
                                                value={marginPercent}
                                                onChange={(e) => handleEditMarginChange(e.target.value)}
                                                disabled={!editForm.cost || Number(editForm.cost) === 0}
                                            />
                                        </div>
                                        <div className="form-group">
                                            <label>Precio ($)</label>
                                            <input
                                                type="number"
                                                min="0"
                                                step="0.01"
                                                value={editForm.price}
                                                onChange={(e) => handleEditChange('price', e.target.value)}
                                            />
                                        </div>
                                    </div>

                                    {(priceVal > 0 || costVal > 0) && (
                                        <div className="inline-edit__profit">
                                            Ganancia neta: <strong>{formatCurrency(netProfit)}</strong>
                                        </div>
                                    )}

                                    <div className="form-group">
                                        <label>Foto del Producto</label>
                                        <input
                                            ref={editFileInputRef}
                                            type="file"
                                            accept="image/*"
                                            onChange={handleEditImageUpload}
                                            style={{ display: 'none' }}
                                        />
                                        <button
                                            type="button"
                                            className="btn btn-secondary"
                                            disabled={uploadingEditImage}
                                            onClick={() => editFileInputRef.current?.click()}
                                        >
                                            {uploadingEditImage ? 'Subiendo foto...' : '📷 Subir o sacar foto'}
                                        </button>
                                        <input
                                            type="url"
                                            value={editForm.image}
                                            onChange={(e) => handleEditChange('image', e.target.value)}
                                            placeholder="O pegá una URL: https://ejemplo.com/imagen.jpg"
                                            style={{ marginTop: '0.45rem' }}
                                        />
                                    </div>

                                    <div className="form-group">
                                        <label>Descripción</label>
                                        <textarea
                                            rows="2"
                                            value={editForm.description}
                                            onChange={(e) => handleEditChange('description', e.target.value)}
                                        />
                                    </div>

                                    <div className="inline-edit__actions">
                                        <button type="button" className="btn btn-secondary" onClick={cancelEditing}>
                                            Cancelar
                                        </button>
                                        <button type="submit" className="btn btn-primary" disabled={uploadingEditImage}>
                                            ✓ Guardar cambios
                                        </button>
                                    </div>
                                </form>
                            );
                        }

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
                                        <div>
                                            {product.category && (
                                                <span className="product-category-tag">{product.category}</span>
                                            )}
                                            <h3>{product.name}</h3>
                                        </div>
                                        <span className={`stock-badge ${isLowStock ? 'low-stock' : 'in-stock'}`}>
                                            {product.quantity} unid.
                                        </span>
                                    </div>

                                    <p className="product-price">{formatCurrency(product.price)}</p>
                                    {product.cost > 0 && (
                                        <small className="product-cost">Costo: {formatCurrency(product.cost)}</small>
                                    )}

                                    {product.description && <p className="product-desc">{product.description}</p>}
                                </div>

                                <div className="product-actions">
                                    {onAddToCart && (
                                        <button
                                            type="button"
                                            className="btn-cart-quick"
                                            disabled={product.quantity <= 0}
                                            onClick={() => onAddToCart(product, 1)}
                                            title={product.quantity > 0 ? 'Agregar 1 unidad al carrito de venta' : 'Sin stock'}
                                        >
                                            🛒 +1{inCartQty > 0 ? ` (${inCartQty})` : ''}
                                        </button>
                                    )}
                                    <button
                                        type="button"
                                        className="btn-icon"
                                        onClick={() => startEditing(product)}
                                        title="Editar producto y stock"
                                        aria-label={`Editar ${product.name}`}
                                    >
                                        ✏️
                                    </button>
                                    <button
                                        type="button"
                                        className="btn-icon"
                                        onClick={() => setStatusProduct(product)}
                                        title="Abrir imagen para compartir"
                                        aria-label={`Compartir ${product.name}`}
                                        style={{ color: '#a78bfa', borderColor: 'rgba(139, 92, 246, 0.35)' }}
                                    >
                                        📸
                                    </button>
                                    <button
                                        type="button"
                                        className="btn-danger-outline"
                                        onClick={() => {
                                            if (confirm('¿Estás seguro de eliminar este producto?')) {
                                                onDelete(product.id);
                                                toast.success('Producto eliminado');
                                            }
                                        }}
                                    >
                                        Eliminar
                                    </button>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            <ImageLightbox
                product={previewProduct}
                onClose={() => setPreviewProduct(null)}
            />

            <ShareStatusModal
                product={statusProduct}
                businessSettings={businessSettings}
                onClose={() => setStatusProduct(null)}
            />
        </div>
    );
}
