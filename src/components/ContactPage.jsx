import { useState } from 'react';
import { BrandLogo } from './BrandLogo';
import { buildWhatsAppUrl, cleanWhatsAppDigits } from '../hooks/useBusinessSettings';
import { toast } from 'sonner';

function buildInstagramUrl(handle) {
    if (!handle) return '';
    if (handle.startsWith('http://') || handle.startsWith('https://')) return handle;
    const clean = handle.replace(/^@/, '').trim();
    return `https://instagram.com/${clean}`;
}

function extractMapQuery(settings) {
    if (settings.address) return settings.address;
    if (settings.maps_url) {
        try {
            const parsed = new URL(settings.maps_url);
            const q = parsed.searchParams.get('q') || parsed.searchParams.get('query');
            if (q) return q;
        } catch {
            // ignore URL parse errors
        }
    }
    return '';
}

export function ContactPage({ settings, onGoToCatalog }) {
    const [name, setName] = useState('');
    const [phone, setPhone] = useState('');
    const [message, setMessage] = useState('');

    const whatsappDigits = cleanWhatsAppDigits(settings.whatsapp);
    const mapQuery = extractMapQuery(settings);
    const mapsLink = settings.maps_url || (mapQuery ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapQuery)}` : '');
    const mapEmbedSrc = mapQuery
        ? `https://maps.google.com/maps?q=${encodeURIComponent(mapQuery)}&t=&z=15&ie=UTF8&iwloc=&output=embed`
        : '';

    const handleFormSubmit = (e) => {
        e.preventDefault();
        if (!name.trim() || !message.trim()) return;

        let text = `Hola ${settings.business_name || 'GeeksyStockWeb'}! Soy ${name.trim()}.`;
        if (phone.trim()) text += `\nMi contacto: ${phone.trim()}`;
        text += `\n\nConsulta:\n${message.trim()}`;

        window.open(buildWhatsAppUrl(settings.whatsapp, text), '_blank');
        toast.success('Abriendo WhatsApp con tu consulta');
        setName('');
        setPhone('');
        setMessage('');
    };

    return (
        <div className="contact-page">
            <header className="contact-page__hero card">
                <BrandLogo
                    size="md"
                    subtitle={settings.business_name && settings.business_name !== 'GeeksyStockWeb' ? settings.business_name : 'Contacto y Ubicación'}
                    align="center"
                />
                {settings.welcome_message && (
                    <p className="contact-page__welcome">{settings.welcome_message}</p>
                )}

                <div className="contact-page__cta-row">
                    <a
                        href={buildWhatsAppUrl(settings.whatsapp, `Hola! Vengo desde el QR de ${settings.business_name || 'GeeksyStockWeb'}.`)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn"
                        style={{ backgroundColor: '#25D366', color: 'white', textDecoration: 'none' }}
                    >
                        💬 Escribir por WhatsApp
                    </a>
                    <button
                        type="button"
                        className="btn btn-primary"
                        onClick={onGoToCatalog}
                    >
                        🛍️ Ver Catálogo Online
                    </button>
                </div>
            </header>

            <section className="card contact-page__section">
                <h2>Información de Contacto</h2>
                <div className="contact-info-list">
                    {whatsappDigits && (
                        <a
                            href={buildWhatsAppUrl(settings.whatsapp)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="contact-info-item"
                        >
                            <span className="contact-info-item__icon">📱</span>
                            <div>
                                <div className="contact-info-item__label">WhatsApp</div>
                                <div className="contact-info-item__value">+{whatsappDigits}</div>
                            </div>
                        </a>
                    )}

                    {settings.instagram && (
                        <a
                            href={buildInstagramUrl(settings.instagram)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="contact-info-item"
                        >
                            <span className="contact-info-item__icon">📸</span>
                            <div>
                                <div className="contact-info-item__label">Instagram</div>
                                <div className="contact-info-item__value">{settings.instagram}</div>
                            </div>
                        </a>
                    )}

                    {settings.email && (
                        <a
                            href={`mailto:${settings.email}`}
                            className="contact-info-item"
                        >
                            <span className="contact-info-item__icon">✉️</span>
                            <div>
                                <div className="contact-info-item__label">Email</div>
                                <div className="contact-info-item__value">{settings.email}</div>
                            </div>
                        </a>
                    )}

                    {settings.hours && (
                        <div className="contact-info-item">
                            <span className="contact-info-item__icon">🕒</span>
                            <div>
                                <div className="contact-info-item__label">Horarios</div>
                                <div className="contact-info-item__value">{settings.hours}</div>
                            </div>
                        </div>
                    )}

                    {settings.address && (
                        <div className="contact-info-item">
                            <span className="contact-info-item__icon">📍</span>
                            <div>
                                <div className="contact-info-item__label">Dirección</div>
                                <div className="contact-info-item__value">{settings.address}</div>
                            </div>
                        </div>
                    )}
                </div>
            </section>

            {(mapEmbedSrc || mapsLink) && (
                <section className="card contact-page__section">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', marginBottom: '0.85rem', flexWrap: 'wrap' }}>
                        <h2 style={{ margin: 0 }}>📍 Ubicación</h2>
                        {mapsLink && (
                            <a
                                href={mapsLink}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="admin-login-btn"
                                style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center' }}
                            >
                                Cómo llegar ↗
                            </a>
                        )}
                    </div>
                    {mapEmbedSrc && (
                        <div className="contact-map-frame">
                            <iframe
                                title="Mapa de ubicación"
                                src={mapEmbedSrc}
                                loading="lazy"
                                referrerPolicy="no-referrer-when-downgrade"
                                allowFullScreen
                            />
                        </div>
                    )}
                </section>
            )}

            <section className="card contact-page__section">
                <h2 style={{ marginBottom: '0.85rem' }}>✉️ Envianos tu consulta</h2>
                <form onSubmit={handleFormSubmit}>
                    <div className="form-row">
                        <div className="form-group">
                            <label htmlFor="contact-name">Tu nombre</label>
                            <input
                                id="contact-name"
                                type="text"
                                placeholder="Ej: Juan Pérez"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                required
                            />
                        </div>
                        <div className="form-group">
                            <label htmlFor="contact-phone">Teléfono o Email (opcional)</label>
                            <input
                                id="contact-phone"
                                type="text"
                                placeholder="Ej: 3794..."
                                value={phone}
                                onChange={(e) => setPhone(e.target.value)}
                            />
                        </div>
                    </div>
                    <div className="form-group">
                        <label htmlFor="contact-message">¿En qué te podemos ayudar?</label>
                        <textarea
                            id="contact-message"
                            rows="3"
                            placeholder="Escribí tu consulta o producto de interés..."
                            value={message}
                            onChange={(e) => setMessage(e.target.value)}
                            required
                        />
                    </div>
                    <button type="submit" className="btn" style={{ backgroundColor: '#25D366', color: 'white' }}>
                        📱 Enviar consulta por WhatsApp
                    </button>
                </form>
            </section>
        </div>
    );
}
