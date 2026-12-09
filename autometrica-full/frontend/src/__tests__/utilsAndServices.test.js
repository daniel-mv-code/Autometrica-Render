import { describe, it, expect, vi, beforeEach } from "vitest";
import api from "../services/api";
import { validarPassword, esCampoValido } from "../utils/validaciones";
import { HORAS_CITA, formatearFechaLimpia } from "../utils/citasHelpers";
import { descargarCSV } from "../utils/exportadores";

import * as auditLogsService from "../services/auditLogsService";
import * as authService from "../services/authService";
import * as citasService from "../services/citasService";
import * as clientesService from "../services/clientesService";
import * as contactosWebService from "../services/contactosWebService";
import * as facturasService from "../services/facturasService";
import * as historialEstadosService from "../services/historialEstadosService";
import * as inventarioService from "../services/inventarioService";
import * as mecanicosService from "../services/mecanicosService";
import * as ordenesService from "../services/ordenesService";
import * as presupuestosService from "../services/presupuestosService";
import * as proveedoresService from "../services/proveedoresService";
import * as reportesService from "../services/reportesService";
import * as talleresService from "../services/talleresService";
import * as tiposReparacionService from "../services/tiposReparacionService";
import * as usuariosService from "../services/usuariosService";
import * as vehiculosService from "../services/vehiculosService";

describe("Utilidades frontend", () => {
  it("valida complejidad de contraseñas y campos obligatorios", () => {
    expect(validarPassword("Clave123!")).toEqual({
      esValido: true,
      tieneMinimo8: true,
      tieneMayuscula: true,
      tieneMinuscula: true,
      tieneEspecial: true,
    });
    expect(validarPassword("abc").esValido).toBe(false);
    expect(validarPassword().esValido).toBe(false);

    expect(esCampoValido("hola")).toBe(true);
    expect(esCampoValido("   ")).toBe(false);
    expect(esCampoValido(null)).toBe(false);
    expect(esCampoValido(undefined)).toBe(false);
    expect(esCampoValido(42)).toBe(true);
    expect(esCampoValido(Number.NaN)).toBe(false);
    expect(esCampoValido(false)).toBe(true);
    expect(esCampoValido({})).toBe(true);
  });

  it("formatea fechas limpias y horas de cita", () => {
    expect(HORAS_CITA).toContain("09:30 AM");
    expect(formatearFechaLimpia("")).toBe("");
    expect(formatearFechaLimpia("2026-12-04")).toBe("4 de Diciembre");
    expect(formatearFechaLimpia("sin-formato")).toBe("sin-formato");
    expect(formatearFechaLimpia("2026-99-01")).toBe("2026-99-01");
  });

  it("descarga CSV creando enlace temporal", () => {
    const appendSpy = vi.spyOn(document.body, "appendChild");
    const removeSpy = vi.spyOn(document.body, "removeChild");
    descargarCSV(["Col1", "Col2"], [["a", "b"]], "reporte");
    expect(appendSpy).toHaveBeenCalledTimes(1);
    expect(removeSpy).toHaveBeenCalledTimes(1);
    appendSpy.mockRestore();
    removeSpy.mockRestore();
  });
});

describe("Interceptores de api.js", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("inyecta el token JWT en peticiones cuando existe en localStorage", () => {
    localStorage.setItem("autometrica_usuario", JSON.stringify({ access_token: "tok-123" }));
    const handler = api.interceptors.request.handlers[0].fulfilled;
    const cfg = handler({ headers: {} });
    expect(cfg.headers.Authorization).toBe("Bearer tok-123");
  });

  it("tolera JSON corrupto en localStorage", () => {
    localStorage.setItem("autometrica_usuario", "{invalido");
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const handler = api.interceptors.request.handlers[0].fulfilled;
    const cfg = handler({ headers: {} });
    expect(cfg.headers.Authorization).toBeUndefined();
    warnSpy.mockRestore();
  });

  it("propaga el detalle de error del backend o mensaje por defecto", async () => {
    const resErr = api.interceptors.response.handlers[0].rejected;
    await expect(resErr({ response: { data: { detail: "No autorizado" } } })).rejects.toThrow("No autorizado");
    await expect(resErr({})).rejects.toThrow("Error de conexión");
  });
});

describe("Servicios API", () => {
  let getSpy;
  let postSpy;
  let putSpy;
  let delSpy;

  beforeEach(() => {
    getSpy = vi.spyOn(api, "get").mockResolvedValue({ data: { ok: true, items: [] } });
    postSpy = vi.spyOn(api, "post").mockResolvedValue({ data: { id: 1 } });
    putSpy = vi.spyOn(api, "put").mockResolvedValue({ data: { id: 1, updated: true } });
    delSpy = vi.spyOn(api, "delete").mockResolvedValue({ data: {} });
  });

  it("ejercita todos los servicios CRUD", async () => {
    await auditLogsService.getAuditLogs();
    await auditLogsService.crearAuditLog({ accion: "TEST" });

    await authService.loginUsuario("a@b.com", "Pass1!");
    await authService.registrarUsuario({ correo: "a@b.com" });
    await authService.solicitarRecuperacionPassword("a@b.com");
    await authService.restablecerPassword({ token: "t" });

    await citasService.getCitas();
    await citasService.getCitasPorCliente(1);
    await citasService.crearCita({});
    await citasService.actualizarCita(1, {});
    await citasService.eliminarCita(1);

    await clientesService.getClientes();
    await clientesService.getClienteById(1);
    await clientesService.getClientePorUsuario(1);
    await clientesService.crearCliente({});
    await clientesService.actualizarCliente(1, {});
    await clientesService.eliminarCliente(1);

    await contactosWebService.enviarContacto({});
    await contactosWebService.getContactos();

    await facturasService.getFacturas();
    await facturasService.crearFactura({});
    await facturasService.actualizarFactura(1, {});
    await facturasService.registrarPagoManual(1, {});
    await facturasService.getPagosPorFactura(1);

    await historialEstadosService.getHistorial();
    await historialEstadosService.getHistorialPorOrden(1);
    await historialEstadosService.crearHistorial({});

    await inventarioService.getInventario();
    await inventarioService.getAlertasStockMinimo();
    await inventarioService.crearInventarioItem({});
    await inventarioService.actualizarInventarioItem(1, {});
    await inventarioService.eliminarInventarioItem(1);

    await mecanicosService.getMecanicos();
    await mecanicosService.getMecanicoById(1);
    await mecanicosService.crearMecanico({});
    await mecanicosService.actualizarMecanico(1, {});
    await mecanicosService.eliminarMecanico(1);

    await ordenesService.getOrdenes();
    await ordenesService.getOrdenById(1);
    await ordenesService.getOrdenPorNumero("ORD-1");
    await ordenesService.crearOrden({});
    await ordenesService.actualizarOrden(1, {});
    await ordenesService.eliminarOrden(1);

    await presupuestosService.getPresupuestos();
    await presupuestosService.getPresupuestoById(1);
    await presupuestosService.getPresupuestosPorOrden(1);
    await presupuestosService.crearPresupuesto({});
    await presupuestosService.actualizarPresupuesto(1, {});
    await presupuestosService.eliminarPresupuesto(1);

    await proveedoresService.getProveedores();
    await proveedoresService.crearProveedor({});
    await proveedoresService.actualizarProveedor(1, {});
    await proveedoresService.eliminarProveedor(1);

    await reportesService.getReportes();
    await reportesService.getReporteById(1);
    await reportesService.getReportePorPeriodo(1, 2026, 12);
    await reportesService.crearReporte({});
    await reportesService.actualizarReporte(1, {});

    await talleresService.getTalleres();
    await talleresService.getTallerById(1);
    await talleresService.getTallerPorCodigo("TLR-1");
    await talleresService.crearTaller({});
    await talleresService.actualizarTaller(1, {});

    await tiposReparacionService.getTiposReparacion();
    await tiposReparacionService.getTipoReparacionById(1);
    await tiposReparacionService.crearTipoReparacion({});
    await tiposReparacionService.actualizarTipoReparacion(1, {});
    await tiposReparacionService.eliminarTipoReparacion(1);

    await usuariosService.getUsuarios();
    await usuariosService.getUsuarioById(1);
    await usuariosService.getUsuarioPorCorreo("a@b.com");
    await usuariosService.crearUsuario({});
    await usuariosService.actualizarUsuario(1, {});
    await usuariosService.eliminarUsuario(1);

    await vehiculosService.getVehiculos();
    await vehiculosService.getVehiculoById(1);
    await vehiculosService.getVehiculoPorPlaca("ABC123");
    await vehiculosService.crearVehiculo({});
    await vehiculosService.actualizarVehiculo(1, {});
    await vehiculosService.eliminarVehiculo(1);

    expect(getSpy).toHaveBeenCalled();
    expect(postSpy).toHaveBeenCalled();
    expect(putSpy).toHaveBeenCalled();
    expect(delSpy).toHaveBeenCalled();
  });

  it("subirFotoOrden envía imagen en base64 al backend", async () => {
    const file = new File(["hola"], "foto.png", { type: "image/png" });
    const res = await ordenesService.subirFotoOrden(5, file);
    expect(res).toEqual({ id: 1 });
    expect(postSpy).toHaveBeenCalledWith(
      "/ordenes/5/fotos",
      expect.objectContaining({ nombre_archivo: "foto.png" })
    );
  });
});
