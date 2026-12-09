// src/pages/PortalCliente.jsx
import React, { useState, useEffect } from 'react';
import SidebarCliente from '../components/SidebarCliente';
import Modal from '../components/Modal';
import PageHeroBanner from '../components/PageHeroBanner';
import PresupuestosClienteTable from '../components/PresupuestosClienteTable';
import DetallePresupuestoModal from '../components/DetallePresupuestoModal';
import { getVehiculos, crearVehiculo } from '../services/vehiculosService';
import { getOrdenes, actualizarOrden } from '../services/ordenesService';
import { getPresupuestos, actualizarPresupuesto } from '../services/presupuestosService';
import { useAuth } from '../context/AuthContext';
import './GestionVehiculos.css';

const currentYear = new Date().getFullYear();

export default function PortalCliente() {
  const { usuario } = useAuth();
  const [vehiculos, setVehiculos] = useState([]);
  const [ordenes, setOrdenes] = useState([]);
  const [presupuestos, setPresupuestos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [modalAbierto, setModalAbierto] = useState(false);
  const [modalCalificacion, setModalCalificacion] = useState(false);
  const [ordenCalificar, setOrdenCalificar] = useState(null);
  const [modalDetallePresupuesto, setModalDetallePresupuesto] = useState(false);
  const [presupuestoSeleccionado, setPresupuestoSeleccionado] = useState(null);

  const [estrellas, setEstrellas] = useState(5);
  const [comentario, setComentario] = useState('');

  const [nuevoVehiculo, setNuevoVehiculo] = useState({
    placa: '',
    marca: '',
    modelo: '',
    anio: currentYear,
    color: 'Gris',
    tipo: 'carro',
    kilometraje_actual: 0,
    cliente_id: usuario?.id || 1,
  });

  useEffect(() => {
    void cargarDatosCliente();
  }, []);

  async function cargarDatosCliente() {
    setCargando(true);
    try {
      const [dataVeh, dataOrd, dataPres] = await Promise.all([
        getVehiculos(),
        getOrdenes(),
        getPresupuestos(),
      ]);

      const listaVehs = Array.isArray(dataVeh) ? dataVeh : (dataVeh?.data || []);
      const listaOrds = Array.isArray(dataOrd) ? dataOrd : (dataOrd?.data || []);
      const listaPres = Array.isArray(dataPres) ? dataPres : (dataPres?.data || []);

      setVehiculos(listaVehs);
      setOrdenes(listaOrds);
      setPresupuestos(listaPres);
    } catch (err) {
      console.warn('Error al cargar datos del portal:', err);
    } finally {
      setCargando(false);
    }
  }

  async function handleGuardarVehiculo(e) {
    e.preventDefault();
    if (!nuevoVehiculo.placa.trim() || !nuevoVehiculo.marca.trim() || !nuevoVehiculo.modelo.trim() || !nuevoVehiculo.anio) {
      alert('Por favor completa todos los campos obligatorios: Placa, Marca, Modelo y Año.');
      return;
    }
    try {
      await crearVehiculo({
        ...nuevoVehiculo,
        placa: nuevoVehiculo.placa.trim().toUpperCase(),
        marca: nuevoVehiculo.marca.trim(),
        modelo: nuevoVehiculo.modelo.trim(),
        anio: Number.parseInt(nuevoVehiculo.anio),
        cliente_id: usuario?.cliente_id || usuario?.id || 1,
      });
      alert('¡Vehículo registrado con éxito en tu Garaje Digital!');
      setModalAbierto(false);
      setNuevoVehiculo({
        placa: '',
        marca: '',
        modelo: '',
        anio: currentYear,
        color: 'Gris',
        tipo: 'carro',
        kilometraje_actual: 0,
        cliente_id: usuario?.id || 1,
      });
      await cargarDatosCliente();
    } catch (err) {
      alert('Error al guardar vehículo: ' + (err.response?.data?.detail || err.message || 'Verifica los datos'));
    }
  }

  // Aprobar / Rechazar Presupuesto
  async function handleResponderPresupuesto(id, nuevoEstado) {
    try {
      await actualizarPresupuesto(id, { estado: nuevoEstado });
      alert(`Has marcado la cotización como ${nuevoEstado}. El taller y el mecánico han sido notificados.`);
      if (presupuestoSeleccionado && presupuestoSeleccionado.id === id) {
        setPresupuestoSeleccionado({ ...presupuestoSeleccionado, estado: nuevoEstado });
      }
      await cargarDatosCliente();
    } catch (err) {
      alert('Error al actualizar el presupuesto');
    }
  }

  function verDetallePresupuesto(p) {
    setPresupuestoSeleccionado(p);
    setModalDetallePresupuesto(true);
  }

  // Enviar Calificación
  function abrirCalificacion(ord) {
    setOrdenCalificar(ord);
    setEstrellas(5);
    setComentario('');
    setModalCalificacion(true);
  }

  async function handleEnviarCalificacion(e) {
    e.preventDefault();
    if (!ordenCalificar) return;
    try {
      await actualizarOrden(ordenCalificar.id, {
        calificacion: estrellas,
        comentario_cliente: comentario,
      });
      alert(`¡Gracias por tu calificación de ${estrellas} estrellas! Tu retroalimentación fue guardada exitosamente.`);
      setModalCalificacion(false);
      await cargarDatosCliente();
    } catch (err) {
      alert('Error al registrar calificación');
    }
  }

  return (
    <div className="panel-layout">
      <SidebarCliente />

      <div className="panel-layout__content">
        <header className="panel-layout__topbar">
          <span className="panel-layout__topbar-title">Portal del Cliente</span>
          <div className="panel-layout__topbar-right">
            <i className="fa-solid fa-circle-user"></i>
            {usuario?.nombre_completo || 'Cliente'}
          </div>
        </header>

        <main className="panel-layout__main">
          <PageHeroBanner
            gradient="linear-gradient(135deg, rgba(7, 26, 61, 0.92) 0%, rgba(0, 150, 245, 0.88) 100%)"
            backgroundImage="https://images.unsplash.com/photo-1549399542-7e3f8b79c341?auto=format&fit=crop&w=1000&q=80"
            shadow="0 10px 25px rgba(0, 150, 245, 0.2)"
            badgeIcon="fa-solid fa-car-side"
            badgeText="Tu Garaje Digital AutoMétrica"
            title={`¡Hola, ${usuario?.nombre_completo || 'Bienvenido'}!`}
            description="Monitorea el avance de tus vehículos, revisa las cotizaciones de repuestos emitidas por los mecánicos y autoriza con 1 clic."
            stats={[
              { value: vehiculos.length, label: 'Vehículos' },
              { value: presupuestos.length, label: 'Cotizaciones' },
            ]}
          />

          {/* Presupuestos Pendientes de Aprobación */}
          <div className="card" style={{ marginBottom: '24px' }} id="presupuestos">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '10px' }}>
              <div>
                <h3 className="panel-section-title" style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <i className="fa-solid fa-file-invoice-dollar" style={{ color: '#059669' }}></i> Cotizaciones y Presupuestos por Partes ({presupuestos.length})
                </h3>
                <p style={{ color: 'var(--color-texto-suave)', fontSize: '0.85rem', margin: '4px 0 0' }}>
                  Desglose exacto de piezas, repuestos y mano de obra propuestos por el mecánico para tu vehículo.
                </p>
              </div>
            </div>

            {presupuestos.length === 0 ? (
              <p style={{ color: '#64748b' }}>No tienes presupuestos pendientes ni cotizaciones activas en este momento.</p>
            ) : (
              <PresupuestosClienteTable
                presupuestos={presupuestos}
                onVerDetalle={verDetallePresupuesto}
                onResponder={handleResponderPresupuesto}
              />
            )}
          </div>

          {cargando ? (
            <div className="flex-center" style={{ padding: '40px' }}>
              <span className="spinner spinner--dark"></span>
            </div>
          ) : (
            <>
              {/* Sección Mis Vehículos */}
              <div className="card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '10px' }}>
                  <h3 className="panel-section-title" style={{ margin: 0 }}>
                    <i className="fa-solid fa-car" style={{ color: 'var(--color-primario)' }}></i> Mis Vehículos Registrados ({vehiculos.length})
                  </h3>
                  <button className="btn btn--primario" onClick={() => setModalAbierto(true)}>
                    <i className="fa-solid fa-plus"></i> Registrar Vehículo
                  </button>
                </div>

                {vehiculos.length === 0 ? (
                  <div className="empty-state" style={{ padding: '30px' }}>
                    <i className="fa-solid fa-car-side" style={{ fontSize: '2rem', color: '#94a3b8', marginBottom: '8px' }}></i>
                    <p>No tienes vehículos registrados en tu garaje digital.</p>
                    <button className="btn btn--primario" style={{ marginTop: '8px' }} onClick={() => setModalAbierto(true)}>
                      Registrar mi vehículo
                    </button>
                  </div>
                ) : (
                  <div className="tabla-wrapper">
                    <table className="tabla">
                      <thead>
                        <tr>
                          <th>Placa</th>
                          <th>Tipo</th>
                          <th>Marca</th>
                          <th>Modelo</th>
                          <th>Año</th>
                          <th>Color</th>
                          <th>Kilometraje</th>
                        </tr>
                      </thead>
                      <tbody>
                        {vehiculos.map((v) => (
                          <tr key={v.id || v.placa}>
                            <td><strong>{v.placa}</strong></td>
                            <td>
                              <i className={v.tipo === 'moto' ? 'fa-solid fa-motorcycle' : 'fa-solid fa-car'} style={{ marginRight: '6px' }}></i>
                              {v.tipo === 'moto' ? 'Moto' : 'Carro'}
                            </td>
                            <td><strong>{v.marca || '—'}</strong></td>
                            <td><strong>{v.modelo || '—'}</strong></td>
                            <td><span className="badge badge--recibido">{v.anio || '—'}</span></td>
                            <td>{v.color || '—'}</td>
                            <td>{v.kilometraje_actual ? `${Number(v.kilometraje_actual).toLocaleString()} KM` : '0 KM'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Sección Estado de Reparación & Feedback */}
              <div className="card" style={{ marginTop: '24px' }} id="servicios">
                <h3 className="panel-section-title">
                  <i className="fa-solid fa-wrench" style={{ color: '#F59E0B' }}></i> Estado de mis Servicios & Calificación
                </h3>

                {ordenes.length === 0 ? (
                  <p style={{ color: '#64748b' }}>No tienes órdenes de servicio activas en este momento.</p>
                ) : (
                  <div className="tabla-wrapper">
                    <table className="tabla">
                      <thead>
                        <tr>
                          <th>N° Orden</th>
                          <th>Estado</th>
                          <th>Problema / Diagnóstico</th>
                          <th>Fotos del Vehículo (RF19)</th>
                          <th>Calificar Servicio</th>
                        </tr>
                      </thead>
                      <tbody>
                        {ordenes.map((o) => {
                          const fotos = o.fotos_urls ? o.fotos_urls.split(',').filter(Boolean) : [];
                          return (
                            <tr key={o.id || o.numero_orden}>
                              <td><strong>{o.numero_orden}</strong></td>
                              <td><span className="badge badge--reparacion">{o.estado}</span></td>
                              <td>{o.descripcion_problema || o.diagnostico_tecnico || 'Mantenimiento de rutina'}</td>
                              <td>
                                {fotos.length === 0 ? (
                                  <span style={{ fontSize: '0.8rem', color: '#94a3b8' }}>Sin fotos adjuntas</span>
                                ) : (
                                  <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                                    {fotos.slice(0, 3).map((f, i) => (
                                      <a key={i} href={f.startsWith("/uploads/") ? `${import.meta.env.VITE_API_URL || ""}${f}` : f} target="_blank" rel="noreferrer" title={`Ver foto ${i + 1}`}>
                                        <img
                                          src={f.startsWith("/uploads/") ? `${import.meta.env.VITE_API_URL || ""}${f}` : f}
                                          alt={`Foto ${i + 1}`}
                                          style={{ width: '38px', height: '38px', borderRadius: '6px', objectFit: 'cover', border: '1px solid #cbd5e1' }}
                                          onError={(e) => { e.target.onerror = null; e.target.src = 'https://placehold.co/50?text=IMG'; }}
                                        />
                                      </a>
                                    ))}
                                    {fotos.length > 3 && (
                                      <span style={{ fontSize: '0.75rem', color: '#64748b' }}>+{fotos.length - 3}</span>
                                    )}
                                  </div>
                                )}
                              </td>
                              <td>
                                <button className="btn btn--outline" style={{ padding: '4px 10px', fontSize: '0.8rem' }} onClick={() => abrirCalificacion(o)}>
                                  ⭐ Calificar (1-5 Estrellas)
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>

                    </table>
                  </div>
                )}
              </div>
            </>
          )}
        </main>
      </div>

      {/* Modal Registrar Nuevo Vehículo */}
      {modalAbierto && (
        <Modal titulo="Registrar Mi Vehículo" onClose={() => setModalAbierto(false)}>
          <div className="form-aviso-obligatorio">
            <span className="campo-obligatorio-asterisco">*</span> Los campos marcados con asterisco son obligatorios.
          </div>
          <form onSubmit={handleGuardarVehiculo}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
              <div className="form-group">
                <label htmlFor="portal-veh-placa">
                  Placa del Vehículo <span className="campo-obligatorio-asterisco">*</span>
                </label>
                <input
                  id="portal-veh-placa"
                  type="text"
                  className="form-input"
                  required
                  placeholder="Ej: XYZ-987"
                  value={nuevoVehiculo.placa}
                  onChange={(e) => setNuevoVehiculo({ ...nuevoVehiculo, placa: e.target.value.toUpperCase() })}
                />
              </div>

              <div className="form-group">
                <label htmlFor="portal-veh-tipo">
                  Tipo <span className="campo-obligatorio-asterisco">*</span>
                </label>
                <select
                  id="portal-veh-tipo"
                  className="form-input"
                  value={nuevoVehiculo.tipo}
                  onChange={(e) => setNuevoVehiculo({ ...nuevoVehiculo, tipo: e.target.value })}
                >
                  <option value="carro">Carro / Automóvil</option>
                  <option value="moto">Motocicleta</option>
                </select>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
              <div className="form-group">
                <label htmlFor="portal-veh-marca">
                  Marca <span className="campo-obligatorio-asterisco">*</span>
                </label>
                <input
                  id="portal-veh-marca"
                  type="text"
                  className="form-input"
                  required
                  placeholder="Ej: Chevrolet, Mazda, Toyota..."
                  value={nuevoVehiculo.marca}
                  onChange={(e) => setNuevoVehiculo({ ...nuevoVehiculo, marca: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label htmlFor="portal-veh-modelo">
                  Modelo <span className="campo-obligatorio-asterisco">*</span>
                </label>
                <input
                  id="portal-veh-modelo"
                  type="text"
                  className="form-input"
                  required
                  placeholder="Ej: Onix, CX-30, Corolla..."
                  value={nuevoVehiculo.modelo}
                  onChange={(e) => setNuevoVehiculo({ ...nuevoVehiculo, modelo: e.target.value })}
                />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '14px' }}>
              <div className="form-group">
                <label htmlFor="portal-veh-anio">
                  Año <span className="campo-obligatorio-asterisco">*</span>
                </label>
                <input
                  id="portal-veh-anio"
                  type="number"
                  className="form-input"
                  required
                  min="1950"
                  max={currentYear + 2}
                  value={nuevoVehiculo.anio}
                  onChange={(e) => setNuevoVehiculo({ ...nuevoVehiculo, anio: Number.parseInt(e.target.value) || currentYear })}
                />
              </div>

              <div className="form-group">
                <label htmlFor="portal-veh-color">Color</label>
                <input
                  id="portal-veh-color"
                  type="text"
                  className="form-input"
                  placeholder="Ej: Blanco, Gris..."
                  value={nuevoVehiculo.color}
                  onChange={(e) => setNuevoVehiculo({ ...nuevoVehiculo, color: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label htmlFor="portal-veh-km">Kilometraje Actual</label>
                <input
                  id="portal-veh-km"
                  type="number"
                  className="form-input"
                  min="0"
                  value={nuevoVehiculo.kilometraje_actual}
                  onChange={(e) => setNuevoVehiculo({ ...nuevoVehiculo, kilometraje_actual: Number.parseInt(e.target.value) || 0 })}
                />
              </div>
            </div>

            <div className="modal__footer">
              <button type="button" className="btn btn--outline" onClick={() => setModalAbierto(false)}>Cancelar</button>
              <button type="submit" className="btn btn--primario">Registrar Vehículo</button>
            </div>
          </form>
        </Modal>
      )}

      <DetallePresupuestoModal
        abierto={modalDetallePresupuesto}
        presupuesto={presupuestoSeleccionado}
        onClose={() => setModalDetallePresupuesto(false)}
        onResponder={handleResponderPresupuesto}
      />

      {/* Modal Encuesta de Calificación */}
      {modalCalificacion && ordenCalificar && (
        <Modal titulo={`Calificar Servicio - ${ordenCalificar.numero_orden}`} onClose={() => setModalCalificacion(false)}>
          <div className="form-aviso-obligatorio">
            <span className="campo-obligatorio-asterisco">*</span> Los campos marcados con asterisco son obligatorios.
          </div>
          <form onSubmit={handleEnviarCalificacion}>
            <div className="form-group">
              <label htmlFor="portal-calif-estrellas">
                Puntuación del Servicio (1 a 5 Estrellas) <span className="campo-obligatorio-asterisco">*</span>
              </label>
              <select id="portal-calif-estrellas" value={estrellas} onChange={(e) => setEstrellas(Number.parseInt(e.target.value))} className="form-input">
                <option value="5">⭐⭐⭐⭐⭐ 5 Estrellas (Excelente)</option>
                <option value="4">⭐⭐⭐⭐ 4 Estrellas (Muy Bueno)</option>
                <option value="3">⭐⭐⭐ 3 Estrellas (Aceptable)</option>
                <option value="2">⭐⭐ 2 Estrellas (Regular)</option>
                <option value="1">⭐ 1 Estrella (Deficiente)</option>
              </select>
            </div>
            <div className="form-group">
              <label htmlFor="portal-calif-comentario">Comentario o Retroalimentación (opcional)</label>
              <textarea
                id="portal-calif-comentario"
                rows="3"
                className="form-input"
                placeholder="Escribe tus comentarios sobre la atención recibida..."
                value={comentario}
                onChange={(e) => setComentario(e.target.value)}
              />
            </div>
            <div className="modal__footer">
              <button type="button" className="btn btn--outline" onClick={() => setModalCalificacion(false)}>Cancelar</button>
              <button type="submit" className="btn btn--primario">Enviar Encuesta</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
