// src/pages/PresupuestosCliente.jsx
// Módulo de Presupuestos y Cotizaciones del Cliente con Desglose Detallado por Partes
import React, { useState, useEffect } from 'react';
import PanelLayout from '../components/PanelLayout';
import PageHeroBanner from '../components/PageHeroBanner';
import PresupuestosClienteTable from '../components/PresupuestosClienteTable';
import DetallePresupuestoModal from '../components/DetallePresupuestoModal';
import { getPresupuestos, actualizarPresupuesto } from '../services/presupuestosService';

export default function PresupuestosCliente() {
  const [presupuestos, setPresupuestos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [modalDetalle, setModalDetalle] = useState(false);
  const [presupuestoSeleccionado, setPresupuestoSeleccionado] = useState(null);

  useEffect(() => {
    void cargarPresupuestos();
  }, []);

  async function cargarPresupuestos() {
    setCargando(true);
    setError('');
    try {
      const data = await getPresupuestos();
      setPresupuestos(Array.isArray(data) ? data : (data?.data || []));
    } catch (err) {
      setError('Error al cargar presupuestos del cliente.');
    } finally {
      setCargando(false);
    }
  }

  async function handleResponderPresupuesto(id, nuevoEstado) {
    try {
      await actualizarPresupuesto(id, { estado: nuevoEstado });
      setPresupuestos(presupuestos.map(p => p.id === id ? { ...p, estado: nuevoEstado } : p));
      if (presupuestoSeleccionado && presupuestoSeleccionado.id === id) {
        setPresupuestoSeleccionado({ ...presupuestoSeleccionado, estado: nuevoEstado });
      }
      alert(`Has marcado la cotización como ${nuevoEstado}. El taller y el mecánico han sido notificados.`);
    } catch (err) {
      alert('Error al actualizar el estado de la cotización.');
    }
  }

  function verDetalle(p) {
    setPresupuestoSeleccionado(p);
    setModalDetalle(true);
  }

  return (
    <PanelLayout titulo="Presupuestos & Cotizaciones">
      {error && <div className="alerta alerta--error">{error}</div>}

      <PageHeroBanner
        gradient="linear-gradient(135deg, rgba(6, 78, 59, 0.92) 0%, rgba(15, 23, 42, 0.88) 100%)"
        backgroundImage="https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&w=1200&q=80"
        shadow="0 10px 25px rgba(5, 150, 105, 0.2)"
        badgeIcon="fa-solid fa-file-invoice-dollar"
        badgeText="Cotizaciones Transparentes por Partes"
        title="Presupuestos de tu Vehículo"
        description="Revisa el desglose detallado de repuestos y mano de obra emitido por el mecánico antes de autorizar el trabajo."
        stats={[{ value: presupuestos.length, label: 'Total Cotizaciones' }]}
      />

      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '10px' }}>
          <div>
            <h3 className="panel-section-title" style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
              <i className="fa-solid fa-file-invoice-dollar" style={{ color: '#059669' }}></i> Presupuestos y Cotizaciones Recibidas ({presupuestos.length})
            </h3>
            <p style={{ color: 'var(--color-texto-suave)', fontSize: '0.85rem', margin: '4px 0 0' }}>
              Consulta las cotizaciones con el listado de piezas, repuestos, valores unitarios y autoriza en un clic.
            </p>
          </div>
          <button className="btn btn--outline" onClick={cargarPresupuestos} title="Actualizar lista">
            <i className="fa-solid fa-rotate"></i> Actualizar
          </button>
        </div>

        {cargando ? (
          <div className="flex-center" style={{ padding: '40px' }}>
            <span className="spinner spinner--dark"></span>
          </div>
        ) : presupuestos.length === 0 ? (
          <div className="empty-state">
            <i className="fa-solid fa-file-circle-check"></i>
            <p>No tienes presupuestos pendientes ni cotizaciones activas en este momento.</p>
          </div>
        ) : (
          <PresupuestosClienteTable
            presupuestos={presupuestos}
            onVerDetalle={verDetalle}
            onResponder={handleResponderPresupuesto}
            mostrarTaller
          />
        )}
      </div>

      <DetallePresupuestoModal
        abierto={modalDetalle}
        presupuesto={presupuestoSeleccionado}
        onClose={() => setModalDetalle(false)}
        onResponder={handleResponderPresupuesto}
      />
    </PanelLayout>
  );
}
