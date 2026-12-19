import { useState, useEffect, useMemo } from 'react'
import './App.css'
import { supabase } from './lib/supabase'
import { Auth } from './components/Auth'
import { CatalogView } from './components/CatalogView'
import { ContactPage } from './components/ContactPage'
import { ProductForm } from './components/ProductForm'
import { ProductList } from './components/ProductList'
import { CustomerManager } from './components/CustomerManager'
import { SalesRegister } from './components/SalesRegister'
import { SalesReport } from './components/SalesReport'
import { Dashboard } from './components/Dashboard'
import { BrandLogo } from './components/BrandLogo'
import { AdminCartDrawer } from './components/AdminCartDrawer'
import { BusinessSettingsModal } from './components/BusinessSettingsModal'
import { useStockUpdates } from './hooks/useStockUpdates'
import { useCustomers } from './hooks/useCustomers'
import { useSales } from './hooks/useSales'
import { useBusinessSettings, cleanWhatsAppDigits } from './hooks/useBusinessSettings'
import { buildSaleReceiptText } from './lib/formatters'
import { Toaster, toast } from 'sonner'

function isContactUrl() {
  if (typeof window === 'undefined') return false;
  const params = new URLSearchParams(window.location.search);
  return params.get('view') === 'contacto' || window.location.hash === '#contacto';
}

function App() {
  const [session, setSession] = useState(null);
  const [loadingSession, setLoadingSession] = useState(true);
  const [showLogin, setShowLogin] = useState(false);
  const [isPasswordRecovery, setIsPasswordRecovery] = useState(false);
  const [showContactPage, setShowContactPage] = useState(isContactUrl);

  const [currentView, setCurrentView] = useState('dashboard'); // dashboard, inventory, sales, customers, reports
  const [showAddProductForm, setShowAddProductForm] = useState(false);

  // Admin quick-sale cart state
  const [adminCart, setAdminCart] = useState([]);
  const [isAdminCartOpen, setIsAdminCartOpen] = useState(false);

  // Business contact settings modal
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  const { products, addProduct, updateProduct, deleteProduct } = useStockUpdates();
  const { customers, addCustomer, updateCustomer, deleteCustomer } = useCustomers();
  const { sales, addSale, deleteSale } = useSales();
  const { settings: businessSettings, saveSettings } = useBusinessSettings();

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setLoadingSession(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      setSession(session);
      if (event === 'PASSWORD_RECOVERY') {
        setIsPasswordRecovery(true);
      } else if (session) {
        setShowLogin(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    const onPopState = () => setShowContactPage(isContactUrl());
    window.addEventListener('popstate', onPopState);
    window.addEventListener('hashchange', onPopState);
    return () => {
      window.removeEventListener('popstate', onPopState);
      window.removeEventListener('hashchange', onPopState);
    };
  }, []);

  const openContactPage = () => {
    setShowContactPage(true);
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('view', 'contacto');
      window.history.pushState({}, '', url);
    } catch {
      // ignore history errors
    }
  };

  const closeContactPage = () => {
    setShowContactPage(false);
    try {
      const url = new URL(window.location.href);
      url.searchParams.delete('view');
      url.hash = '';
      window.history.pushState({}, '', url);
    } catch {
      // ignore history errors
    }
  };

  const existingCategories = useMemo(() => {
    const set = new Set();
    products.forEach((p) => {
      const cat = (p.category || '').trim();
      if (cat) set.add(cat);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'es', { sensitivity: 'base' }));
  }, [products]);

  // Public QR Contact Page (works for both visitors and admin preview)
  if (showContactPage) {
    return (
      <div className="app-container">
        <Toaster position="top-center" richColors />
        <ContactPage
          settings={businessSettings}
          onGoToCatalog={closeContactPage}
        />
      </div>
    );
  }

  if (loadingSession) return <div className="app-container" style={{ textAlign: 'center', marginTop: '5rem' }}>Cargando...</div>;

  if (isPasswordRecovery) {
    return (
      <div className="app-container">
        <Toaster position="top-center" richColors />
        <Auth
          isRecovery
          onRecoveryComplete={() => setIsPasswordRecovery(false)}
        />
      </div>
    );
  }

  if (!session) {
    if (showLogin) {
      return (
        <div className="app-container">
          <Toaster position="top-center" richColors />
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
        <Toaster position="top-center" richColors />
        <CatalogView
          onRequestLogin={() => setShowLogin(true)}
          onOpenContact={openContactPage}
          businessSettings={businessSettings}
        />
      </div>
    );
  }

  const handleAddToAdminCart = (product, qtyToAdd = 1) => {
    const liveProduct = products.find((p) => p.id === product.id) || product;
    const existing = adminCart.find((item) => item.product.id === liveProduct.id);
    const nextQty = (existing ? existing.quantity : 0) + qtyToAdd;

    if (nextQty > liveProduct.quantity) {
      toast.error(`No hay suficiente stock de ${liveProduct.name} (disponible: ${liveProduct.quantity})`);
      return;
    }

    setAdminCart((prev) => {
      const found = prev.find((item) => item.product.id === liveProduct.id);
      if (found) {
        return prev.map((item) =>
          item.product.id === liveProduct.id
            ? {
                ...item,
                product: liveProduct,
                quantity: item.quantity + qtyToAdd,
                subtotal: liveProduct.price * (item.quantity + qtyToAdd),
                cost: (liveProduct.cost || 0) * (item.quantity + qtyToAdd)
              }
            : item
        );
      }
      return [
        ...prev,
        {
          product: liveProduct,
          quantity: qtyToAdd,
          subtotal: liveProduct.price * qtyToAdd,
          cost: (liveProduct.cost || 0) * qtyToAdd
        }
      ];
    });

    toast.success(`${liveProduct.name} agregado al carrito (${nextQty})`);
  };

  const handleUpdateAdminCartQty = (productId, delta) => {
    const liveProduct = products.find((p) => p.id === productId);
    setAdminCart((prev) =>
      prev
        .map((item) => {
          if (item.product.id !== productId) return item;
          const prod = liveProduct || item.product;
          const nextQty = item.quantity + delta;
          if (nextQty <= 0) return null;
          if (nextQty > prod.quantity) {
            toast.error(`Stock máximo disponible: ${prod.quantity}`);
            return item;
          }
          return {
            ...item,
            product: prod,
            quantity: nextQty,
            subtotal: prod.price * nextQty,
            cost: (prod.cost || 0) * nextQty
          };
        })
        .filter(Boolean)
    );
  };

  const handleRemoveFromAdminCart = (productId) => {
    setAdminCart((prev) => prev.filter((item) => item.product.id !== productId));
  };

  const handleClearAdminCart = () => {
    setAdminCart([]);
  };

  const handleSale = (saleData) => {
    // 1. Register Sale
    addSale(saleData);
    // 2. Deduct Stock ONLY upon sale confirmation
    saleData.items.forEach(item => {
      const currentProduct = products.find(p => p.id === item.product.id);
      if (currentProduct) {
        updateProduct(currentProduct.id, { quantity: Math.max(0, currentProduct.quantity - item.quantity) });
      }
    });

    const customer = customers.find((c) => c.id === saleData.customerId);
    const receiptText = buildSaleReceiptText(saleData, {
      businessName: businessSettings?.business_name || 'GeeksyStockWeb',
      customerName: customer ? customer.name : 'Consumidor Final'
    });
    const customerPhone = cleanWhatsAppDigits(customer?.contact);
    const receiptUrl = customerPhone
      ? `https://wa.me/${customerPhone}?text=${encodeURIComponent(receiptText)}`
      : `https://wa.me/?text=${encodeURIComponent(receiptText)}`;

    toast.success('Venta registrada', {
      action: {
        label: '🧾 Comprobante',
        onClick: () => window.open(receiptUrl, '_blank')
      }
    });
  };

  const handleConfirmAdminCartSale = (saleData) => {
    handleSale(saleData);
    setAdminCart([]);
  };

  const handleVoidSale = (sale) => {
    if (!confirm('¿Estás seguro de anular esta venta? El stock será restaurado.')) return;

    if (sale.items && Array.isArray(sale.items)) {
      sale.items.forEach(item => {
        const currentProduct = products.find(p => p.id === item.product.id);
        if (currentProduct) {
          updateProduct(currentProduct.id, { quantity: currentProduct.quantity + item.quantity });
        }
      });
    }

    deleteSale(sale.id);
    toast.success('Venta anulada y stock restaurado');
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
  };

  const adminCartCount = adminCart.reduce((acc, item) => acc + item.quantity, 0);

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
            <aside className={`inventory-form-aside ${showAddProductForm ? 'is-open' : ''}`}>
              <ProductForm
                existingCategories={existingCategories}
                onAdd={(productData) => {
                  addProduct(productData);
                  setShowAddProductForm(false);
                }}
              />
            </aside>
            <section style={{ minWidth: 0 }}>
              <div className="card section-header-card">
                <div>
                  <h2>Inventario Actual</h2>
                  <span style={{ color: 'var(--color-text-secondary)', fontSize: '0.88rem' }}>
                    {products.length} {products.length === 1 ? 'producto' : 'productos'}
                  </span>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="admin-login-btn mobile-only-btn"
                    onClick={() => setShowAddProductForm((prev) => !prev)}
                  >
                    {showAddProductForm ? '✕ Ocultar alta' : '+ Nuevo'}
                  </button>
                  <button
                    type="button"
                    className="cart-trigger-btn"
                    onClick={() => setIsAdminCartOpen(true)}
                  >
                    <span>🛒</span>
                    <span>Carrito</span>
                    <span className="cart-trigger-btn__badge">{adminCartCount}</span>
                  </button>
                </div>
              </div>
              <ProductList
                products={products}
                onDelete={deleteProduct}
                onUpdateStock={updateProduct}
                onAddToCart={handleAddToAdminCart}
                cart={adminCart}
                businessSettings={businessSettings}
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
            <SalesReport
              sales={sales}
              customers={customers}
              businessSettings={businessSettings}
              onVoid={handleVoidSale}
            />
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
            <button
              type="button"
              onClick={() => setIsSettingsOpen(true)}
              className="btn-icon"
              title="Datos de contacto y QR"
              aria-label="Configurar datos de contacto"
            >
              ⚙️
            </button>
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

      {adminCartCount > 0 && !isAdminCartOpen && (
        <button
          type="button"
          className="admin-cart-fab"
          onClick={() => setIsAdminCartOpen(true)}
          aria-label="Abrir carrito de venta"
        >
          <span>🛒</span>
          <span>Confirmar ({adminCartCount})</span>
        </button>
      )}

      <AdminCartDrawer
        isOpen={isAdminCartOpen}
        onClose={() => setIsAdminCartOpen(false)}
        cart={adminCart}
        customers={customers}
        onUpdateQty={handleUpdateAdminCartQty}
        onRemoveItem={handleRemoveFromAdminCart}
        onClearCart={handleClearAdminCart}
        onConfirmSale={handleConfirmAdminCartSale}
      />

      <BusinessSettingsModal
        isOpen={isSettingsOpen}
        settings={businessSettings}
        onSave={saveSettings}
        onClose={() => setIsSettingsOpen(false)}
        onPreviewContact={openContactPage}
      />
    </div>
  )
}

export default App
