import { useEffect } from 'react';

export function ImageLightbox({ product, onClose, onAddToCart }) {
    useEffect(() => {
        if (!product) return;

        const handleKeyDown = (e) => {
            if (e.key === 'Escape') onClose();
        };

        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        window.addEventListener('keydown', handleKeyDown);

        return () => {
            document.body.style.overflow = prevOverflow;
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [product, onClose]);

    if (!product) return null;

    const isAvailable = product.quantity > 0;

    return (
        <div
            className="lightbox-overlay"
            onClick={onClose}
            role="dialog"
            aria-modal="true"
            aria-label={`Vista ampliada de ${product.name}`}
        >
            <div className="lightbox-content" onClick={(e) => e.stopPropagation()}>
                <button
                    type="button"
                    className="lightbox-close"
                    onClick={onClose}
                    aria-label="Cerrar imagen"
                >
                    ✕
                </button>

                <div className="lightbox-image-wrap">
                    <img
                        src={product.image}
                        alt={product.name}
                        className="lightbox-image"
                    />
                </div>

                <div className="lightbox-details">
                    <div className="lightbox-details__header">
                        <h3>{product.name}</h3>
                        <span className={`stock-badge ${isAvailable ? 'in-stock' : 'low-stock'}`}>
                            {onAddToCart
                                ? (isAvailable ? 'Disponible' : 'Agotado')
                                : `${product.quantity} unid.`}
                        </span>
                    </div>

                    <p className="lightbox-details__price">
                        ${Number(product.price).toFixed(2)}
                    </p>

                    {product.description && (
                        <p className="lightbox-details__desc">{product.description}</p>
                    )}

                    {onAddToCart && isAvailable && (
                        <button
                            type="button"
                            className="btn btn-add-cart"
                            onClick={() => {
                                onAddToCart(product);
                                onClose();
                            }}
                        >
                            🛒 Agregar al Carrito
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}
