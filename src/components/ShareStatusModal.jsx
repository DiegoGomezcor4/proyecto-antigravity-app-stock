import { useState, useEffect, useRef } from 'react';
import html2canvas from 'html2canvas';
import QRCode from 'qrcode';
import { toast } from 'sonner';
import { buildContactPageUrl, cleanWhatsAppDigits } from '../hooks/useBusinessSettings';
import { formatCurrency } from '../lib/formatters';

export function ShareStatusModal({ product, businessSettings, onClose }) {
    const templateRef = useRef(null);
    const [qrDataUrl, setQrDataUrl] = useState('');
    const [previewUrl, setPreviewUrl] = useState('');
    const [pngBlob, setPngBlob] = useState(null);
    const [generating, setGenerating] = useState(false);
    const [copying, setCopying] = useState(false);

    const contactUrl = buildContactPageUrl(businessSettings);
    const whatsappDigits = cleanWhatsAppDigits(businessSettings?.whatsapp);
    const businessName = businessSettings?.business_name || 'GeeksyStockWeb';

    useEffect(() => {
        if (!product) return;

        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';

        const onKeyDown = (e) => {
            if (e.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', onKeyDown);

        return () => {
            document.body.style.overflow = prevOverflow;
            window.removeEventListener('keydown', onKeyDown);
        };
    }, [product, onClose]);

    useEffect(() => {
        if (!product) {
            setPreviewUrl('');
            setPngBlob(null);
            return;
        }

        let cancelled = false;
        let createdObjectUrl = '';

        async function renderShareImage() {
            setGenerating(true);
            setPreviewUrl('');
            setPngBlob(null);

            try {
                const qr = await QRCode.toDataURL(contactUrl, {
                    width: 240,
                    margin: 1,
                    color: {
                        dark: '#0f172a',
                        light: '#ffffff'
                    }
                });
                if (cancelled) return;
                setQrDataUrl(qr);

                await new Promise((resolve) => setTimeout(resolve, 450));
                if (cancelled || !templateRef.current) return;

                const canvas = await html2canvas(templateRef.current, {
                    scale: 1,
                    useCORS: true,
                    allowTaint: false,
                    backgroundColor: '#0f172a',
                    width: 1080,
                    height: 1920,
                    windowWidth: 1080,
                    windowHeight: 1920
                });

                if (cancelled) return;

                const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
                if (!blob || cancelled) {
                    throw new Error('No se pudo generar el archivo PNG');
                }

                createdObjectUrl = URL.createObjectURL(blob);
                setPngBlob(blob);
                setPreviewUrl(createdObjectUrl);
            } catch (err) {
                console.error('Error generating share image:', err);
                if (!cancelled) {
                    toast.error('No se pudo generar la imagen completa (revisá si la URL de la foto permite compartir).');
                }
            } finally {
                if (!cancelled) setGenerating(false);
            }
        }

        renderShareImage();

        return () => {
            cancelled = true;
            if (createdObjectUrl) URL.revokeObjectURL(createdObjectUrl);
        };
    }, [product, contactUrl, businessSettings]);

    if (!product) return null;

    const shortFileName = `geeksy_${product.name.substring(0, 20).replace(/[^a-zA-Z0-9_-]/g, '_')}.png`;
    const shareCaption = `*${product.name}*\nPrecio: ${formatCurrency(product.price)}\n${product.quantity > 0 ? '✅ Stock disponible' : 'Consultar disponibilidad'}\n📲 Más info y catálogo: ${contactUrl}`;

    const handleDownload = () => {
        if (!previewUrl) return;
        const a = document.createElement('a');
        a.href = previewUrl;
        a.download = shortFileName;
        a.click();
        toast.success('Imagen descargada');
    };

    const handleCopy = async () => {
        if (!pngBlob) return;
        setCopying(true);
        try {
            if (navigator.clipboard && window.ClipboardItem) {
                await navigator.clipboard.write([
                    new window.ClipboardItem({ 'image/png': pngBlob })
                ]);
                toast.success('¡Imagen copiada! Pegala en WhatsApp o donde quieras');
            } else {
                handleDownload();
                toast.info('Tu navegador no permite copiar imágenes directo; se descargó el PNG.');
            }
        } catch (err) {
            console.error('Clipboard error:', err);
            handleDownload();
            toast.info('No se pudo copiar al portapapeles; se descargó el PNG.');
        } finally {
            setCopying(false);
        }
    };

    const handleWhatsAppShare = async () => {
        if (!pngBlob) return;

        try {
            const file = new File([pngBlob], shortFileName, { type: 'image/png' });
            if (navigator.canShare && navigator.canShare({ files: [file] })) {
                await navigator.share({
                    files: [file],
                    title: product.name,
                    text: shareCaption
                });
                return;
            }
        } catch (err) {
            if (err?.name === 'AbortError') return;
            console.warn('Web Share fallback:', err);
        }

        let copied = false;
        try {
            if (navigator.clipboard && window.ClipboardItem) {
                await navigator.clipboard.write([
                    new window.ClipboardItem({ 'image/png': pngBlob })
                ]);
                copied = true;
            }
        } catch {
            copied = false;
        }

        if (!copied) {
            handleDownload();
        }

        const waUrl = `https://wa.me/?text=${encodeURIComponent(shareCaption)}`;
        window.open(waUrl, '_blank');
        toast.success(
            copied
                ? 'Imagen copiada: pegala en el chat de WhatsApp con Ctrl+V'
                : 'Imagen descargada: adjuntala en el chat de WhatsApp'
        );
    };

    return (
        <div
            className="share-modal-overlay"
            onClick={onClose}
            role="dialog"
            aria-modal="true"
            aria-label={`Compartir ${product.name}`}
        >
            <div className="share-modal-shell" onClick={(e) => e.stopPropagation()}>
                <div className="share-modal-topbar">
                    <div className="share-modal-topbar__title">
                        <strong>📸 Imagen para Compartir</strong>
                        <small>{product.name}</small>
                    </div>
                    <button
                        type="button"
                        className="lightbox-close"
                        style={{ position: 'static' }}
                        onClick={onClose}
                        aria-label="Cerrar"
                    >
                        ✕
                    </button>
                </div>

                <div className="share-modal-stage">
                    {generating ? (
                        <div className="share-modal-loading">
                            <div className="share-spinner" />
                            <p>Generando imagen con QR y datos de contacto...</p>
                        </div>
                    ) : previewUrl ? (
                        <img
                            src={previewUrl}
                            alt={`Imagen promocional de ${product.name}`}
                            className="share-modal-preview-img"
                        />
                    ) : (
                        <div className="share-modal-loading">
                            <p>No se pudo renderizar la vista previa.</p>
                        </div>
                    )}
                </div>

                <div className="share-modal-actions">
                    <button
                        type="button"
                        className="btn btn-primary"
                        disabled={!pngBlob || copying}
                        onClick={handleCopy}
                    >
                        📋 {copying ? 'Copiando...' : 'Copiar'}
                    </button>
                    <button
                        type="button"
                        className="btn"
                        style={{ backgroundColor: '#25D366', color: 'white' }}
                        disabled={!pngBlob}
                        onClick={handleWhatsAppShare}
                    >
                        📱 WhatsApp
                    </button>
                    <button
                        type="button"
                        className="btn btn-secondary"
                        disabled={!previewUrl}
                        onClick={handleDownload}
                    >
                        ⬇️ Guardar
                    </button>
                </div>
            </div>

            <div
                ref={templateRef}
                aria-hidden="true"
                style={{
                    position: 'absolute',
                    left: '-9999px',
                    top: 0,
                    width: '1080px',
                    height: '1920px',
                    overflow: 'hidden',
                    background: 'linear-gradient(155deg, #0f172a 0%, #1e1b4b 50%, #1e293b 100%)',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: '32px',
                    padding: '56px',
                    boxSizing: 'border-box',
                    fontFamily: 'Inter, system-ui, sans-serif',
                    color: '#f8fafc'
                }}
            >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexShrink: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '20px', minWidth: 0 }}>
                        <img
                            src="/geeksy-logo.svg"
                            alt=""
                            style={{ width: '76px', height: '76px', borderRadius: '18px', flexShrink: 0 }}
                        />
                        <div style={{ minWidth: 0 }}>
                            <div style={{ fontSize: '42px', fontWeight: '800', letterSpacing: '-0.02em', color: '#ffffff', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                {businessName}
                            </div>
                            <div style={{ fontSize: '22px', color: '#94a3b8' }}>
                                Catálogo y Pedidos Online
                            </div>
                        </div>
                    </div>
                    {product.quantity > 0 && (
                        <div style={{
                            background: 'rgba(34, 197, 94, 0.2)',
                            border: '2px solid #22c55e',
                            color: '#4ade80',
                            padding: '14px 28px',
                            borderRadius: '999px',
                            fontSize: '26px',
                            fontWeight: '700',
                            flexShrink: 0
                        }}>
                            ✓ DISPONIBLE
                        </div>
                    )}
                </div>

                <div style={{
                    background: '#ffffff',
                    borderRadius: '44px',
                    padding: '44px',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '24px',
                    boxShadow: '0 28px 60px rgba(0,0,0,0.45)',
                    flex: 1,
                    minHeight: 0,
                    overflow: 'hidden',
                    justifyContent: 'center'
                }}>
                    {product.image && (
                        <div style={{
                            width: '100%',
                            height: '680px',
                            flexShrink: 0,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            background: '#f8fafc',
                            borderRadius: '28px',
                            overflow: 'hidden',
                            padding: '16px',
                            boxSizing: 'border-box'
                        }}>
                            <img
                                src={product.image}
                                alt={product.name}
                                crossOrigin="anonymous"
                                style={{
                                    maxWidth: '100%',
                                    maxHeight: '100%',
                                    objectFit: 'contain'
                                }}
                            />
                        </div>
                    )}

                    <h1 style={{
                        color: '#0f172a',
                        fontSize: '48px',
                        fontWeight: '800',
                        textAlign: 'center',
                        margin: 0,
                        lineHeight: 1.18,
                        maxHeight: '116px',
                        overflow: 'hidden'
                    }}>
                        {product.name.length > 54 ? `${product.name.substring(0, 54)}...` : product.name}
                    </h1>

                    {product.description && (
                        <p style={{
                            color: '#475569',
                            fontSize: '26px',
                            textAlign: 'center',
                            margin: 0,
                            lineHeight: 1.32,
                            maxWidth: '840px',
                            maxHeight: '72px',
                            overflow: 'hidden'
                        }}>
                            {product.description.length > 95 ? `${product.description.substring(0, 95)}...` : product.description}
                        </p>
                    )}

                    <div style={{
                        background: 'linear-gradient(135deg, #3b82f6, #8b5cf6)',
                        color: '#ffffff',
                        padding: '20px 60px',
                        borderRadius: '999px',
                        fontSize: '64px',
                        fontWeight: '800',
                        flexShrink: 0,
                        boxShadow: '0 14px 30px rgba(59, 130, 246, 0.35)'
                    }}>
                        {formatCurrency(product.price)}
                    </div>
                </div>

                <div style={{
                    background: 'rgba(15, 23, 42, 0.88)',
                    border: '2px solid rgba(255,255,255,0.16)',
                    borderRadius: '32px',
                    padding: '28px 36px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '28px',
                    flexShrink: 0
                }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: '29px', fontWeight: '700', color: '#38bdf8' }}>
                            Escaneá el QR para contactarnos
                        </div>
                        {whatsappDigits && (
                            <div style={{ fontSize: '25px', color: '#f8fafc', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                📱 WhatsApp: +{whatsappDigits}
                            </div>
                        )}
                        {businessSettings?.instagram && (
                            <div style={{ fontSize: '23px', color: '#cbd5e1', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                📸 {businessSettings.instagram}
                            </div>
                        )}
                        {businessSettings?.address && (
                            <div style={{ fontSize: '23px', color: '#cbd5e1', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                📍 {businessSettings.address}
                            </div>
                        )}
                        {businessSettings?.hours && (
                            <div style={{ fontSize: '21px', color: '#94a3b8', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                🕒 {businessSettings.hours}
                            </div>
                        )}
                    </div>

                    {qrDataUrl && (
                        <div style={{
                            background: '#ffffff',
                            padding: '14px',
                            borderRadius: '22px',
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            gap: '6px',
                            flexShrink: 0
                        }}>
                            <img
                                src={qrDataUrl}
                                alt="QR de contacto"
                                style={{ width: '184px', height: '184px', display: 'block' }}
                            />
                            <span style={{ color: '#0f172a', fontSize: '17px', fontWeight: '700' }}>
                                Contacto y Mapa
                            </span>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
