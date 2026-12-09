// src/pages/ServiciosCliente.jsx
// Módulo de Estado de Servicios & Calificación del Cliente
import React, { useState, useEffect } from 'react';
import PanelLayout from '../components/PanelLayout';
import Modal from '../components/Modal';
import PageHeroBanner from '../components/PageHeroBanner';
import { getOrdenes, actualizarOrden } from '../services/ordenesService';

function badgeEstado(estado) {
  const mapa = {
    'Recibido': 'badge--recibido',
    'En Diagnóstico': 'badge--diagnostico',
    'En Reparación': 'badge--reparacion',
    'Servicio Finalizado': 'badge--finalizado',
    'Cancelado': 'badge--cancelado',
  };
  return mapa[estado] || 'badge--recibido';
}

export default function ServiciosCliente() {
  const [ordenes, setOrdenes] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [modalCalificacion, setModalCalificacion] = useState(false);
  const [ordenCalificar, setOrdenCalificar] = useState(null);
  const [estrellas, setEstrellas] = useState(5);
  const [comentario, setComentario] = useState('');

  useEffect(() => {
    void cargarOrdenes();
  }, []);

  async function cargarOrdenes() {
    setCargando(true);
    setError('');
    try {
      const data = await getOrdenes();
      setOrdenes(Array.isArray(data) ? data : (data?.data || []));
    } catch (err) {
      setError('Error al cargar los servicios de tu vehículo.');
    } finally {
      setCargando(false);
    }
  }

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
      alert(`¡Gracias por tu calificación de ${estrellas} estrellas! Tu feedback ha sido guardado exitosamente en el sistema.`);
      setModalCalificacion(false);
      await cargarOrdenes();
    } catch (err) {
      alert('Error al registrar calificación');
    }
  }

  return (
    <PanelLayout titulo="Estado de Servicios & Calificación">
      {error && <div className="alerta alerta--error">{error}</div>}

      <PageHeroBanner
        gradient="linear-gradient(135deg, rgba(30, 58, 138, 0.92) 0%, rgba(15, 23, 42, 0.88) 100%)"
        backgroundImage="https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?auto=format&fit=crop&w=1200&q=80"
        shadow="0 10px 25px rgba(30, 58, 138, 0.25)"
        badgeIcon="fa-solid fa-wrench"
        badgeText="Bahías de Servicio en Vivo"
        title="Historial Técnico & Seguimiento"
        description="Consulta el estado de cada orden, visualiza el diagnóstico de los mecánicos y califica tu experiencia."
        stats={[{ value: ordenes.length, label: 'Servicios Totales' }]}
      />

      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '10px' }}>
          <div>
            <h3 className="panel-section-title" style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
              <i className="fa-solid fa-wrench" style={{ color: '#F59E0B' }}></i> Estado de mis Servicios & Calificación ({ordenes.length})
            </h3>
            <p style={{ color: 'var(--color-texto-suave)', fontSize: '0.85rem', margin: '4px 0 0' }}>
              Sigue el progreso en tiempo real de tus reparaciones y califica la calidad de la atención de nuestro equipo técnico.
            </p>
          </div>
          <button className="btn btn--outline" onClick={cargarOrdenes} title="Actualizar lista">
            <i className="fa-solid fa-rotate"></i> Actualizar
          </button>
        </div>

        {cargando ? (
          <div className="flex-center" style={{ padding: '40px' }}>
            <span className="spinner spinner--dark"></span>
          </div>
        ) : ordenes.length === 0 ? (
          <div className="empty-state">
            <i className="fa-solid fa-clipboard-check"></i>
            <p>No tienes órdenes de servicio activas en este momento.</p>
          </div>
        ) : (
          <div className="tabla-wrapper">
            <table className="tabla">
              <thead>
                <tr>
                  <th>N° ORDEN</th>
                  <th>ESTADO</th>
                  <th>PROBLEMA / DIAGNÓSTICO</th>
                  <th>CALIFICAR SERVICIO</th>
                </tr>
              </thead>
              <tbody>
                {ordenes.map((o) => (
                  <tr key={o.id}>
                    <td><strong>{o.numero_orden}</strong></td>
                    <td>
                      <span className={`badge ${badgeEstado(o.estado)}`}>
                        {o.estado}
                      </span>
                    </td>
                    <td>
                      <div><strong>Problema:</strong> {o.descripcion_problema || 'Mantenimiento preventivo'}</div>
                      {o.diagnostico_tecnico && (
                        <div style={{ color: '#0369a1', fontSize: '0.85rem', marginTop: '2px' }}>
                          <strong>Diagnóstico:</strong> {o.diagnostico_tecnico}
                        </div>
                      )}
                    </td>
                    <td>
                      <button
                        className="btn btn--outline"
                        style={{ padding: '6px 12px', fontSize: '0.85rem', color: '#0284c7', borderColor: '#0284c7' }}
                        onClick={() => abrirCalificacion(o)}
                        title="Calificar la atención recibida"
                      >
                        ⭐ Calificar (1-5 Estrellas)
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal Calificación */}
      {modalCalificacion && ordenCalificar && (
        <Modal titulo={`Calificar Servicio - ${ordenCalificar.numero_orden}`} onClose={() => setModalCalificacion(false)}>
          <form onSubmit={handleEnviarCalificacion}>
            <div className="form-group">
              <label htmlFor="serv-cli-estrellas">Puntuación del Servicio (1 a 5 Estrellas)</label>
              <select id="serv-cli-estrellas" value={estrellas} onChange={(e) => setEstrellas(Number.parseInt(e.target.value))} className="form-input">
                <option value="5">⭐⭐⭐⭐⭐ 5 Estrellas (Excelente)</option>
                <option value="4">⭐⭐⭐⭐ 4 Estrellas (Muy Bueno)</option>
                <option value="3">⭐⭐⭐ 3 Estrellas (Aceptable)</option>
                <option value="2">⭐⭐ 2 Estrellas (Regular)</option>
                <option value="1">⭐ 1 Estrella (Deficiente)</option>
              </select>
            </div>
            <div className="form-group">
              <label htmlFor="serv-cli-comentario">Comentarios sobre el trabajo realizado</label>
              <textarea
                id="serv-cli-comentario"
                rows="3"
                className="form-input"
                placeholder="Escribe tu opinión sobre el tiempo de entrega, atención y calidad..."
                value={comentario}
                onChange={(e) => setComentario(e.target.value)}
              />
            </div>
            <div className="modal__footer">
              <button type="button" className="btn btn--outline" onClick={() => setModalCalificacion(false)}>Cancelar</button>
              <button type="submit" className="btn btn--primario">Guardar Calificación</button>
            </div>
          </form>
        </Modal>
      )}
    </PanelLayout>
  );
}
