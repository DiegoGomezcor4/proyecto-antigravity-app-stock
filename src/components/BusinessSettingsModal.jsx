import { useState, useEffect } from 'react';
import QRCode from 'qrcode';
import { toast } from 'sonner';
import { buildContactPageUrl } from '../hooks/useBusinessSettings';

export function BusinessSettingsModal({ isOpen, settings, onSave, onClose, onPreviewContact }) {
    const [formData, setFormData] = useState(settings);
    const [saving, setSaving] = useState(false);
    const [qrPreview, setQrPreview] = useState('');

    useEffect(() => {
        if (isOpen) {
            setFormData(settings);
        }
    }, [isOpen, settings]);

    const contactUrl = buildContactPageUrl(formData);

    useEffect(() => {
        if (!isOpen) return;
        let active = true;

        QRCode.toDataURL(contactUrl, {
            width: 180,
            margin: 1,
            color: {
                dark: '#0f172a',
                light: '#ffffff'
            }
        })
            .then((url) => {
                if (active) setQrPreview(url);
            })
            .catch((err) => {
                console.error('Error generating QR preview:', err);
            });

        return () => { active = false; };
    }, [isOpen, contactUrl]);

    useEffect(() => {
        if (!isOpen) return;
        const onKeyDown = (e) => {
            if (e.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [isOpen, onClose]);

    if (!isOpen) return null;

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData((prev) => ({ ...prev, [name]: value }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSaving(true);
        try {
            const result = await onSave(formData);
            if (result.localOnly) {
                toast.warning('Guardado en este dispositivo. Ejecutá supabase_mejoras_migration.sql en Supabase para sincronizarlo.');
            } else {
                toast.success('Datos de contacto guardados');
            }
            onClose();
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="modal-overlay" onClick={onClose} role="dialog" aria-modal="true" aria-label="Datos de contacto del negocio">
            <div
                className="card settings-modal"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="settings-modal__header">
                    <div>
                        <h2 style={{ margin: 0, fontSize: '1.2rem' }}>⚙️ Datos de Contacto y QR</h2>
                        <small style={{ color: 'var(--color-text-secondary)' }}>
                            Se muestran en la imagen para compartir y en tu página pública del QR
                        </small>
                    </div>
                    <button type="button" className="btn-icon btn-icon--sm" onClick={onClose} aria-label="Cerrar">✕</button>
                </div>

                <form onSubmit={handleSubmit} className="settings-modal__body">
                    <div className="form-row">
                        <div className="form-group">
                            <label htmlFor="business_name">Nombre del negocio</label>
                            <input
                                id="business_name"
                                name="business_name"
                                type="text"
                                value={formData.business_name || ''}
                                onChange={handleChange}
                                placeholder="GeeksyStockWeb"
                            />
                        </div>
                        <div className="form-group">
                            <label htmlFor="whatsapp">WhatsApp (con cód. país)</label>
                            <input
                                id="whatsapp"
                                name="whatsapp"
                                type="tel"
                                value={formData.whatsapp || ''}
                                onChange={handleChange}
                                placeholder="5493794145743"
                            />
                        </div>
                    </div>

                    <div className="form-row">
                        <div className="form-group">
                            <label htmlFor="instagram">Instagram</label>
                            <input
                                id="instagram"
                                name="instagram"
                                type="text"
                                value={formData.instagram || ''}
                                onChange={handleChange}
                                placeholder="@geeksy.store"
                            />
                        </div>
                        <div className="form-group">
                            <label htmlFor="email">Email</label>
                            <input
                                id="email"
                                name="email"
                                type="email"
                                value={formData.email || ''}
                                onChange={handleChange}
                                placeholder="contacto@geeksy.com"
                            />
                        </div>
                    </div>

                    <div className="form-row">
                        <div className="form-group">
                            <label htmlFor="address">Dirección / Ubicación</label>
                            <input
                                id="address"
                                name="address"
                                type="text"
                                value={formData.address || ''}
                                onChange={handleChange}
                                placeholder="Av. Principal 1234, Ciudad"
                            />
                        </div>
                        <div className="form-group">
                            <label htmlFor="hours">Horarios de atención</label>
                            <input
                                id="hours"
                                name="hours"
                                type="text"
                                value={formData.hours || ''}
                                onChange={handleChange}
                                placeholder="Lun a Sáb 9:00 - 20:00"
                            />
                        </div>
                    </div>

                    <div className="form-group">
                        <label htmlFor="maps_url">Link de Google Maps (opcional)</label>
                        <input
                            id="maps_url"
                            name="maps_url"
                            type="url"
                            value={formData.maps_url || ''}
                            onChange={handleChange}
                            placeholder="https://maps.google.com/?q=..."
                        />
                    </div>

                    <div className="form-group">
                        <label htmlFor="public_url">URL pública de tu web para el QR (opcional)</label>
                        <input
                            id="public_url"
                            name="public_url"
                            type="url"
                            value={formData.public_url || ''}
                            onChange={handleChange}
                            placeholder="https://tu-tienda.vercel.app (si queda vacío usa la URL actual)"
                        />
                    </div>

                    <div className="form-group">
                        <label htmlFor="welcome_message">Mensaje de bienvenida</label>
                        <textarea
                            id="welcome_message"
                            name="welcome_message"
                            rows="2"
                            value={formData.welcome_message || ''}
                            onChange={handleChange}
                            placeholder="¡Hola! Contactanos por cualquier consulta o pedido."
                        />
                    </div>

                    <div className="qr-preview-box">
                        {qrPreview && (
                            <img src={qrPreview} alt="Vista previa del código QR" className="qr-preview-box__img" />
                        )}
                        <div className="qr-preview-box__info">
                            <strong>QR de contacto</strong>
                            <p>{contactUrl}</p>
                            {onPreviewContact && (
                                <button
                                    type="button"
                                    className="admin-login-btn"
                                    style={{ marginTop: '0.4rem' }}
                                    onClick={() => {
                                        onClose();
                                        onPreviewContact();
                                    }}
                                >
                                    Ver página de contacto
                                </button>
                            )}
                        </div>
                    </div>

                    <div className="settings-modal__footer">
                        <button type="button" className="btn btn-secondary" onClick={onClose}>
                            Cancelar
                        </button>
                        <button type="submit" className="btn btn-primary" disabled={saving}>
                            {saving ? 'Guardando...' : 'Guardar Contacto'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
