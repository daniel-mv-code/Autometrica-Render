// src/pages/RecuperarPassword.jsx
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { solicitarRecuperacionPassword } from '../services/authService';
import AuthSplitLayout from '../components/AuthSplitLayout';
import './RecuperarPassword.css';

export default function RecuperarPassword() {
  const [correo, setCorreo] = useState('');
  const [cargando, setCargando] = useState(false);
  const [enviado, setEnviado] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setCargando(true);

    try {
      await solicitarRecuperacionPassword(correo.trim());
      setEnviado(true);
    } catch (err) {
      setError(err.response?.data?.detail || err.message || 'No se encontró una cuenta con ese correo electrónico.');
    } finally {
      setCargando(false);
    }
  }

  return (
    <AuthSplitLayout
      leftTitle="Recuperación Segura de Acceso"
      leftDescription="Restablece tu contraseña de forma protegida. Te enviaremos un enlace con token temporal de verificación a tu bandeja de correo."
      iconClass="fa-solid fa-key"
      title="Recuperar Contraseña"
      subtitle="Ingresa tu correo electrónico registrado para enviarte las instrucciones y el enlace de restablecimiento."
      error={error}
    >
      {enviado ? (
            <div className="alerta-simulacion-correo">
              <i className="fa-solid fa-paper-plane alerta-simulacion-correo__icono"></i>
              <h3 className="alerta-simulacion-correo__titulo">¡Correo de Recuperación Enviado!</h3>
              <p className="alerta-simulacion-correo__texto">
                Hemos enviado las instrucciones y el enlace seguro a <strong>{correo}</strong>.
              </p>

              <div className="alerta-simulacion-correo__info-box">
                <i className="fa-solid fa-circle-info"></i>
                <div>
                  <strong style={{ color: '#0f172a', display: 'block', marginBottom: '2px' }}>Instrucciones de acceso:</strong>
                  <p style={{ margin: 0, fontSize: '0.84rem', color: '#475569' }}>
                    Revisa tu bandeja de entrada o la carpeta de <strong>spam / correo no deseado</strong>. El enlace enviado tiene una validez de <strong>30 minutos</strong>.
                  </p>
                </div>
              </div>

              <p className="alerta-simulacion-correo__nota">
                Por motivos de seguridad, el restablecimiento únicamente puede realizarse abriendo el enlace enviado a tu correo.
              </p>

              <Link to="/login" className="btn btn--primario w-full" style={{ justifyContent: 'center' }}>
                ← Volver al Inicio de Sesión
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate>
              <div className="form-group">
                <label htmlFor="correo">Correo electrónico registrado</label>
                <input
                  id="correo"
                  type="email"
                  className="form-input"
                  placeholder="ejemplo@autometrica.co"
                  value={correo}
                  onChange={(e) => setCorreo(e.target.value)}
                  required
                  autoComplete="email"
                />
              </div>

              <button
                type="submit"
                className="btn btn--primario w-full"
                disabled={cargando}
                style={{ justifyContent: 'center', marginTop: '10px' }}
              >
                {cargando ? (
                  <><span className="spinner"></span> Enviando correo...</>
                ) : (
                  <><i className="fa-solid fa-paper-plane"></i> Enviar Enlace de Restablecimiento</>
                )}
              </button>

              <div style={{ textAlign: 'center', marginTop: '20px' }}>
                <Link to="/login" style={{ color: 'var(--color-primario)', fontWeight: 600, fontSize: '0.9rem' }}>
                  ← Regresar al Inicio de Sesión
                </Link>
              </div>
            </form>
          )}
    </AuthSplitLayout>
  );
}

