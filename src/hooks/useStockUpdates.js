import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';

export function useStockUpdates() {
    const [products, setProducts] = useState([]);

    useEffect(() => {
        async function fetchProducts() {
            const { data, error } = await supabase
                .from('products')
                .select('*')
                .order('created_at', { ascending: false });

            if (error) console.error('Error fetching products:', error);
            else setProducts(data || []);
        }

        fetchProducts();
    }, []);

    const addProduct = async (product) => {
        const tempId = crypto.randomUUID();
        const newProduct = { ...product, id: tempId };
        setProducts(prev => [newProduct, ...prev]);

        const dbProduct = {
            ...product,
            min_stock: product.minStock
        };
        delete dbProduct.minStock;

        let { data, error } = await supabase
            .from('products')
            .insert([dbProduct])
            .select();

        // Fallback if 'category' column hasn't been added to Supabase yet
        if (error && dbProduct.category !== undefined) {
            const fallback = { ...dbProduct };
            delete fallback.category;
            const retry = await supabase
                .from('products')
                .insert([fallback])
                .select();
            data = retry.data;
            error = retry.error;
        }

        if (error) {
            console.error('Error adding product:', error);
            setProducts(prev => prev.filter(p => p.id !== tempId));
        } else if (data && data[0]) {
            setProducts(prev => prev.map(p => p.id === tempId ? { ...data[0], category: data[0].category ?? product.category ?? '' } : p));
        }
    };

    const updateProduct = async (id, updates) => {
        setProducts(prev => prev.map(p => p.id === id ? { ...p, ...updates } : p));

        const dbUpdates = { ...updates };
        if (dbUpdates.minStock !== undefined) {
            dbUpdates.min_stock = dbUpdates.minStock;
            delete dbUpdates.minStock;
        }

        let { error } = await supabase
            .from('products')
            .update(dbUpdates)
            .eq('id', id);

        if (error && dbUpdates.category !== undefined) {
            const fallback = { ...dbUpdates };
            delete fallback.category;
            const retry = await supabase
                .from('products')
                .update(fallback)
                .eq('id', id);
            error = retry.error;
        }

        if (error) console.error('Error updating product:', error);
    };

    const deleteProduct = async (id) => {
        setProducts(prev => prev.filter(p => p.id !== id));

        const { error } = await supabase
            .from('products')
            .delete()
            .eq('id', id);

        if (error) console.error('Error deleting product:', error);
    };

    return {
        products,
        addProduct,
        updateProduct,
        deleteProduct
    };
}
