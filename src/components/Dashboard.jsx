import { useMemo, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { formatCurrency } from '../lib/formatters';

export function Dashboard({ products, sales }) {
    const [showLowStockModal, setShowLowStockModal] = useState(false);
    const stats = useMemo(() => {
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const salesToday = sales.filter(s => {
            const saleDate = new Date(s.date);
            return saleDate >= today;
        });

        const revenueToday = salesToday.reduce((acc, s) => acc + s.total, 0);
        const costToday = salesToday.reduce((acc, s) => acc + (s.total_cost || s.totalCost || 0), 0);
        const profitToday = revenueToday - costToday;

        const lowStockProducts = products.filter(p => {
            const min = p.min_stock || p.minStock || 5;
            return p.quantity < min;
        });
        const lowStockCount = lowStockProducts.length;

        // Chart Data (Last 7 days)
        const last7Days = [...Array(7)].map((_, i) => {
            const d = new Date();
            d.setHours(0, 0, 0, 0);
            d.setDate(d.getDate() - (6 - i));
            return d;
        });

        const chartData = last7Days.map(date => {
            const daySales = sales.filter(s => {
                const sDate = new Date(s.date);
                sDate.setHours(0, 0, 0, 0);
                return sDate.getTime() === date.getTime();
            });

            const total = daySales.reduce((acc, s) => acc + s.total, 0);
            return {
                name: date.toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric' }),
                ventas: total
            };
        });

        return {
            revenueToday,
            profitToday,
            lowStockCount,
            lowStockProducts,
            totalProducts: products.length,
            chartData
        };
    }, [products, sales]);

    return (
        <div className="dashboard-container">
            <h2 className="dashboard-title">Panel de Control</h2>

            <div className="stats-grid">
                <div className="card kpi-card" style={{ borderLeft: '4px solid var(--color-primary)' }}>
                    <h3 className="kpi-card__label">Ventas Hoy</h3>
                    <p className="kpi-card__value">{formatCurrency(stats.revenueToday)}</p>
                </div>
                <div className="card kpi-card" style={{ borderLeft: '4px solid var(--color-success)' }}>
                    <h3 className="kpi-card__label">Ganancia Hoy</h3>
                    <p className="kpi-card__value">{formatCurrency(stats.profitToday)}</p>
                </div>
                <div
                    className={`card kpi-card ${stats.lowStockCount > 0 ? 'kpi-card--clickable' : ''}`}
                    style={{ borderLeft: '4px solid var(--color-danger)' }}
                    onClick={() => stats.lowStockCount > 0 && setShowLowStockModal(true)}
                    title={stats.lowStockCount > 0 ? 'Haz clic para ver los productos' : ''}
                >
                    <h3 className="kpi-card__label">Stock Bajo</h3>
                    <p className="kpi-card__value" style={{ color: stats.lowStockCount > 0 ? 'var(--color-danger)' : 'inherit' }}>
                        {stats.lowStockCount}
                    </p>
                </div>
                <div className="card kpi-card" style={{ borderLeft: '4px solid var(--color-text-secondary)' }}>
                    <h3 className="kpi-card__label">Total Productos</h3>
                    <p className="kpi-card__value">{stats.totalProducts}</p>
                </div>
            </div>

            <div className="card chart-card">
                <h3 className="chart-card__title">Ventas últimos 7 días</h3>
                <div className="chart-container">
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={stats.chartData} margin={{ top: 5, right: 10, left: -12, bottom: 5 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                            <XAxis dataKey="name" stroke="var(--color-text-secondary)" tick={{ fontSize: 12 }} />
                            <YAxis stroke="var(--color-text-secondary)" tick={{ fontSize: 12 }} />
                            <Tooltip
                                contentStyle={{ backgroundColor: 'var(--color-bg-secondary)', borderColor: '#334155', borderRadius: '8px' }}
                                itemStyle={{ color: 'var(--color-text-primary)' }}
                            />
                            <Legend />
                            <Bar dataKey="ventas" name="Ventas ($)" fill="var(--color-primary)" radius={[4, 4, 0, 0]} />
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            </div>

            {showLowStockModal && (
                <div className="modal-overlay" onClick={() => setShowLowStockModal(false)}>
                    <div
                        className="card"
                        style={{ width: '100%', maxWidth: '500px', maxHeight: '80dvh', display: 'flex', flexDirection: 'column' }}
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                            <h3 style={{ color: 'var(--color-danger)', margin: 0 }}>Productos con Stock Bajo</h3>
                            <button className="btn-icon btn-icon--sm" onClick={() => setShowLowStockModal(false)} aria-label="Cerrar">✕</button>
                        </div>
                        <div style={{ overflowY: 'auto' }}>
                            <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                                {stats.lowStockProducts.map(p => (
                                    <li key={p.id} style={{ display: 'flex', justifyContent: 'space-between', gap: '0.75rem', padding: '0.8rem 0', borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
                                        <span>{p.name}</span>
                                        <span style={{ color: 'var(--color-danger)', fontWeight: 'bold', whiteSpace: 'nowrap' }}>
                                            {p.quantity} unid. (Mín: {p.min_stock || p.minStock || 5})
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
