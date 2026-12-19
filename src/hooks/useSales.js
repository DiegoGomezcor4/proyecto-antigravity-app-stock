import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';

export const PAYMENT_METHODS = [
    'Efectivo',
    'Transferencia',
    'Mercado Pago',
    'Tarjeta',
    'Otro'
];

export function useSales() {
    const [sales, setSales] = useState([]);

    useEffect(() => {
        async function fetchSales() {
            const { data, error } = await supabase
                .from('sales')
                .select('*')
                .order('date', { ascending: false });

            if (error) console.error('Error fetching sales:', error);
            else setSales(data || []);
        }

        fetchSales();
    }, []);

    const addSale = async (saleData) => {
        const baseSale = {
            date: new Date().toISOString(),
            total: Number(saleData.total) || 0,
            total_cost: Number(saleData.totalCost) || 0,
            customer_id: saleData.customerId || null,
            items: saleData.items
        };

        const fullSale = {
            ...baseSale,
            ...(saleData.notes ? { notes: saleData.notes } : {}),
            payment_method: saleData.paymentMethod || 'Efectivo',
            discount_percent: Number(saleData.discountPercent) || 0
        };

        const tempId = crypto.randomUUID();
        setSales(prev => [{ ...fullSale, id: tempId }, ...prev]);

        let { data, error } = await supabase
            .from('sales')
            .insert([fullSale])
            .select();

        // Fallback if optional v2 columns haven't been added to Supabase yet
        if (error) {
            const retry = await supabase
                .from('sales')
                .insert([baseSale])
                .select();
            data = retry.data;
            error = retry.error;
        }

        if (error) {
            console.error('Error registering sale:', error);
            setSales(prev => prev.filter(s => s.id !== tempId));
        } else if (data && data[0]) {
            setSales(prev => prev.map(s => s.id === tempId
                ? {
                    ...data[0],
                    notes: data[0].notes ?? saleData.notes ?? null,
                    payment_method: data[0].payment_method ?? saleData.paymentMethod ?? 'Efectivo',
                    discount_percent: data[0].discount_percent ?? (Number(saleData.discountPercent) || 0)
                }
                : s
            ));
        }
    };

    const deleteSale = async (id) => {
        setSales(prev => prev.filter(s => s.id !== id));

        const { error } = await supabase
            .from('sales')
            .delete()
            .eq('id', id);

        if (error) console.error('Error deleting sale:', error);
    };

    return { sales, addSale, deleteSale };
}
