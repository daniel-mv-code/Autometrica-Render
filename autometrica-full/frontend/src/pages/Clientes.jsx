// src/pages/Clientes.jsx
// Módulo de Gestión y Consulta de Clientes del Taller
import React, { useState, useEffect } from 'react';
import PanelLayout from '../components/PanelLayout';
import PageHeroBanner from '../components/PageHeroBanner';
import { descargarCSV } from '../utils/exportadores';
import { getUsuarios } from '../services/usuariosService';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

export default function Clientes() {
  const [clientes, setClientes] = useState([]);
  const [busqueda, setBusqueda] = useState('');
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    void cargarClientes();
  }, []);

  async function cargarClientes() {
    setCargando(true);
    setError('');
    try {
      // Obtenemos los usuarios con rol cliente directamente de la base de datos
      const data = await getUsuarios({ rol: 'cliente' });
      setClientes(Array.isArray(data) ? data : (data?.data || []));
    } catch (err) {
      setError(err.message || 'Error al cargar los clientes.');
    } finally {
      setCargando(false);
    }
  }

  const clientesFiltrados = clientes.filter((c) =>
    c.nombre_completo?.toLowerCase().includes(busqueda.toLowerCase()) ||
    c.correo?.toLowerCase().includes(busqueda.toLowerCase()) ||
    (c.telefono && c.telefono.includes(busqueda))
  );

  const handleExportarPDF = () => {
    if (clientesFiltrados.length === 0) {
      alert('No hay clientes para exportar a PDF.');
      return;
    }
    const doc = new jsPDF();

    // Header decorativo
    doc.setFillColor(15, 23, 42); // #0f172a
    doc.rect(0, 0, 210, 28, 'F');

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(16);
    doc.setFont('helvetica', 'bold');
    doc.text('AutoMétrica - Directorio de Clientes Registrados', 14, 14);

    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.text(`Fecha de emisión: ${new Date().toLocaleDateString('es-CO')} | Total Clientes: ${clientesFiltrados.length}`, 14, 22);

    const tablaCuerpo = clientesFiltrados.map(c => [
      `#${c.id}`,
      c.nombre_completo || '—',
      c.correo || '—',
      c.telefono || '—',
      c.fecha_registro ? new Date(c.fecha_registro).toLocaleDateString('es-CO') : '—',
      c.activo ? 'Activo' : 'Inactivo'
    ]);

    autoTable(doc, {
      startY: 36,
      head: [['ID', 'Nombre Completo', 'Correo Electrónico', 'Teléfono', 'Fecha Registro', 'Estado']],
      body: tablaCuerpo,
      theme: 'grid',
      headStyles: { fillColor: [30, 58, 138] },
      styles: { fontSize: 8.5 },
    });

    doc.save(`Directorio_Clientes_${new Date().toISOString().slice(0, 10)}.pdf`);
  };

  const handleExportarCSV = () => {
    if (clientesFiltrados.length === 0) {
      alert('No hay clientes para exportar.');
      return;
    }
    const encabezados = ['ID', 'Nombre_Completo', 'Correo', 'Telefono', 'Fecha_Registro', 'Estado'];
    const filas = clientesFiltrados.map(c => [
      c.id,
      `"${c.nombre_completo || ''}"`,
      `"${c.correo || ''}"`,
      `"${c.telefono || ''}"`,
      `"${c.fecha_registro ? new Date(c.fecha_registro).toLocaleDateString('es-CO') : ''}"`,
      c.activo ? 'Activo' : 'Inactivo'
    ]);
    descargarCSV(encabezados, filas, 'directorio_clientes');
  };

  return (
    <PanelLayout titulo="Gestión de Clientes">
      {error && <div className="alerta alerta--error">{error}</div>}

      <PageHeroBanner
        gradient="linear-gradient(135deg, rgba(15, 23, 42, 0.92) 0%, rgba(30, 58, 138, 0.88) 100%)"
        backgroundImage="https://images.unsplash.com/photo-1560958089-b8a1929cea89?auto=format&fit=crop&w=1200&q=80"
        shadow="0 10px 25px rgba(30, 58, 138, 0.25)"
        badgeIcon="fa-solid fa-users"
        badgeText="CRM & Fidelización"
        title="Directorio de Clientes AutoMétrica"
        description="Centraliza los datos de contacto, historial de vehículos y comunicaciones directas con los clientes del taller."
        stats={[{ value: clientes.length, label: 'Clientes Totales' }]}
      />

      <div className="card">
        {/* Barra superior de herramientas y búsqueda */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', gap: '12px', flexWrap: 'wrap' }}>
          <div>
            <h3 className="panel-section-title" style={{ margin: 0 }}>
              <i className="fa-solid fa-users" style={{ color: 'var(--color-primario)' }}></i> Directorio de Clientes ({clientesFiltrados.length})
            </h3>
            <p style={{ color: 'var(--color-texto-suave)', fontSize: '0.85rem', margin: '4px 0 0' }}>
              Los clientes se registran automáticamente en el sistema al crear su cuenta en la plataforma.
            </p>
          </div>
          <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
            <input
              type="text"
              className="form-input"
              style={{ minWidth: '240px' }}
              placeholder="Buscar por nombre, correo o teléfono..."
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
            />
            <button
              className="btn btn--primario"
              onClick={handleExportarPDF}
              style={{ backgroundColor: '#dc2626', borderColor: '#dc2626' }}
              title="Descargar lista en PDF"
            >
              <i className="fa-solid fa-file-pdf"></i> Exportar PDF
            </button>
            <button className="btn btn--outline" onClick={handleExportarCSV} title="Descargar lista en CSV">
              <i className="fa-solid fa-file-csv"></i> Exportar CSV
            </button>
            <button className="btn btn--outline" onClick={cargarClientes} title="Actualizar lista">
              <i className="fa-solid fa-rotate"></i>
            </button>
          </div>
        </div>

        {/* Tabla de Clientes */}
        {cargando ? (
          <div className="flex-center" style={{ padding: '40px' }}>
            <span className="spinner spinner--dark"></span>
          </div>
        ) : clientesFiltrados.length === 0 ? (
          <div className="empty-state">
            <i className="fa-solid fa-users-slash"></i>
            <p>No se encontraron clientes registrados con ese criterio de búsqueda.</p>
          </div>
        ) : (
          <div className="tabla-wrapper">
            <table className="tabla">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Nombre Completo</th>
                  <th>Correo Electrónico</th>
                  <th>Teléfono</th>
                  <th>Fecha Registro</th>
                  <th>Estado</th>
                </tr>
              </thead>
              <tbody>
                {clientesFiltrados.map((c) => (
                  <tr key={c.id}>
                    <td><code>#{c.id}</code></td>
                    <td><strong>{c.nombre_completo}</strong></td>
                    <td>{c.correo}</td>
                    <td>{c.telefono || '—'}</td>
                    <td>{c.fecha_registro ? new Date(c.fecha_registro).toLocaleDateString('es-CO') : '—'}</td>
                    <td>
                      <span className={`badge ${c.activo ? 'badge--finalizado' : 'badge--cancelado'}`}>
                        {c.activo ? 'Activo' : 'Inactivo'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </PanelLayout>
  );
}
