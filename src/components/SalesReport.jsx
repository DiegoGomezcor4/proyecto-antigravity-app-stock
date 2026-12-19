export function SalesReport({ sales, customers = [], onVoid }) {
    const totalSales = sales.reduce((acc, sale) => acc + sale.total, 0);
    const totalCost = sales.reduce((acc, sale) => acc + (sale.total_cost || sale.totalCost || 0), 0);
    const totalProfit = totalSales - totalCost;
    const marginPercent = totalSales ? ((totalProfit / totalSales) * 100).toFixed(1) : 0;

    const getCustomerName = (customerId) => {
        if (!customerId) return 'Consumidor Final';
        const match = customers.find((c) => c.id === customerId);
        return match ? match.name : 'Cliente';
    };

    return (
        <div className="sales-report">
            <div className="report-stats-grid">
                <div className="card kpi-card" style={{ textAlign: 'center' }}>
                    <h3 className="kpi-card__label">Ventas Totales</h3>
                    <p className="kpi-card__value" style={{ color: 'var(--color-primary)' }}>${totalSales.toFixed(2)}</p>
                </div>
                <div className="card kpi-card" style={{ textAlign: 'center' }}>
                    <h3 className="kpi-card__label">Ganancia Estimada</h3>
                    <p className="kpi-card__value" style={{ color: 'var(--color-success)' }}>${totalProfit.toFixed(2)}</p>
                </div>
                <div className="card kpi-card" style={{ textAlign: 'center' }}>
                    <h3 className="kpi-card__label">Margen Promedio</h3>
                    <p className="kpi-card__value">{marginPercent}%</p>
                </div>
            </div>

            <div className="card">
                <h3>Historial de Ventas</h3>
                {sales.length === 0 ? (
                    <p style={{ color: 'var(--color-text-secondary)', marginTop: '0.75rem' }}>No hay ventas registradas aún.</p>
                ) : (
                    <>
                        {/* Desktop Table */}
                        <div className="sales-table-wrapper">
                            <table className="sales-table">
                                <thead>
                                    <tr>
                                        <th>Fecha</th>
                                        <th>Cliente</th>
                                        <th>Items</th>
                                        <th>Total</th>
                                        <th>Ganancia</th>
                                        <th>Acciones</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {sales.map(sale => {
                                        const saleCost = sale.total_cost || sale.totalCost || 0;
                                        const saleProfit = sale.total - saleCost;
                                        const customerName = getCustomerName(sale.customer_id);

                                        return (
                                            <tr key={sale.id}>
                                                <td>{new Date(sale.date).toLocaleDateString()} {new Date(sale.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</td>
                                                <td>
                                                    <div>{customerName}</div>
                                                    {sale.notes && (
                                                        <small style={{ color: 'var(--color-text-secondary)', display: 'block' }}>
                                                            📝 {sale.notes}
                                                        </small>
                                                    )}
                                                </td>
                                                <td>{sale.items ? sale.items.length : 0} items</td>
                                                <td>${sale.total.toFixed(2)}</td>
                                                <td style={{ color: 'var(--color-success)' }}>
                                                    {saleCost > 0 ? `$${saleProfit.toFixed(2)}` : '-'}
                                                </td>
                                                <td>
                                                    <button className="btn-danger-outline" onClick={() => onVoid(sale)} style={{ fontSize: '0.8rem', padding: '0.25rem 0.6rem', minHeight: '32px' }}>
                                                        Anular
                                                    </button>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>

                        {/* Mobile Sale Cards */}
                        <div className="sales-mobile-list">
                            {sales.map(sale => {
                                const saleCost = sale.total_cost || sale.totalCost || 0;
                                const saleProfit = sale.total - saleCost;
                                const customerName = getCustomerName(sale.customer_id);

                                return (
                                    <div key={sale.id} className="sale-mobile-card">
                                        <div className="sale-mobile-card__top">
                                            <span>{new Date(sale.date).toLocaleDateString()} · {new Date(sale.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                                            <span>{sale.items ? sale.items.length : 0} items</span>
                                        </div>
                                        <div style={{ fontSize: '0.86rem', color: 'var(--color-text-primary)', fontWeight: '500' }}>
                                            👤 {customerName}
                                        </div>
                                        {sale.notes && (
                                            <div style={{ fontSize: '0.82rem', color: 'var(--color-text-secondary)' }}>
                                                📝 {sale.notes}
                                            </div>
                                        )}
                                        <div className="sale-mobile-card__bottom">
                                            <div>
                                                <div style={{ fontSize: '1.15rem', fontWeight: '700' }}>${sale.total.toFixed(2)}</div>
                                                {saleCost > 0 && (
                                                    <div style={{ fontSize: '0.82rem', color: 'var(--color-success)' }}>
                                                        Ganancia: ${saleProfit.toFixed(2)}
                                                    </div>
                                                )}
                                            </div>
                                            <button className="btn-danger-outline" onClick={() => onVoid(sale)}>
                                                Anular
                                            </button>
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
