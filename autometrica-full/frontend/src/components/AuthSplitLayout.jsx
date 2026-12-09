import React from 'react';
import { Link } from 'react-router-dom';

export default function AuthSplitLayout({
  leftTitle,
  leftDescription,
  iconClass,
  title,
  subtitle,
  error = '',
  children,
}) {
  return (
    <div className="login-page">
      <div className="login-page__left">
        <div className="login-page__left-logo">
          <img
            src="/autometrica_icono.svg"
            alt="AutoMétrica"
            style={{ width: '48px', height: '48px', borderRadius: '12px', objectFit: 'contain' }}
          />
          AutoMétrica
        </div>
        <h2 className="login-page__left-titulo">{leftTitle}</h2>
        <p className="login-page__left-desc">{leftDescription}</p>
      </div>

      <div className="login-page__right">
        <div className="login-form-container">
          <Link to="/" className="btn-volver-inicio">
            <i className="fa-solid fa-arrow-left"></i> Volver a la página principal
          </Link>

          <div style={{ textAlign: 'center', marginBottom: '20px' }}>
            <div
              style={{
                width: '54px',
                height: '54px',
                borderRadius: '50%',
                background: '#eff6ff',
                color: 'var(--color-primario)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '1.5rem',
                margin: '0 auto 12px',
              }}
            >
              <i className={iconClass}></i>
            </div>
            <h2 style={{ fontSize: '1.6rem', color: 'var(--color-texto-oscuro)', margin: '0 0 6px' }}>
              {title}
            </h2>
            <p style={{ color: 'var(--color-texto-suave)', fontSize: '0.9rem', margin: 0 }}>
              {subtitle}
            </p>
          </div>

          {error && (
            <div className="alerta alerta--error" style={{ marginBottom: '16px' }}>
              <i className="fa-solid fa-triangle-exclamation"></i> {error}
            </div>
          )}

          {children}
        </div>
      </div>
    </div>
  );
}
