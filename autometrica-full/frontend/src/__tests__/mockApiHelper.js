import { vi } from "vitest";
import api from "../services/api";

export const sampleData = {
  cliente: { id: 1, usuario_id: 2, nombre_completo: "Carlos Perez", correo: "cli@test.com", telefono: "3001112233", cedula: "123", es_vip: true },
  vehiculo: { id: 1, cliente_id: 1, placa: "ABC123", tipo: "carro", marca: "Mazda", modelo: "CX-30", anio: 2023, color: "Rojo", kilometraje_actual: 12000 },
  orden: {
    id: 1,
    taller_id: 1,
    vehiculo_id: 1,
    cliente_id: 1,
    mecanico_id: 1,
    tipo_reparacion_id: 1,
    numero_orden: "ORD-001",
    estado: "En Reparación",
    descripcion_problema: "Frenos",
    diagnostico_tecnico: "Cambio pastillas",
    costo_estimado: 200000,
    costo_final: 220000,
    es_urgente: true,
    fecha_ingreso: "2026-12-01",
    tiempo_total_minutos: 45,
    garantia_dias: 30,
    repuestos: [{ id: 1, nombre_pieza: "Pastillas", cantidad: 2, precio_unitario: 50000 }],
    fotos_urls: "/uploads/foto.jpg",
  },
  presupuesto: {
    id: 1,
    orden_id: 1,
    vehiculo_id: 1,
    vehiculo_placa: "ABC123",
    vehiculo_marca: "Mazda",
    vehiculo_modelo: "CX-30",
    vehiculo_anio: 2023,
    taller_nombre: "Taller Central",
    taller_codigo: "TLR-001",
    mecanico_nombre: "Pedro",
    cliente_nombre: "Carlos Perez",
    subtotal_piezas: 90000,
    subtotal_mano_obra: 50000,
    descuento_porcentaje: 10,
    total: 126000,
    estado: "Pendiente",
    items: [{ nombre_pieza: "Filtro", cantidad: 2, precio_unitario: 45000 }],
  },
  cita: { id: 1, taller_id: 1, cliente_id: 1, vehiculo_id: 1, fecha_cita: "2026-12-10", hora_cita: "09:30 AM", motivo: "Mantenimiento", estado: "Pendiente", notas: "Revision" },
  factura: { id: 1, orden_id: 1, numero_factura: "FAC-001", subtotal: 100000, iva_monto: 19000, total_pagar: 119000, monto_abonado: 50000, estado: "Abonada", fecha_emision: "2026-12-02" },
  inventario: { id: 1, taller_id: 1, codigo: "FIL-01", nombre: "Filtro Aceite", categoria: "Filtros", cantidad_stock: 4, stock_minimo: 5, precio_compra: 20000, precio_venta: 45000 },
  proveedor: { id: 1, taller_id: 1, nombre: "Repuestos SAS", nit: "800123", contacto: "Juan", telefono: "3110000000", correo: "rep@test.com", categoria_productos: "Motor" },
  usuarios: [
    { id: 1, taller_id: 1, nombre_completo: "Ana Admin", correo: "ana@test.com", rol: "admin", telefono: "300", activo: true },
    { id: 2, taller_id: 1, nombre_completo: "Carlos Perez", correo: "cli@test.com", rol: "cliente", telefono: "301", activo: true },
    { id: 3, taller_id: 1, nombre_completo: "Pedro Mecanico", correo: "mec@test.com", rol: "mecanico", telefono: "302", activo: true },
  ],
  mecanico: { id: 1, usuario_id: 3, taller_id: 1, especialidad: "Frenos", activo: true, nombre_completo: "Pedro Mecanico" },
  tipoReparacion: { id: 1, taller_id: 1, mecanico_id: 1, nombre: "Afinación", precio_base: 120000, tiempo_estimado_min: 60 },
  historial: { id: 1, orden_id: 1, estado_anterior: "Recibido", estado_nuevo: "En Diagnóstico", observacion: "Ok", fecha_cambio: "2026-12-02" },
  reporte: { id: 1, taller_id: 1, anio: 2026, mes: 12, total_ingresos: 500000, total_ordenes: 4 },
  audit: { id: 1, taller_id: 1, usuario_id: 1, accion: "LOGIN", entidad: "Usuario", detalle: "Acceso OK", fecha_creacion: "2026-12-04T10:00:00" },
  taller: { id: 1, nombre: "Taller Central", codigo_unico: "TLR-001", ciudad: "Bogotá" },
};

export function setupApiMocks() {
  const ordenFinalizada = {
    ...sampleData.orden,
    id: 2,
    numero_orden: "ORD-002",
    estado: "Servicio Finalizado",
    calificacion: 5,
    comentario_cliente: "Excelente servicio",
    fecha_finalizacion: "2026-12-03",
  };
  const citaConfirmada = { ...sampleData.cita, id: 2, estado: "Confirmada" };
  const citaCancelada = { ...sampleData.cita, id: 3, estado: "Cancelada" };

  vi.spyOn(api, "get").mockImplementation(async (url) => {
    if (url.includes("/clientes/usuario/")) return { data: sampleData.cliente };
    if (url.startsWith("/clientes")) return { data: [sampleData.cliente] };
    if (url.startsWith("/vehiculos")) return { data: [sampleData.vehiculo] };
    if (url.startsWith("/ordenes")) return { data: [sampleData.orden, ordenFinalizada] };
    if (url.startsWith("/presupuestos")) return { data: [sampleData.presupuesto] };
    if (url.startsWith("/citas")) return { data: [sampleData.cita, citaConfirmada, citaCancelada] };
    if (url.includes("/pagos")) return { data: [{ id: 1, monto_pagado: 50000, metodo_pago: "Efectivo", fecha_pago: "2026-12-02" }] };
    if (url.startsWith("/facturas")) return { data: [sampleData.factura] };
    if (url.startsWith("/inventario")) return { data: [sampleData.inventario] };
    if (url.startsWith("/proveedores")) return { data: [sampleData.proveedor] };
    if (url.startsWith("/usuarios")) return { data: sampleData.usuarios };
    if (url.startsWith("/mecanicos")) return { data: [sampleData.mecanico] };
    if (url.startsWith("/tipos-reparacion")) return { data: [sampleData.tipoReparacion] };
    if (url.startsWith("/historial-estados")) return { data: [sampleData.historial] };
    if (url.startsWith("/reportes-ingresos")) return { data: [sampleData.reporte] };
    if (url.startsWith("/audit-logs")) return { data: [sampleData.audit] };
    if (url.includes("/talleres/codigo/")) return { data: sampleData.taller };
    if (url.startsWith("/talleres")) return { data: [sampleData.taller] };
    if (url.startsWith("/contactos-web")) return { data: [] };
    return { data: [] };
  });

  vi.spyOn(api, "post").mockImplementation(async (url) => {
    if (url.includes("/login")) {
      return { data: { id: 1, rol: "admin", nombre_completo: "Ana Admin", access_token: "tok", taller_id: 1, taller_nombre: "Taller Central", taller_codigo: "TLR-001" } };
    }
    if (url.startsWith("/talleres")) return { data: sampleData.taller };
    return { data: { id: 99, ok: true, mensaje: "Operación exitosa", estado: "Confirmada" } };
  });

  vi.spyOn(api, "put").mockResolvedValue({ data: { id: 1, ok: true } });
  vi.spyOn(api, "delete").mockResolvedValue({ data: { ok: true } });
}
