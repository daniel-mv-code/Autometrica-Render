import React from 'react';

export default function PresupuestosClienteTable({
  presupuestos,
  onVerDetalle,
  onResponder,
  mostrarTaller = false,
}) {
  return (
    <div className="tabla-wrapper">
      <table className="tabla">
        <thead>
          <tr>
            <th>N° Cotización</th>
            <th>{mostrarTaller ? 'Vehículo (Marca / Modelo / Año)' : 'Vehículo'}</th>
            {mostrarTaller && <th>Taller / Mecánico</th>}
            <th>Desglose Piezas + Mano de Obra</th>
            <th>Descuento</th>
            <th>Total a Pagar</th>
            <th>Estado</th>
            <th>Acción</th>
          </tr>
        </thead>
        <tbody>
          {presupuestos.map((p) => (
            <tr key={p.id}>
              <td><strong>COT-{p.id}</strong></td>
              <td>
                {p.vehiculo_placa ? (
                  <div>
                    <strong>{p.vehiculo_placa}</strong>
                    <div style={{ fontSize: '0.8rem', color: '#64748b' }}>
                      {p.vehiculo_marca} {p.vehiculo_modelo} ({p.vehiculo_anio})
                    </div>
                  </div>
                ) : (
                  <span>Vehículo #{p.vehiculo_id || '—'}</span>
                )}
              </td>
              {mostrarTaller && (
                <td>
                  <div><strong>{p.taller_nombre || 'Taller AutoMétrica'}</strong></div>
                  <div style={{ fontSize: '0.8rem', color: '#64748b' }}>
                    {p.mecanico_nombre ? `Mec: ${p.mecanico_nombre}` : (p.taller_codigo ? `Cod: ${p.taller_codigo}` : '—')}
                  </div>
                </td>
              )}
              <td>
                <div>Piezas: ${Number(p.subtotal_piezas || 0).toLocaleString()}</div>
                <div style={{ color: 'var(--color-texto-suave)', fontSize: '0.82rem' }}>
                  Mano de Obra: ${Number(p.subtotal_mano_obra || 0).toLocaleString()}
                </div>
                {p.items && p.items.length > 0 && (
                  <div style={{ fontSize: '0.75rem', color: '#0284c7', marginTop: '2px' }}>
                    <i className="fa-solid fa-layer-group"></i> {p.items.length} repuestos detallados
                  </div>
                )}
              </td>
              <td>{p.descuento_porcentaje ? `${p.descuento_porcentaje}% OFF` : '0%'}</td>
              <td>
                <strong style={{ fontSize: '1rem', color: '#0f172a' }}>
                  ${Number(p.total || 0).toLocaleString()}
                </strong>
              </td>
              <td>
                <span
                  className={`badge ${
                    p.estado === 'Aprobado'
                      ? 'badge--finalizado'
                      : p.estado === 'Rechazado'
                      ? 'badge--cancelado'
                      : 'badge--reparacion'
                  }`}
                >
                  {p.estado}
                </span>
              </td>
              <td>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <button
                    type="button"
                    className="btn btn--outline"
                    style={{ padding: '4px 8px', fontSize: '0.8rem' }}
                    onClick={() => onVerDetalle(p)}
                  >
                    <i className="fa-solid fa-eye"></i> Ver Desglose
                  </button>
                  {p.estado === 'Pendiente' && (
                    <div style={{ display: 'flex', gap: '4px' }}>
                      <button
                        type="button"
                        className="btn btn--primario"
                        style={{ padding: '4px 8px', fontSize: '0.8rem', backgroundColor: '#059669', flex: 1 }}
                        onClick={() => onResponder(p.id, 'Aprobado')}
                      >
                        Aprobar
                      </button>
                      <button
                        type="button"
                        className="btn btn--outline"
                        style={{ padding: '4px 8px', fontSize: '0.8rem', color: '#ef4444', borderColor: '#ef4444', flex: 1 }}
                        onClick={() => onResponder(p.id, 'Rechazado')}
                      >
                        Rechazar
                      </button>
                    </div>
                  )}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
