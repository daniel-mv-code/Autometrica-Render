import React from 'react';

export default function PageHeroBanner({
  gradient,
  backgroundImage,
  shadow,
  badgeIcon,
  badgeText,
  title,
  description,
  stats = [],
  actions = null,
}) {
  return (
    <div
      className="card"
      style={{
        background: `${gradient}, url("${backgroundImage}") center/cover no-repeat`,
        color: 'white',
        marginBottom: '24px',
        borderRadius: '16px',
        padding: '24px 28px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '16px',
        boxShadow: shadow,
      }}
    >
      <div style={{ maxWidth: '580px' }}>
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            background: 'rgba(255,255,255,0.18)',
            backdropFilter: 'blur(4px)',
            padding: '4px 14px',
            borderRadius: '20px',
            fontSize: '0.8rem',
            fontWeight: 600,
            marginBottom: '8px',
          }}
        >
          <i className={badgeIcon}></i> {badgeText}
        </div>
        <h2 style={{ margin: 0, fontSize: '1.5rem', color: '#ffffff', fontWeight: 800 }}>
          {title}
        </h2>
        <p style={{ margin: '6px 0 0', opacity: 0.92, fontSize: '0.9rem', lineHeight: 1.5 }}>
          {description}
        </p>
      </div>
      {(stats.length > 0 || actions) && (
        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
          {stats.map((st) => (
            <div
              key={st.label}
              style={{
                background: 'rgba(255,255,255,0.15)',
                backdropFilter: 'blur(8px)',
                border: '1px solid rgba(255,255,255,0.25)',
                borderRadius: '12px',
                padding: '10px 18px',
                textAlign: 'center',
                minWidth: '100px',
              }}
            >
              <div style={{ fontSize: '1.3rem', fontWeight: 800 }}>{st.value}</div>
              <div style={{ fontSize: '0.72rem', opacity: 0.85 }}>{st.label}</div>
            </div>
          ))}
          {actions}
        </div>
      )}
    </div>
  );
}
