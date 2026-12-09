import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, waitFor, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { AuthProvider } from "../context/AuthContext";
import { setupApiMocks } from "./mockApiHelper";

vi.mock("jspdf", () => {
  return {
    default: class MockJsPDF {
      constructor() {
        this.internal = { pageSize: { getWidth: () => 210, getHeight: () => 297 } };
        this.lastAutoTable = { finalY: 100 };
      }
      setFillColor() {}
      rect() {}
      roundedRect() {}
      setDrawColor() {}
      line() {}
      setTextColor() {}
      setFont() {}
      setFontSize() {}
      text() {}
      save() {}
      splitTextToSize(t) {
        return [String(t)];
      }
    },
  };
});
vi.mock("jspdf-autotable", () => ({
  default: vi.fn(),
}));

import PanelMecanico from "../pages/PanelMecanico";
import AgendaCitas from "../pages/AgendaCitas";
import GestionVehiculos from "../pages/GestionVehiculos";
import Clientes from "../pages/Clientes";
import Reparaciones from "../pages/Reparaciones";
import Inventario from "../pages/Inventario";
import Facturacion from "../pages/Facturacion";
import Proveedores from "../pages/Proveedores";
import GestionUsuarios from "../pages/GestionUsuarios";
import Historial from "../pages/Historial";
import Reportes from "../pages/Reportes";
import AuditLog from "../pages/AuditLog";

const adminUser = {
  id: 1,
  rol: "admin",
  nombre_completo: "Ana Admin",
  correo: "ana@test.com",
  taller_id: 1,
  taller_nombre: "Taller Central",
  taller_codigo: "TLR-001",
  access_token: "tok-admin",
};

function renderAdminPage(ui) {
  localStorage.setItem("autometrica_usuario", JSON.stringify(adminUser));
  return render(
    <AuthProvider>
      <MemoryRouter>{ui}</MemoryRouter>
    </AuthProvider>
  );
}

describe("Páginas del Taller y Administración", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    setupApiMocks();
  });

  const casos = [
    ["PanelMecanico", <PanelMecanico key="pm" />],
    ["AgendaCitas", <AgendaCitas key="ac" />],
    ["GestionVehiculos", <GestionVehiculos key="gv" />],
    ["Clientes", <Clientes key="cl" />],
    ["Reparaciones", <Reparaciones key="rp" />],
    ["Inventario", <Inventario key="iv" />],
    ["Facturacion", <Facturacion key="fa" />],
    ["Proveedores", <Proveedores key="pr" />],
    ["GestionUsuarios", <GestionUsuarios key="gu" />],
    ["Historial", <Historial key="hi" />],
    ["Reportes", <Reportes key="re" />],
    ["AuditLog", <AuditLog key="au" />],
  ];

  it.each(casos)("renderiza %s con datos cargados y permite interactuar con filtros/exportaciones", async (nombre, element) => {
    const view = renderAdminPage(element);
    await waitFor(() => expect(view.container.textContent.length).toBeGreaterThan(20));

    // Probar interacción con botones de descarga / búsqueda si existen en la vista
    const searchInputs = view.container.querySelectorAll('input[type="search"], input[type="text"]');
    if (searchInputs[0]) {
      fireEvent.change(searchInputs[0], { target: { value: "ORD" } });
    }
    const buttons = Array.from(view.container.querySelectorAll("button"));
    for (const btn of buttons) {
      const txt = btn.textContent || "";
      if (/CSV|PDF|Exportar|Imprimir|Facturas|Cotizaciones/i.test(txt)) {
        fireEvent.click(btn);
      }
    }

    // Abrir modal principal de creación si existe y enviar formulario
    const createBtn = buttons.find((b) =>
      /Nueva Cotizaci|Nueva Orden|Registrar Nuevo Repuesto|Registrar Nuevo Veh|Registrar Proveedor|Crear Nuevo Usuario|Nueva Cita|Agendar Cita/i.test(
        b.textContent || ""
      )
    );
    if (createBtn) {
      fireEvent.click(createBtn);
      const modalForm = document.querySelector(".modal form");
      if (modalForm) {
        fireEvent.submit(modalForm);
      }
    }

    // Acciones contextuales adicionales (Historial hoja detalle, Facturacion abonos)
    if (nombre === "Historial") {
      const detBtn = Array.from(view.container.querySelectorAll("button")).find((b) =>
        /Ver|Detalle|Hoja/i.test(b.textContent || "")
      );
      if (detBtn) fireEvent.click(detBtn);
    }
    if (nombre === "Facturacion") {
      const pagoBtn = Array.from(view.container.querySelectorAll("button")).find((b) =>
        /Registrar Pago|Abono/i.test(b.textContent || "")
      );
      if (pagoBtn) {
        fireEvent.click(pagoBtn);
        const pagoForm = document.querySelector(".modal form");
        if (pagoForm) fireEvent.submit(pagoForm);
      }
    }

    // Caso adicional para mecánico en Reportes
    if (nombre === "Reportes") {
      view.unmount();
      localStorage.setItem(
        "autometrica_usuario",
        JSON.stringify({ ...adminUser, id: 3, rol: "mecanico", nombre_completo: "Pedro Mecanico" })
      );
      const mecView = render(
        <AuthProvider>
          <MemoryRouter>{element}</MemoryRouter>
        </AuthProvider>
      );
      await waitFor(() => expect(mecView.container.textContent.length).toBeGreaterThan(20));
      Array.from(mecView.container.querySelectorAll("button")).forEach((b) => {
        if (/CSV|PDF/i.test(b.textContent || "")) fireEvent.click(b);
      });
      mecView.unmount();
      return;
    }

    view.unmount();
  });
});
