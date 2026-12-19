const currencyFormatter = new Intl.NumberFormat('es-AR', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2
});

export function formatCurrency(value) {
    const num = Number(value) || 0;
    return `$${currencyFormatter.format(num)}`;
}

export function buildSaleReceiptText(sale, { businessName = 'GeeksyStockWeb', customerName = 'Consumidor Final' } = {}) {
    const dateObj = new Date(sale.date || Date.now());
    const dateStr = `${dateObj.toLocaleDateString('es-AR')} ${dateObj.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })}`;

    let text = `🧾 *Comprobante de Compra — ${businessName}*\n`;
    text += `📅 Fecha: ${dateStr}\n`;
    text += `👤 Cliente: ${customerName}\n`;
    if (sale.payment_method || sale.paymentMethod) {
        text += `💳 Pago: ${sale.payment_method || sale.paymentMethod}\n`;
    }
    text += `\n*Detalle:*\n`;

    const items = Array.isArray(sale.items) ? sale.items : [];
    items.forEach((item) => {
        const name = item.product?.name || item.name || 'Producto';
        const qty = Number(item.quantity) || 1;
        const subtotal = Number(item.subtotal ?? ((item.product?.price || 0) * qty));
        text += `• ${qty}x ${name} — ${formatCurrency(subtotal)}\n`;
    });

    const discount = Number(sale.discount_percent ?? sale.discountPercent ?? 0);
    if (discount !== 0) {
        text += `\n${discount < 0 ? '🏷️ Descuento' : '📈 Recargo'}: ${discount > 0 ? `+${discount}%` : `${discount}%`}\n`;
    }

    text += `\n*TOTAL: ${formatCurrency(sale.total)}*`;

    if (sale.notes) {
        text += `\n📝 Notas: ${sale.notes}`;
    }

    text += `\n\n¡Gracias por tu compra! 🙌`;
    return text;
}
