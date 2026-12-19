import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';

const STORAGE_KEY = 'geeksy_business_settings_v1';

export const DEFAULT_BUSINESS_SETTINGS = {
    business_name: 'GeeksyStockWeb',
    whatsapp: '5493794145743',
    email: '',
    instagram: '',
    address: '',
    hours: '',
    maps_url: '',
    public_url: '',
    welcome_message: '¡Hola! Contactanos por cualquier consulta o pedido.'
};

export function cleanWhatsAppDigits(raw) {
    return String(raw || '').replace(/\D/g, '');
}

export function buildWhatsAppUrl(whatsapp, text = '') {
    const digits = cleanWhatsAppDigits(whatsapp) || DEFAULT_BUSINESS_SETTINGS.whatsapp;
    const base = `https://wa.me/${digits}`;
    return text ? `${base}?text=${encodeURIComponent(text)}` : base;
}

export function buildContactPageUrl(settings) {
    const customBase = (settings?.public_url || '').trim().replace(/\/+$/, '');
    const origin = customBase || (typeof window !== 'undefined' ? window.location.origin : '');
    if (!origin) return '?view=contacto';
    return `${origin}/?view=contacto`;
}

function readLocalSettings() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return DEFAULT_BUSINESS_SETTINGS;
        return { ...DEFAULT_BUSINESS_SETTINGS, ...JSON.parse(raw) };
    } catch {
        return DEFAULT_BUSINESS_SETTINGS;
    }
}

export function useBusinessSettings() {
    const [settings, setSettings] = useState(readLocalSettings);
    const [loadingSettings, setLoadingSettings] = useState(true);

    useEffect(() => {
        let active = true;

        async function loadSettings() {
            try {
                const { data, error } = await supabase
                    .from('business_settings')
                    .select('*')
                    .eq('id', 1)
                    .maybeSingle();

                if (!error && data && active) {
                    const merged = { ...DEFAULT_BUSINESS_SETTINGS, ...data };
                    setSettings(merged);
                    try {
                        localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
                    } catch {
                        // ignore storage quota errors
                    }
                }
            } catch (err) {
                console.error('Error loading business settings:', err);
            } finally {
                if (active) setLoadingSettings(false);
            }
        }

        loadSettings();
        return () => { active = false; };
    }, []);

    const saveSettings = useCallback(async (newValues) => {
        const clean = {
            business_name: (newValues.business_name || '').trim() || 'GeeksyStockWeb',
            whatsapp: cleanWhatsAppDigits(newValues.whatsapp),
            email: (newValues.email || '').trim(),
            instagram: (newValues.instagram || '').trim(),
            address: (newValues.address || '').trim(),
            hours: (newValues.hours || '').trim(),
            maps_url: (newValues.maps_url || '').trim(),
            public_url: (newValues.public_url || '').trim().replace(/\/+$/, ''),
            welcome_message: (newValues.welcome_message || '').trim() || DEFAULT_BUSINESS_SETTINGS.welcome_message
        };

        setSettings(clean);
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(clean));
        } catch {
            // ignore storage errors
        }

        const { error } = await supabase
            .from('business_settings')
            .upsert({
                id: 1,
                ...clean,
                updated_at: new Date().toISOString()
            });

        if (error) {
            console.error('Error saving business settings to Supabase:', error);
            return { ok: true, localOnly: true, error };
        }

        return { ok: true, localOnly: false };
    }, []);

    return {
        settings,
        loadingSettings,
        saveSettings
    };
}
