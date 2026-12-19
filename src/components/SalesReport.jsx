import { useState, useMemo, Fragment } from 'react';
import { toast } from 'sonner';
import { formatCurrency, buildSaleReceiptText } from '../lib/formatters';
import { cleanWhatsAppDigits } from '../hooks/useBusinessSettings';

function csvEscape(val) {
    const str = String(val ?? '');
    if (/[",\n;]/.test(str)) {
        return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
}

export function SalesReport({ sales, customers = [], businessSettings, onVoid }) {
    const [period, setPeriod] = useState('all'); // all | today | 7d | month | custom
    const [dateFrom, setDateFrom] = useState('');
    const [dateTo, setDateTo] = useState('');
    const [paymentFilter, setPaymentFilter] = useState('all');
    const [expandedSaleId, setExpandedSaleId] = useState(null);

    const getCustomer = (customerId) => {
        if (!customerId) return null;
        return customers.find((c) => c.id === customerId) || null;
    };

    const getCustomerName = (customerId) => {
        if (!customerId) return 'Consumidor Final';
        const match = getCustomer(customerId);
        return match ? match.name : 'Cliente';
    };

    const filteredSales = useMemo(() => {
        const now = new Date();
        const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const startOf7d = new Date(startOfToday);
        startOf7d.setDate(startOf7d.getDate() - 6);
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

        return sales.filter((sale) => {
            const sDate = new Date(sale.date);
            if (period === 'today' && sDate < startOfToday) return false;
            if (period === '7d' && sDate < startOf7d) return false;
            if (period === 'month' && sDate < startOfMonth) return false;
            if (period === 'custom') {
                if (dateFrom) {
                    const from = new Date(`${dateFrom}T00:00:00`);
                    if (sDate < from) return false;
                }
                if (dateTo) {
                    const to = new Date(`${dateTo}T23:59:59`);
                    if (sDate > to) return false;
                }
            }

            if (paymentFilter !== 'all') {
                const method = sale.payment_method || sale.paymentMethod || 'Efectivo';
                if (method !== paymentFilter) return false;
            }
            return true;
        });
    }, [sales, period, dateFrom, dateTo, paymentFilter]);

    const totalSales = filteredSales.reduce((acc, sale) => acc + (Number(sale.total) || 0), 0);
    const totalCost = filteredSales.reduce((acc, sale) => acc + (Number(sale.total_cost || sale.totalCost) || 0), 0);
    const totalProfit = totalSales - totalCost;
    const marginPercent = totalSales ? ((totalProfit / totalSales) * 100).toFixed(1) : 0;

    const paymentBreakdown = useMemo(() => {
        const map = {};
        filteredSales.forEach((sale) => {
            const method = sale.payment_method || sale.paymentMethod || 'Efectivo';
            map[method] = (map[method] || 0) + (Number(sale.total) || 0);
        });
        return Object.entries(map).sort((a, b) => b[1] - a[1]);
    }, [filteredSales]);

    const topProducts = useMemo(() => {
        const map = {};
        filteredSales.forEach((sale) => {
            const items = Array.isArray(sale.items) ? sale.items : [];
            items.forEach((item) => {
                const name = item.product?.name || item.name || 'Producto';
                const qty = Number(item.quantity) || 1;
                const revenue = Number(item.subtotal ?? ((item.product?.price || 0) * qty));
                if (!map[name]) {
                    map[name] = { name, quantity: 0, revenue: 0 };
                }
                map[name].quantity += qty;
                map[name].revenue += revenue;
            });
        });
        return Object.values(map)
            .sort((a, b) => b.quantity - a.quantity || b.revenue - a.revenue)
            .slice(0, 5);
    }, [filteredSales]);

    const handleSendReceipt = (sale) => {
        const customer = getCustomer(sale.customer_id);
        const customerName = customer ? customer.name : 'Consumidor Final';
        const text = buildSaleReceiptText(sale, {
            businessName: businessSettings?.business_name || 'GeeksyStockWeb',
            customerName
        });

        const customerPhone = cleanWhatsAppDigits(customer?.contact);
        const url = customerPhone
            ? `https://wa.me/${customerPhone}?text=${encodeURIComponent(text)}`
            : `https://wa.me/?text=${encodeURIComponent(text)}`;

        window.open(url, '_blank');
    };

    const handleExportCSV = () => {
        if (filteredSales.length === 0) {
            toast.info('No hay ventas para exportar en este período');
            return;
        }

        const headers = ['Fecha', 'Hora', 'Cliente', 'Medio de Pago', 'Ajuste %', 'Detalle Items', 'Total', 'Ganancia', 'Notas'];
        const rows = filteredSales.map((sale) => {
            const d = new Date(sale.date);
            const saleCost = Number(sale.total_cost || sale.totalCost) || 0;
            const saleProfit = saleCost > 0 ? (Number(sale.total) || 0) - saleCost : 0;
            const itemsSummary = (Array.isArray(sale.items) ? sale.items : [])
                .map((it) => `${it.quantity || 1}x ${it.product?.name || it.name || 'Producto'}`)
                .join(' | ');

            return [
                d.toLocaleDateString('es-AR'),
                d.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' }),
                getCustomerName(sale.customer_id),
                sale.payment_method || sale.paymentMethod || 'Efectivo',
                sale.discount_percent ?? sale.discountPercent ?? 0,
                itemsSummary,
                (Number(sale.total) || 0).toFixed(2),
                saleProfit.toFixed(2),
                sale.notes || ''
            ].map(csvEscape).join(';');
        });

        const csvContent = `\uFEFF${headers.join(';')}\n${rows.join('\n')}`;
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `ventas_geeksy_${new Date().toISOString().slice(0, 10)}.csv`;
        a.click();
        URL.revokeObjectURL(url);
        toast.success('Reporte CSV descargado');
    };

    const toggleExpand = (id) => {
        setExpandedSaleId((prev) => (prev === id ? null : id));
    };

    const renderSaleItemsList = (sale) => {
        const items = Array.isArray(sale.items) ? sale.items : [];
        if (items.length === 0) {
            return <small style={{ color: 'var(--color-text-secondary)' }}>Sin detalle de productos.</small>;
        }
        return (
            <ul className="sale-detail-items">
                {items.map((item, idx) => {
                    const name = item.product?.name || item.name || 'Producto';
                    const qty = Number(item.quantity) || 1;
                    const subtotal = Number(item.subtotal ?? ((item.product?.price || 0) * qty));
                    return (
                        <li key={idx} className="sale-detail-items__row">
                            <span>{qty}x {name}</span>
                            <strong>{formatCurrency(subtotal)}</strong>
                        </li>
                    );
                })}
            </ul>
        );
    };

    return (
        <div className="sales-report">
            {/* Period Filter & Export Toolbar */}
            <div className="card report-toolbar">
                <div className="report-period-chips">
                    {[
                        { id: 'all', label: 'Todo' },
                        { id: 'today', label: 'Hoy' },
                        { id: '7d', label: '7 días' },
                        { id: 'month', label: 'Este mes' },
                        { id: 'custom', label: 'Rango' }
                    ].map((opt) => (
                        <button
                            key={opt.id}
                            type="button"
                            className={`category-chip ${period === opt.id ? 'active' : ''}`}
                            onClick={() => setPeriod(opt.id)}
                        >
                            {opt.label}
                        </button>
                    ))}
                </div>

                <div className="report-toolbar__right">
                    <select
                        value={paymentFilter}
                        onChange={(e) => setPaymentFilter(e.target.value)}
                        className="sort-select"
                        aria-label="Filtrar por medio de pago"
                    >
                        <option value="all">Todos los pagos</option>
                        <option value="Efectivo">Efectivo</option>
                        <option value="Transferencia">Transferencia</option>
                        <option value="Mercado Pago">Mercado Pago</option>
                        <option value="Tarjeta">Tarjeta</option>
                        <option value="Otro">Otro</option>
                    </select>
                    <button
                        type="button"
                        className="admin-login-btn"
                        onClick={handleExportCSV}
                        title="Descargar en Excel / CSV"
                    >
                        📥 CSV
                    </button>
                </div>

                {period === 'custom' && (
                    <div className="form-row" style={{ width: '100%', marginTop: '0.65rem' }}>
                        <div className="form-group" style={{ marginBottom: 0 }}>
                            <label>Desde</label>
                            <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} />
                        </div>
                        <div className="form-group" style={{ marginBottom: 0 }}>
                            <label>Hasta</label>
                            <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} />
                        </div>
                    </div>
                )}
            </div>

            {/* KPI Cards */}
            <div className="report-stats-grid">
                <div className="card kpi-card" style={{ textAlign: 'center' }}>
                    <h3 className="kpi-card__label">Ventas ({filteredSales.length})</h3>
                    <p className="kpi-card__value" style={{ color: 'var(--color-primary)' }}>{formatCurrency(totalSales)}</p>
                </div>
                <div className="card kpi-card" style={{ textAlign: 'center' }}>
                    <h3 className="kpi-card__label">Ganancia Estimada</h3>
                    <p className="kpi-card__value" style={{ color: 'var(--color-success)' }}>{formatCurrency(totalProfit)}</p>
                </div>
                <div className="card kpi-card" style={{ textAlign: 'center' }}>
                    <h3 className="kpi-card__label">Margen Promedio</h3>
                    <p className="kpi-card__value">{marginPercent}%</p>
                </div>
            </div>

            {/* Payment Breakdown & Top Products */}
            {(paymentBreakdown.length > 0 || topProducts.length > 0) && (
                <div className="report-insights-grid">
                    {paymentBreakdown.length > 0 && (
                        <div className="card">
                            <h3 style={{ fontSize: '1rem', marginBottom: '0.75rem' }}>💳 Por Medio de Pago</h3>
                            <div className="payment-breakdown-list">
                                {paymentBreakdown.map(([method, amount]) => (
                                    <div key={method} className="payment-breakdown-row">
                                        <span>{method}</span>
                                        <strong>{formatCurrency(amount)}</strong>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {topProducts.length > 0 && (
                        <div className="card">
                            <h3 style={{ fontSize: '1rem', marginBottom: '0.75rem' }}>🏆 Más Vendidos</h3>
                            <div className="payment-breakdown-list">
                                {topProducts.map((prod, index) => (
                                    <div key={prod.name} className="payment-breakdown-row">
                                        <span className="top-product-name">
                                            <span className="top-product-rank">#{index + 1}</span>
                                            {prod.name}
                                        </span>
                                        <span style={{ whiteSpace: 'nowrap', fontSize: '0.88rem' }}>
                                            <strong>{prod.quantity} u.</strong> · {formatCurrency(prod.revenue)}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* Sales History */}
            <div className="card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                    <h3>Historial de Ventas</h3>
                    <small style={{ color: 'var(--color-text-secondary)' }}>Tocá una venta para ver el detalle</small>
                </div>

                {filteredSales.length === 0 ? (
                    <p style={{ color: 'var(--color-text-secondary)', marginTop: '0.75rem' }}>
                        No hay ventas registradas para este filtro.
                    </p>
                ) : (
                    <>
                        {/* Desktop Table */}
                        <div className="sales-table-wrapper">
                            <table className="sales-table">
                                <thead>
                                    <tr>
                                        <th>Fecha</th>
                                        <th>Cliente / Pago</th>
                                        <th>Items</th>
                                        <th>Total</th>
                                        <th>Ganancia</th>
                                        <th>Acciones</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredSales.map((sale) => {
                                        const saleCost = Number(sale.total_cost || sale.totalCost) || 0;
                                        const saleProfit = (Number(sale.total) || 0) - saleCost;
                                        const customerName = getCustomerName(sale.customer_id);
                                        const method = sale.payment_method || sale.paymentMethod || 'Efectivo';
                                        const discount = Number(sale.discount_percent ?? sale.discountPercent ?? 0);
                                        const isExpanded = expandedSaleId === sale.id;

                                        return (
                                            <Fragment key={sale.id}>
                                                <tr
                                                    className={`sales-table__row ${isExpanded ? 'is-expanded' : ''}`}
                                                    onClick={() => toggleExpand(sale.id)}
                                                >
                                                    <td>
                                                        {new Date(sale.date).toLocaleDateString('es-AR')}{' '}
                                                        {new Date(sale.date).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })}
                                                    </td>
                                                    <td>
                                                        <div>{customerName}</div>
                                                        <small style={{ color: 'var(--color-text-secondary)' }}>
                                                            💳 {method}
                                                            {discount !== 0 ? ` · ${discount > 0 ? `+${discount}%` : `${discount}%`}` : ''}
                                                        </small>
                                                        {sale.notes && (
                                                            <small style={{ color: 'var(--color-text-secondary)', display: 'block' }}>
                                                                📝 {sale.notes}
                                                            </small>
                                                        )}
                                                    </td>
                                                    <td>
                                                        <span className="sale-expand-pill">
                                                            {isExpanded ? '▾' : '▸'} {sale.items ? sale.items.length : 0} items
                                                        </span>
                                                    </td>
                                                    <td><strong>{formatCurrency(sale.total)}</strong></td>
                                                    <td style={{ color: 'var(--color-success)' }}>
                                                        {saleCost > 0 ? formatCurrency(saleProfit) : '-'}
                                                    </td>
                                                    <td onClick={(e) => e.stopPropagation()}>
                                                        <div style={{ display: 'flex', gap: '0.4rem' }}>
                                                            <button
                                                                type="button"
                                                                className="btn-icon btn-icon--sm"
                                                                onClick={() => handleSendReceipt(sale)}
                                                                title="Enviar comprobante por WhatsApp"
                                                                aria-label="Enviar comprobante por WhatsApp"
                                                                style={{ color: '#4ade80', borderColor: 'rgba(34, 197, 94, 0.35)' }}
                                                            >
                                                                🧾
                                                            </button>
                                                            <button
                                                                type="button"
                                                                className="btn-danger-outline"
                                                                onClick={() => onVoid(sale)}
                                                                style={{ fontSize: '0.8rem', padding: '0.25rem 0.6rem', minHeight: '32px' }}
                                                            >
                                                                Anular
                                                            </button>
                                                        </div>
                                                    </td>
                                                </tr>
                                                {isExpanded && (
                                                    <tr className="sales-table__detail-row">
                                                        <td colSpan={6}>
                                                            {renderSaleItemsList(sale)}
                                                        </td>
                                                    </tr>
                                                )}
                                            </Fragment>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>

                        {/* Mobile Sale Cards */}
                        <div className="sales-mobile-list">
                            {filteredSales.map((sale) => {
                                const saleCost = Number(sale.total_cost || sale.totalCost) || 0;
                                const saleProfit = (Number(sale.total) || 0) - saleCost;
                                const customerName = getCustomerName(sale.customer_id);
                                const method = sale.payment_method || sale.paymentMethod || 'Efectivo';
                                const discount = Number(sale.discount_percent ?? sale.discountPercent ?? 0);
                                const isExpanded = expandedSaleId === sale.id;

                                return (
                                    <div key={sale.id} className="sale-mobile-card">
                                        <div
                                            className="sale-mobile-card__clickable"
                                            onClick={() => toggleExpand(sale.id)}
                                        >
                                            <div className="sale-mobile-card__top">
                                                <span>
                                                    {new Date(sale.date).toLocaleDateString('es-AR')} ·{' '}
                                                    {new Date(sale.date).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })}
                                                </span>
                                                <span className="sale-expand-pill">
                                                    {isExpanded ? '▾' : '▸'} {sale.items ? sale.items.length : 0} items
                                                </span>
                                            </div>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginTop: '0.35rem' }}>
                                                <span style={{ fontSize: '0.88rem', fontWeight: '500' }}>👤 {customerName}</span>
                                                <span className="product-category-tag">
                                                    💳 {method}{discount !== 0 ? ` (${discount > 0 ? `+${discount}%` : `${discount}%`})` : ''}
                                                </span>
                                            </div>
                                            {sale.notes && (
                                                <div style={{ fontSize: '0.82rem', color: 'var(--color-text-secondary)', marginTop: '0.3rem' }}>
                                                    📝 {sale.notes}
                                                </div>
                                            )}
                                        </div>

                                        {isExpanded && (
                                            <div className="sale-mobile-card__details">
                                                {renderSaleItemsList(sale)}
                                            </div>
                                        )}

                                        <div className="sale-mobile-card__bottom">
                                            <div>
                                                <div style={{ fontSize: '1.15rem', fontWeight: '700' }}>{formatCurrency(sale.total)}</div>
                                                {saleCost > 0 && (
                                                    <div style={{ fontSize: '0.82rem', color: 'var(--color-success)' }}>
                                                        Ganancia: {formatCurrency(saleProfit)}
                                                    </div>
                                                )}
                                            </div>
                                            <div style={{ display: 'flex', gap: '0.45rem' }}>
                                                <button
                                                    type="button"
                                                    className="btn-icon"
                                                    onClick={() => handleSendReceipt(sale)}
                                                    title="Enviar comprobante por WhatsApp"
                                                    aria-label="Enviar comprobante por WhatsApp"
                                                    style={{ color: '#4ade80', borderColor: 'rgba(34, 197, 94, 0.35)' }}
                                                >
                                                    🧾
                                                </button>
                                                <button className="btn-danger-outline" onClick={() => onVoid(sale)}>
                                                    Anular
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}
