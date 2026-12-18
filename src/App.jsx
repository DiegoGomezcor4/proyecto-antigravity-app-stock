import { useState, useEffect } from 'react'
import './App.css'
import { supabase } from './lib/supabase'
import { Auth } from './components/Auth'
import { CatalogView } from './components/CatalogView'
import { ProductForm } from './components/ProductForm'
import { ProductList } from './components/ProductList'
import { CustomerManager } from './components/CustomerManager'
import { SalesRegister } from './components/SalesRegister'
import { SalesReport } from './components/SalesReport'
import { Dashboard } from './components/Dashboard'
import { BrandLogo } from './components/BrandLogo'
import { useStockUpdates } from './hooks/useStockUpdates'
import { useCustomers } from './hooks/useCustomers'
import { useSales } from './hooks/useSales'
import { Toaster, toast } from 'sonner'

function App() {
  const [session, setSession] = useState(null);
  const [loadingSession, setLoadingSession] = useState(true);
  const [showLogin, setShowLogin] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setLoadingSession(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      if (session) setShowLogin(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  const [currentView, setCurrentView] = useState('dashboard'); // dashboard, inventory, customers, sales, reports
  const [editingProduct, setEditingProduct] = useState(null);

  const { products, addProduct, updateProduct, deleteProduct } = useStockUpdates();
  const { customers, addCustomer, updateCustomer, deleteCustomer } = useCustomers();
  const { sales, addSale, deleteSale } = useSales();

  if (loadingSession) return <div className="app-container" style={{ textAlign: 'center', marginTop: '5rem' }}>Cargando...</div>;

  if (!session) {
    if (showLogin) {
      return (
        <div className="app-container">
          <button
            onClick={() => setShowLogin(false)}
            style={{ background: 'none', border: 'none', color: 'var(--color-text-secondary)', cursor: 'pointer', marginBottom: '1rem' }}
          >
            ← Volver al Catálogo
          </button>
          <Auth />
        </div>
      );
    }
    return (
      <div className="app-container">
        <CatalogView onRequestLogin={() => setShowLogin(true)} />
      </div>
    );
  }

  const handleSale = (saleData) => {
    // 1. Register Sale
    addSale(saleData);
    // 2. Update Stock
    saleData.items.forEach(item => {
      const currentProduct = products.find(p => p.id === item.product.id);
      if (currentProduct) {
        updateProduct(currentProduct.id, { quantity: currentProduct.quantity - item.quantity });
      }
    });
  };

  const handleVoidSale = (sale) => {
    if (!confirm('¿Estás seguro de anular esta venta? El stock será restaurado.')) return;

    // 1. Restore Stock
    if (sale.items && Array.isArray(sale.items)) {
      sale.items.forEach(item => {
        const currentProduct = products.find(p => p.id === item.product.id);
        // If product still exists, restore stock
        if (currentProduct) {
          updateProduct(currentProduct.id, { quantity: currentProduct.quantity + item.quantity });
        }
      });
    }

    // 2. Delete Sale
    deleteSale(sale.id);
    toast.success('Venta anulada y stock restaurado');
  };

  const handleUpdateProduct = (id, data) => {
    updateProduct(id, data);
    setEditingProduct(null);
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
  };

  const renderContent = () => {
    switch (currentView) {
      case 'dashboard':
        return (
          <div style={{ maxWidth: '1000px', margin: '0 auto' }}>
            <Dashboard products={products} sales={sales} />
          </div>
        );
      case 'inventory':
        return (
          <div className="main-layout">
            <aside>
              <ProductForm
                onAdd={addProduct}
                onUpdate={handleUpdateProduct}
                editingProduct={editingProduct}
                onCancelEdit={() => setEditingProduct(null)}
              />
            </aside>
            <section>
              <div className="card section-header-card">
                <h2>Inventario Actual</h2>
                <span style={{ color: 'var(--color-text-secondary)' }}>
                  {products.length} {products.length === 1 ? 'producto' : 'productos'}
                </span>
              </div>
              <ProductList
                products={editingProduct ? products.filter(p => p.id === editingProduct.id) : products}
                onDelete={deleteProduct}
                onUpdateStock={updateProduct}
                onEdit={setEditingProduct}
              />
            </section>
          </div>
        );
      case 'sales':
        return (
          <div style={{ maxWidth: '800px', margin: '0 auto' }}>
            <SalesRegister products={products} customers={customers} onSell={handleSale} />
          </div>
        );
      case 'customers':
        return (
          <div style={{ maxWidth: '800px', margin: '0 auto' }}>
            <CustomerManager
              customers={customers}
              onAdd={addCustomer}
              onUpdate={updateCustomer}
              onDelete={deleteCustomer}
            />
          </div>
        );
      case 'reports':
        return (
          <div style={{ maxWidth: '1000px', margin: '0 auto' }}>
            <h2 className="dashboard-title">Reporte de Ventas y Ganancias</h2>
            <SalesReport sales={sales} onVoid={handleVoidSale} />
          </div>
        );
      default:
        return <div>Vista no encontrada</div>;
    }
  };

  return (
    <div className="app-container app-container--admin">
      <Toaster position="top-center" richColors />
      <header className="app-header">
        <div className="admin-header-bar">
          <div className="admin-header-spacer"></div>
          <div className="admin-header-brand">
            <BrandLogo size="md" subtitle="Gestión de Stock" />
          </div>
          <div className="admin-header-actions">
            <button onClick={handleLogout} className="btn-danger-outline">
              Salir
            </button>
          </div>
        </div>

        <nav className="main-nav" aria-label="Navegación principal">
          <button className={`nav-btn ${currentView === 'dashboard' ? 'active' : ''}`} onClick={() => setCurrentView('dashboard')}>
            <span className="nav-btn__icon">🏠</span>
            <span className="nav-btn__label">Inicio</span>
          </button>
          <button className={`nav-btn ${currentView === 'inventory' ? 'active' : ''}`} onClick={() => setCurrentView('inventory')}>
            <span className="nav-btn__icon">📦</span>
            <span className="nav-btn__label">Stock</span>
          </button>
          <button className={`nav-btn ${currentView === 'sales' ? 'active' : ''}`} onClick={() => setCurrentView('sales')}>
            <span className="nav-btn__icon">💰</span>
            <span className="nav-btn__label">Ventas</span>
          </button>
          <button className={`nav-btn ${currentView === 'customers' ? 'active' : ''}`} onClick={() => setCurrentView('customers')}>
            <span className="nav-btn__icon">👥</span>
            <span className="nav-btn__label">Clientes</span>
          </button>
          <button className={`nav-btn ${currentView === 'reports' ? 'active' : ''}`} onClick={() => setCurrentView('reports')}>
            <span className="nav-btn__icon">📊</span>
            <span className="nav-btn__label">Reportes</span>
          </button>
        </nav>
      </header>

      <main>
        {renderContent()}
      </main>
    </div>
  )
}

export default App
