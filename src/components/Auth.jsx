import { useState } from 'react';
import { supabase } from '../lib/supabase';
import { toast } from 'sonner';
import { BrandLogo } from './BrandLogo';

export function Auth({ isRecovery = false, onRecoveryComplete }) {
    const [loading, setLoading] = useState(false);
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showResetForm, setShowResetForm] = useState(false);

    const handleLogin = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            const { error } = await supabase.auth.signInWithPassword({
                email: email.trim(),
                password
            });
            if (error) throw error;
        } catch (error) {
            toast.error(error.message || 'Credenciales incorrectas');
        } finally {
            setLoading(false);
        }
    };

    const handleSendReset = async (e) => {
        e.preventDefault();
        if (!email.trim()) {
            toast.error('Ingresá tu email para recuperar la contraseña');
            return;
        }
        setLoading(true);
        try {
            const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
                redirectTo: window.location.origin
            });
            if (error) throw error;
            toast.success('Te enviamos un correo con el enlace para restablecer tu contraseña');
            setShowResetForm(false);
        } catch (error) {
            toast.error(error.message || 'No se pudo enviar el correo de recuperación');
        } finally {
            setLoading(false);
        }
    };

    const handleUpdatePassword = async (e) => {
        e.preventDefault();
        if (password.length < 6) {
            toast.error('La contraseña debe tener al menos 6 caracteres');
            return;
        }
        if (password !== confirmPassword) {
            toast.error('Las contraseñas no coinciden');
            return;
        }
        setLoading(true);
        try {
            const { error } = await supabase.auth.updateUser({ password });
            if (error) throw error;
            toast.success('¡Contraseña actualizada correctamente!');
            if (onRecoveryComplete) onRecoveryComplete();
        } catch (error) {
            toast.error(error.message || 'No se pudo actualizar la contraseña');
        } finally {
            setLoading(false);
        }
    };

    if (isRecovery) {
        return (
            <div className="auth-wrapper">
                <div className="card auth-card">
                    <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '1.25rem' }}>
                        <BrandLogo size="sm" />
                    </div>
                    <h2 style={{ textAlign: 'center', marginBottom: '1.25rem', color: 'var(--color-text-primary)', fontSize: '1.3rem' }}>
                        Nueva Contraseña
                    </h2>
                    <form onSubmit={handleUpdatePassword}>
                        <div className="form-group">
                            <label htmlFor="new-password">Nueva contraseña</label>
                            <input
                                id="new-password"
                                type="password"
                                placeholder="Mínimo 6 caracteres"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                required
                                minLength={6}
                            />
                        </div>
                        <div className="form-group">
                            <label htmlFor="confirm-password">Confirmar contraseña</label>
                            <input
                                id="confirm-password"
                                type="password"
                                placeholder="Repetí tu contraseña"
                                value={confirmPassword}
                                onChange={(e) => setConfirmPassword(e.target.value)}
                                required
                                minLength={6}
                            />
                        </div>
                        <button className="btn btn-primary" disabled={loading} style={{ marginTop: '0.5rem' }}>
                            {loading ? 'Guardando...' : 'Guardar nueva contraseña'}
                        </button>
                    </form>
                </div>
            </div>
        );
    }

    return (
        <div className="auth-wrapper">
            <div className="card auth-card">
                <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '1.25rem' }}>
                    <BrandLogo size="sm" />
                </div>

                <h2 style={{ textAlign: 'center', marginBottom: '1.25rem', color: 'var(--color-text-primary)', fontSize: '1.3rem' }}>
                    {showResetForm ? 'Recuperar Contraseña' : 'Acceso Administrador'}
                </h2>

                {showResetForm ? (
                    <form onSubmit={handleSendReset}>
                        <p style={{ fontSize: '0.88rem', color: 'var(--color-text-secondary)', marginBottom: '1rem', textAlign: 'center' }}>
                            Ingresá el email de tu cuenta y te enviaremos un enlace para crear una contraseña nueva.
                        </p>
                        <div className="form-group">
                            <label htmlFor="reset-email">Email</label>
                            <input
                                id="reset-email"
                                type="email"
                                placeholder="tu@email.com"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                required
                            />
                        </div>
                        <button className="btn btn-primary" disabled={loading} style={{ marginTop: '0.5rem' }}>
                            {loading ? 'Enviando...' : 'Enviar enlace de recuperación'}
                        </button>
                        <div style={{ marginTop: '1.15rem', textAlign: 'center' }}>
                            <button
                                type="button"
                                onClick={() => setShowResetForm(false)}
                                style={{ background: 'none', border: 'none', color: 'var(--color-primary)', cursor: 'pointer', textDecoration: 'underline', fontSize: '0.9rem' }}
                            >
                                ← Volver al inicio de sesión
                            </button>
                        </div>
                    </form>
                ) : (
                    <>
                        <form onSubmit={handleLogin}>
                            <div className="form-group">
                                <label htmlFor="login-email">Email</label>
                                <input
                                    id="login-email"
                                    type="email"
                                    placeholder="tu@email.com"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    required
                                />
                            </div>
                            <div className="form-group">
                                <label htmlFor="login-password">Contraseña</label>
                                <input
                                    id="login-password"
                                    type="password"
                                    placeholder="••••••••"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    required
                                    minLength={6}
                                />
                            </div>
                            <button
                                className="btn btn-primary"
                                disabled={loading}
                                style={{ marginTop: '0.5rem' }}
                            >
                                {loading ? 'Ingresando...' : 'Entrar'}
                            </button>
                        </form>

                        <div style={{ marginTop: '1.25rem', textAlign: 'center', fontSize: '0.88rem' }}>
                            <button
                                type="button"
                                onClick={() => setShowResetForm(true)}
                                style={{ background: 'none', border: 'none', color: 'var(--color-text-secondary)', cursor: 'pointer', textDecoration: 'underline' }}
                            >
                                ¿Olvidaste tu contraseña?
                            </button>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}
