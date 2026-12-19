import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';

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
        const saleToInsert = {
            date: new Date().toISOString(),
            total: saleData.total,
            total_cost: saleData.totalCost,
            customer_id: saleData.customerId || null,
            items: saleData.items,
            ...(saleData.notes ? { notes: saleData.notes } : {})
        };

        const tempId = crypto.randomUUID();
        setSales(prev => [{ ...saleToInsert, id: tempId }, ...prev]);

        let { data, error } = await supabase
            .from('sales')
            .insert([saleToInsert])
            .select();

        // Fallback if 'notes' column hasn't been added to Supabase yet
        if (error && saleToInsert.notes) {
            const fallbackSale = { ...saleToInsert };
            delete fallbackSale.notes;
            const retry = await supabase
                .from('sales')
                .insert([fallbackSale])
                .select();
            data = retry.data;
            error = retry.error;
        }

        if (error) {
            console.error('Error registering sale:', error);
            setSales(prev => prev.filter(s => s.id !== tempId));
        } else if (data && data[0]) {
            setSales(prev => prev.map(s => s.id === tempId ? { ...data[0], notes: data[0].notes ?? saleData.notes ?? null } : s));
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
