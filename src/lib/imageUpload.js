import { supabase } from './supabase';

const BUCKET_NAME = 'product-images';
const MAX_DIMENSION = 1080;
const JPEG_QUALITY = 0.82;

function compressImage(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(new Error('No se pudo leer el archivo de imagen'));
        reader.onload = () => {
            const img = new Image();
            img.onerror = () => reject(new Error('Formato de imagen no soportado'));
            img.onload = () => {
                let { width, height } = img;
                if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
                    if (width > height) {
                        height = Math.round((height * MAX_DIMENSION) / width);
                        width = MAX_DIMENSION;
                    } else {
                        width = Math.round((width * MAX_DIMENSION) / height);
                        height = MAX_DIMENSION;
                    }
                }

                const canvas = document.createElement('canvas');
                canvas.width = width;
                canvas.height = height;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, width, height);

                canvas.toBlob(
                    (blob) => {
                        if (!blob) reject(new Error('No se pudo comprimir la imagen'));
                        else resolve(blob);
                    },
                    'image/jpeg',
                    JPEG_QUALITY
                );
            };
            img.src = reader.result;
        };
        reader.readAsDataURL(file);
    });
}

export async function uploadProductImage(file) {
    if (!file) throw new Error('No se seleccionó ningún archivo');
    if (!file.type.startsWith('image/')) {
        throw new Error('Por favor seleccioná un archivo de imagen válido');
    }

    const compressed = await compressImage(file);
    const fileName = `${Date.now()}_${crypto.randomUUID().slice(0, 8)}.jpg`;
    const filePath = `products/${fileName}`;

    const { error: uploadError } = await supabase.storage
        .from(BUCKET_NAME)
        .upload(filePath, compressed, {
            contentType: 'image/jpeg',
            cacheControl: '31536000',
            upsert: false
        });

    if (uploadError) {
        if (uploadError.message?.toLowerCase().includes('bucket') || uploadError.statusCode === '404') {
            throw new Error('Falta crear el bucket "product-images" en Supabase (ejecutá supabase_mejoras_v2_migration.sql).');
        }
        throw new Error(uploadError.message || 'Error al subir la imagen');
    }

    const { data } = supabase.storage.from(BUCKET_NAME).getPublicUrl(filePath);
    if (!data?.publicUrl) {
        throw new Error('No se pudo obtener la URL pública de la imagen');
    }

    return data.publicUrl;
}
