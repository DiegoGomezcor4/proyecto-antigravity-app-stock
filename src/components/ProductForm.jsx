import { useState, useRef } from 'react';
import { toast } from 'sonner';
import { uploadProductImage } from '../lib/imageUpload';
import { formatCurrency } from '../lib/formatters';

const DEFAULT_STATE = {
    name: '',
    category: '',
    quantity: '',
    price: '',
    cost: '',
    minStock: '5',
    image: '',
    description: ''
};

export function ProductForm({ onAdd, existingCategories = [] }) {
    const [formData, setFormData] = useState(DEFAULT_STATE);
    const [uploadingImage, setUploadingImage] = useState(false);
    const fileInputRef = useRef(null);

    const handleSubmit = (e) => {
        e.preventDefault();
        if (!formData.name || formData.quantity === '') return;

        const productData = {
            ...formData,
            name: formData.name.trim(),
            category: formData.category.trim(),
            image: formData.image.trim(),
            description: formData.description.trim(),
            quantity: Math.max(0, Number(formData.quantity) || 0),
            price: Math.max(0, Number(formData.price) || 0),
            cost: Math.max(0, Number(formData.cost) || 0),
            minStock: Math.max(0, Number(formData.minStock) || 0)
        };

        onAdd(productData);
        toast.success('Producto agregado');
        setFormData(DEFAULT_STATE);
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleFileUpload = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setUploadingImage(true);
        try {
            const publicUrl = await uploadProductImage(file);
            setFormData(prev => ({ ...prev, image: publicUrl }));
            toast.success('Foto subida correctamente');
        } catch (err) {
            toast.error(err.message || 'Error al subir la foto');
        } finally {
            setUploadingImage(false);
            if (fileInputRef.current) fileInputRef.current.value = '';
        }
    };

    const handleMarginChange = (e) => {
        const marginValue = e.target.value;
        const cost = Number(formData.cost) || 0;

        if (!marginValue) {
            setFormData(prev => ({ ...prev, price: cost }));
            return;
        }

        const marginPercent = Number(marginValue);
        const newPrice = cost * (1 + marginPercent / 100);

        setFormData(prev => ({
            ...prev,
            price: newPrice.toFixed(2)
        }));
    };

    const cost = Number(formData.cost) || 0;
    const price = Number(formData.price) || 0;

    const currentMarginPercent = (cost > 0 && price > 0)
        ? (((price - cost) / cost) * 100).toFixed(1)
        : (cost === 0 && price > 0 ? '100' : '0');

    const marginAmount = price - cost;

    return (
        <form onSubmit={handleSubmit} className="product-form card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                <h2>Agregar Producto</h2>
            </div>

            <div className="form-group">
                <label htmlFor="name">Nombre del Producto</label>
                <input
                    type="text"
                    id="name"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    placeholder="Ej: Auriculares Gamer RGB"
                    required
                />
            </div>

            <div className="form-group">
                <label htmlFor="category">Categoría (Opcional)</label>
                <input
                    type="text"
                    id="category"
                    name="category"
                    list="product-categories-list"
                    value={formData.category}
                    onChange={handleChange}
                    placeholder="Ej: Periféricos, Accesorios, Figuras..."
                />
                <datalist id="product-categories-list">
                    {existingCategories.map((cat) => (
                        <option key={cat} value={cat} />
                    ))}
                </datalist>
            </div>

            <div className="form-group">
                <label htmlFor="image">Foto del Producto</label>
                <div className="image-upload-row">
                    <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleFileUpload}
                        style={{ display: 'none' }}
                    />
                    <button
                        type="button"
                        className="btn btn-secondary"
                        disabled={uploadingImage}
                        onClick={() => fileInputRef.current?.click()}
                    >
                        {uploadingImage ? 'Subiendo foto...' : '📷 Subir o sacar foto'}
                    </button>
                </div>
                <input
                    type="url"
                    id="image"
                    name="image"
                    value={formData.image}
                    onChange={handleChange}
                    placeholder="O pegá una URL: https://ejemplo.com/imagen.jpg"
                    style={{ marginTop: '0.5rem' }}
                />
                {formData.image && (
                    <div className="form-image-preview">
                        <img src={formData.image} alt="Vista previa" onError={(e) => { e.currentTarget.style.display = 'none'; }} />
                        <button
                            type="button"
                            className="btn-danger-outline"
                            style={{ padding: '0.2rem 0.55rem', minHeight: '30px' }}
                            onClick={() => setFormData(prev => ({ ...prev, image: '' }))}
                        >
                            Quitar
                        </button>
                    </div>
                )}
            </div>

            <div className="form-row">
                <div className="form-group">
                    <label htmlFor="quantity">Cantidad</label>
                    <input
                        type="number"
                        id="quantity"
                        name="quantity"
                        value={formData.quantity}
                        onChange={handleChange}
                        min="0"
                        required
                    />
                </div>

                <div className="form-group">
                    <label htmlFor="minStock">Alerta Stock Mín.</label>
                    <input
                        type="number"
                        id="minStock"
                        name="minStock"
                        value={formData.minStock}
                        onChange={handleChange}
                        min="0"
                    />
                </div>
            </div>

            <div className="form-row--3">
                <div className="form-group">
                    <label htmlFor="cost">Costo ($)</label>
                    <input
                        type="number"
                        id="cost"
                        name="cost"
                        value={formData.cost}
                        onChange={handleChange}
                        min="0"
                        step="0.01"
                    />
                </div>

                <div className="form-group">
                    <label htmlFor="margin">Margen %</label>
                    <input
                        type="number"
                        id="margin"
                        name="margin"
                        value={currentMarginPercent}
                        onChange={handleMarginChange}
                        placeholder="%"
                        min="0"
                        step="0.1"
                        disabled={!formData.cost || Number(formData.cost) === 0}
                        title={(!formData.cost || Number(formData.cost) === 0) ? 'Ingrese un costo primero' : ''}
                    />
                </div>

                <div className="form-group">
                    <label htmlFor="price">Precio Venta ($)</label>
                    <input
                        type="number"
                        id="price"
                        name="price"
                        value={formData.price}
                        onChange={handleChange}
                        min="0"
                        step="0.01"
                    />
                </div>
            </div>

            {(price > 0 || cost > 0) && (
                <div className="inline-edit__profit">
                    <span>Ganancia Neta: <strong>{formatCurrency(marginAmount)}</strong></span>
                </div>
            )}

            <div className="form-group">
                <label htmlFor="description">Descripción (Opcional)</label>
                <textarea
                    id="description"
                    name="description"
                    value={formData.description}
                    onChange={handleChange}
                    rows="3"
                />
            </div>

            <button type="submit" className="btn btn-primary" disabled={uploadingImage}>
                Guardar Producto
            </button>
        </form>
    );
}
