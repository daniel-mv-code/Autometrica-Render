import React, { useState } from 'react';

export default function PasswordInput({
  id,
  name,
  value,
  onChange,
  onBlur,
  placeholder = '••••••••',
  className = 'form-input',
  required = false,
  autoComplete,
}) {
  const [mostrar, setMostrar] = useState(false);

  return (
    <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
      <input
        id={id}
        name={name}
        type={mostrar ? 'text' : 'password'}
        className={className}
        style={{ paddingRight: '42px' }}
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        onBlur={onBlur}
        required={required}
        autoComplete={autoComplete}
      />
      <button
        type="button"
        onClick={() => setMostrar((prev) => !prev)}
        style={{
          position: 'absolute',
          right: '12px',
          background: 'none',
          border: 'none',
          cursor: 'pointer',
          color: '#64748b',
          fontSize: '1.05rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '4px',
        }}
        title={mostrar ? 'Ocultar contraseña' : 'Ver contraseña'}
        aria-label={mostrar ? 'Ocultar contraseña' : 'Ver contraseña'}
      >
        <i className={`fa-solid ${mostrar ? 'fa-eye-slash' : 'fa-eye'}`}></i>
      </button>
    </div>
  );
}
