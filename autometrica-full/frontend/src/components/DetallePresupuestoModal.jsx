import React from 'react';
import Modal from './Modal';

function obtenerBadgeEstado(estado, estiloTaller) {
  if (estiloTaller) {
    if (estado === 'Aprobado') return 'badge-success';
    if (estado === 'Rechazado') return 'badge-danger';
    return 'badge-warning';
  }
  if (estado === 'Aprobado') return 'badge--finalizado';
  if (estado === 'Rechazado') return 'badge--cancelado';
  return 'badge--reparacion';
}

export default function DetallePresupuestoModal({
  abierto,
  presupuesto,
  onClose,
  onResponder = null,
  mostrarImprimir = false,
  estiloTaller = false,
}) {
  if (!abierto || !presupuesto) return null;

  const badgeClase = obtenerBadgeEstado(presupuesto.estado, estiloTaller);
  const puedeResponder = typeof onResponder === 'function' && presupuesto.estado === 'Pendiente';

  return (
    <Modal
      titulo={`${estiloTaller ? 'Detalle de Cotización' : 'Cotización Detallada'} #COT-${presupuesto.id}`}
      onClose={onClose}
    >
      <div style={estiloTaller ? { padding: '8px 0' } : undefined}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            borderBottom: '1px solid #e2e8f0',
            paddingBottom: '12px',
            marginBottom: '14px',
          }}
        >
          <div>
            <h3 style={{ margin: 0, color: '#0f172a' }}>
              {presupuesto.taller_nombre || 'Taller Mecánico AutoMétrica'}
            </h3>
            <div style={{ fontSize: '0.85rem', color: '#64748b' }}>
              Código de Taller: <strong>{presupuesto.taller_codigo || 'TLR-001'}</strong>
            </div>
          </div>
          <span className={`badge ${badgeClase}`}>{presupuesto.estado}</span>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '12px',
            fontSize: '0.9rem',
            marginBottom: '16px',
          }}
        >
          <div>
            <span style={{ color: '#64748b' }}>Vehículo:</span>{' '}
            <strong>{presupuesto.vehiculo_placa || '—'}</strong> ({presupuesto.vehiculo_marca}{' '}
            {presupuesto.vehiculo_modelo} - Año {presupuesto.vehiculo_anio})
          </div>
          {estiloTaller && (
            <div>
              <span style={{ color: '#64748b' }}>Cliente:</span>{' '}
              <strong>{presupuesto.cliente_nombre || 'Cliente'}</strong>
            </div>
          )}
          <div>
            <span style={{ color: '#64748b' }}>Mecánico Responsable:</span>{' '}
            <strong>{presupuesto.mecanico_nombre || 'Especialista del Taller'}</strong>
          </div>
          {estiloTaller && (
            <div>
              <span style={{ color: '#64748b' }}>Fecha:</span>{' '}
              <strong>
                {new Date(presupuesto.fecha_creacion || Date.now()).toLocaleDateString('es-CO')}
              </strong>
            </div>
          )}
        </div>

        <h4 style={{ margin: '0 0 8px', fontSize: '0.95rem', color: '#1e293b' }}>
          <i className="fa-solid fa-list-check" style={{ color: '#0284c7', marginRight: '6px' }}></i>
          Partes y Repuestos Cotizados:
        </h4>

        {presupuesto.items && presupuesto.items.length > 0 ? (
          <div className="tabla-wrapper" style={{ marginBottom: '16px' }}>
            <table className={estiloTaller ? 'items-cotizacion-tabla' : 'tabla'} style={{ fontSize: '0.88rem' }}>
              <thead>
                <tr>
                  <th>Repuesto / Parte</th>
                  <th style={{ textAlign: 'center' }}>Cantidad</th>
                  <th style={{ textAlign: 'right' }}>Precio Unit.</th>
                  <th style={{ textAlign: 'right' }}>Subtotal</th>
                </tr>
              </thead>
              <tbody>
                {presupuesto.items.map((it, idx) => (
                  <tr key={`${it.nombre_pieza}-${idx}`}>
                    <td><strong>{it.nombre_pieza}</strong></td>
                    <td style={{ textAlign: 'center' }}>{it.cantidad}</td>
                    <td style={{ textAlign: 'right' }}>${Number(it.precio_unitario).toLocaleString()}</td>
                    <td style={{ textAlign: 'right', fontWeight: 600 }}>
                      ${Number(it.precio_total).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p style={{ color: '#64748b', fontSize: '0.85rem' }}>
            No se han listado ítems desglosados en este presupuesto.
          </p>
        )}

        <div
          style={{
            backgroundColor: '#f8fafc',
            border: '1px solid #e2e8f0',
            borderRadius: '8px',
            padding: '14px',
            display: 'flex',
            flexDirection: 'column',
            gap: '6px',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem' }}>
            <span>Subtotal Piezas & Repuestos:</span>
            <strong>${Number(presupuesto.subtotal_piezas || 0).toLocaleString()}</strong>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem' }}>
            <span>Subtotal Mano de Obra del Mecánico:</span>
            <strong>${Number(presupuesto.subtotal_mano_obra || 0).toLocaleString()}</strong>
          </div>
          {presupuesto.descuento_porcentaje > 0 && (
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem', color: '#059669' }}>
              <span>Descuento Comercial ({presupuesto.descuento_porcentaje}%):</span>
              <strong>-${Number(presupuesto.descuento_monto || 0).toLocaleString()}</strong>
            </div>
          )}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              borderTop: '2px solid #cbd5e1',
              paddingTop: '8px',
              marginTop: '4px',
              fontSize: '1.1rem',
              fontWeight: 800,
            }}
          >
            <span>Total a Pagar:</span>
            <span style={{ color: '#0284c7' }}>
              ${Number(presupuesto.total || 0).toLocaleString()}
            </span>
          </div>
        </div>

        {presupuesto.observaciones && (
          <div style={{ marginTop: '12px', fontSize: '0.85rem', color: '#475569', fontStyle: 'italic' }}>
            <strong>Observaciones del Mecánico:</strong> {presupuesto.observaciones}
          </div>
        )}

        <div className="modal__footer" style={{ marginTop: '16px' }}>
          {puedeResponder ? (
            <div style={{ display: 'flex', gap: '10px', width: '100%', justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="btn btn--outline"
                style={{ color: '#ef4444', borderColor: '#ef4444' }}
                onClick={() => onResponder(presupuesto.id, 'Rechazado')}
              >
                <i className="fa-solid fa-xmark"></i> Rechazar Cotización
              </button>
              <button
                type="button"
                className="btn btn--primario"
                style={{ backgroundColor: '#059669' }}
                onClick={() => onResponder(presupuesto.id, 'Aprobado')}
              >
                <i className="fa-solid fa-check"></i> Aprobar Cotización
              </button>
            </div>
          ) : (
            <>
              <button type="button" className="btn btn--outline" onClick={onClose}>
                Cerrar
              </button>
              {mostrarImprimir && (
                <button type="button" className="btn btn--primario" onClick={() => window.print()}>
                  <i className="fa-solid fa-print"></i> Imprimir Cotización
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </Modal>
  );
}
