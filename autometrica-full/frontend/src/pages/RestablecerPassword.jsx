// src/pages/RestablecerPassword.jsx
// Página de restablecimiento de contraseña segura mediante token
import React, { useState } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { restablecerPassword } from '../services/authService';
import PasswordRequirements from '../components/PasswordRequirements';
import PasswordInput from '../components/PasswordInput';
import AuthSplitLayout from '../components/AuthSplitLayout';
import { validarPassword, esCampoValido } from '../utils/validaciones';

export default function RestablecerPassword() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const tokenParam = searchParams.get('token') || '';
  const correoParam = searchParams.get('correo') || '';

  const [correo, setCorreo] = useState(correoParam);
  const [nuevaPassword, setNuevaPassword] = useState('');
  const [confirmarPassword, setConfirmarPassword] = useState('');
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState('');
  const [exito, setExito] = useState(false);
  const [tocado, setTocado] = useState({});

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (!esCampoValido(correo) || !esCampoValido(nuevaPassword) || !esCampoValido(confirmarPassword)) {
      setError('Por favor completa todos los campos obligatorios.');
      setTocado({ correo: true, nuevaPassword: true, confirmarPassword: true });
      return;
    }

    const { esValido } = validarPassword(nuevaPassword);
    if (!esValido) {
      setError('La nueva contraseña debe cumplir con los 4 requisitos de seguridad.');
      return;
    }

    if (nuevaPassword !== confirmarPassword) {
      setError('Las contraseñas no coinciden.');
      return;
    }

    setCargando(true);
    try {
      await restablecerPassword({
        correo: correo.trim(),
        token: tokenParam,
        nueva_password: nuevaPassword,
      });

      setExito(true);
      setTimeout(() => {
        navigate('/login', { state: { passwordRestablecida: true } });
      }, 2500);
    } catch (err) {
      setError(err.message || 'El enlace de recuperación es inválido o ha expirado (más de 30 minutos).');
    } finally {
      setCargando(false);
    }
  }

  return (
    <AuthSplitLayout
      leftTitle="Protección y Seguridad de tu Cuenta"
      leftDescription="Crea una nueva contraseña segura para continuar gestionando órdenes, cotizaciones y servicios sin interrupciones."
      iconClass="fa-solid fa-lock-open"
      title="Restablecer Contraseña"
      subtitle="Crea una nueva contraseña segura para tu cuenta en AutoMétrica."
      error={error}
    >
      <div className="form-aviso-obligatorio">
        <span className="campo-obligatorio-asterisco">*</span> Los campos marcados con asterisco son obligatorios.
      </div>

      {exito ? (
          <div className="alerta-simulacion-correo" style={{ textAlign: 'center' }}>
            <i className="fa-solid fa-circle-check" style={{ color: '#16a34a', fontSize: '2.5rem', display: 'block', marginBottom: '10px' }}></i>
            <h4 style={{ color: '#15803d', margin: '0 0 8px' }}>¡Contraseña Actualizada con Éxito!</h4>
            <p style={{ color: '#166534', fontSize: '0.9rem', margin: '0 0 16px' }}>
              Tu contraseña ha sido restablecida correctamente. Redirigiéndote al inicio de sesión...
            </p>
            <Link to="/login" className="btn btn--primario w-full" style={{ justifyContent: 'center' }}>
              Ir a Iniciar Sesión Ahora
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate>
            <div className="form-group">
              <label htmlFor="correo">
                Correo Electrónico <span className="campo-obligatorio-asterisco">*</span>
              </label>
              <input
                id="correo"
                type="email"
                className="form-input"
                required
                value={correo}
                onChange={(e) => setCorreo(e.target.value)}
                placeholder="ejemplo@autometrica.co"
                readOnly={!!correoParam}
                style={correoParam ? { backgroundColor: '#f1f5f9', cursor: 'not-allowed' } : {}}
              />
            </div>

            <div className="form-group">
              <label htmlFor="nuevaPassword">
                Nueva Contraseña <span className="campo-obligatorio-asterisco">*</span>
              </label>
              <PasswordInput
                id="nuevaPassword"
                value={nuevaPassword}
                onChange={(e) => setNuevaPassword(e.target.value)}
                onBlur={() => setTocado({ ...tocado, nuevaPassword: true })}
                placeholder="Mínimo 8 caracteres, mayús, minús y especial"
                required
              />
              {tocado.nuevaPassword && !esCampoValido(nuevaPassword) && (
                <span className="campo-obligatorio-mensaje">
                  <i className="fa-solid fa-circle-exclamation"></i> Este campo es obligatorio
                </span>
              )}
              <PasswordRequirements password={nuevaPassword} />
            </div>

            <div className="form-group">
              <label htmlFor="confirmarPassword">
                Confirmar Nueva Contraseña <span className="campo-obligatorio-asterisco">*</span>
              </label>
              <PasswordInput
                id="confirmarPassword"
                value={confirmarPassword}
                onChange={(e) => setConfirmarPassword(e.target.value)}
                onBlur={() => setTocado({ ...tocado, confirmarPassword: true })}
                placeholder="Repite la nueva contraseña"
                required
              />
              {tocado.confirmarPassword && !esCampoValido(confirmarPassword) && (
                <span className="campo-obligatorio-mensaje">
                  <i className="fa-solid fa-circle-exclamation"></i> Este campo es obligatorio
                </span>
              )}
              {tocado.confirmarPassword && esCampoValido(confirmarPassword) && confirmarPassword !== nuevaPassword && (
                <span className="campo-obligatorio-mensaje">
                  <i className="fa-solid fa-circle-exclamation"></i> Las contraseñas no coinciden
                </span>
              )}
            </div>

            <button
              type="submit"
              className="btn btn--primario w-full"
              disabled={cargando}
              style={{ justifyContent: 'center', marginTop: '10px' }}
            >
              {cargando ? (
                <><span className="spinner"></span> Actualizando contraseña...</>
              ) : (
                <><i className="fa-solid fa-key"></i> Guardar Nueva Contraseña</>
              )}
            </button>

            <div style={{ textAlign: 'center', marginTop: '18px' }}>
              <Link to="/login" style={{ color: 'var(--color-primario)', fontWeight: 600, fontSize: '0.9rem' }}>
                ← Cancelar y Volver al Login
              </Link>
            </div>
          </form>
        )}
    </AuthSplitLayout>
  );
}
