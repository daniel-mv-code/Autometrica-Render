import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";

import { AuthProvider, useAuth } from "../context/AuthContext";
import * as authService from "../services/authService";
import ProtectedRoute from "../components/ProtectedRoute";
import Modal from "../components/Modal";
import ModalPoliticaDatos from "../components/ModalPoliticaDatos";
import AuthSplitLayout from "../components/AuthSplitLayout";
import PageHeroBanner from "../components/PageHeroBanner";
import PasswordInput from "../components/PasswordInput";
import PasswordRequirements from "../components/PasswordRequirements";
import DetallePresupuestoModal from "../components/DetallePresupuestoModal";
import PresupuestosClienteTable from "../components/PresupuestosClienteTable";
import PanelLayout from "../components/PanelLayout";
import Sidebar from "../components/Sidebar";
import SidebarCliente from "../components/SidebarCliente";

function AuthProbe() {
  const { usuario, isAdmin, isMecanico, isCliente, isAuthenticated, login, logout, errorAuth } = useAuth();
  return (
    <div>
      <span data-testid="auth-state">{isAuthenticated ? "yes" : "no"}</span>
      <span data-testid="auth-role">{usuario?.rol || "none"}</span>
      <span data-testid="flags">{`${isAdmin}-${isMecanico}-${isCliente}`}</span>
      <span data-testid="auth-err">{errorAuth || ""}</span>
      <button onClick={() => login("a@b.com", "Pass1!").catch(() => {})}>DoLogin</button>
      <button onClick={logout}>DoLogout</button>
    </div>
  );
}

describe("AuthContext", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it("maneja login exitoso, roles y logout", async () => {
    vi.spyOn(authService, "loginUsuario").mockResolvedValue({
      data: { id: 1, rol: "admin", nombre_completo: "Admin Auto", taller_nombre: "Taller X" },
    });
    render(
      <AuthProvider>
        <AuthProbe />
      </AuthProvider>
    );
    expect(screen.getByTestId("auth-state")).toHaveTextContent("no");
    fireEvent.click(screen.getByText("DoLogin"));
    await waitFor(() => expect(screen.getByTestId("auth-state")).toHaveTextContent("yes"));
    expect(screen.getByTestId("flags")).toHaveTextContent("true-true-false");
    fireEvent.click(screen.getByText("DoLogout"));
    expect(screen.getByTestId("auth-state")).toHaveTextContent("no");
  });

  it("captura error en login fallido", async () => {
    vi.spyOn(authService, "loginUsuario").mockRejectedValue(new Error("Credenciales inválidas"));
    render(
      <AuthProvider>
        <AuthProbe />
      </AuthProvider>
    );
    fireEvent.click(screen.getByText("DoLogin"));
    await waitFor(() => expect(screen.getByTestId("auth-err")).toHaveTextContent("Credenciales inválidas"));
  });
});

describe("Componentes compartidos", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("ProtectedRoute redirige si no está autenticado o no coincide el rol", () => {
    render(
      <AuthProvider>
        <MemoryRouter initialEntries={["/privado"]}>
          <Routes>
            <Route path="/login" element={<div>LoginPage</div>} />
            <Route
              path="/privado"
              element={
                <ProtectedRoute roles={["admin"]}>
                  <div>Privado</div>
                </ProtectedRoute>
              }
            />
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    );
    expect(screen.getByText("LoginPage")).toBeInTheDocument();

    localStorage.setItem("autometrica_usuario", JSON.stringify({ id: 2, rol: "cliente" }));
    render(
      <AuthProvider>
        <MemoryRouter initialEntries={["/admin"]}>
          <Routes>
            <Route path="/portal-cliente" element={<div>PortalClienteView</div>} />
            <Route
              path="/admin"
              element={
                <ProtectedRoute roles={["admin"]}>
                  <div>AdminOnly</div>
                </ProtectedRoute>
              }
            />
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    );
    expect(screen.getByText("PortalClienteView")).toBeInTheDocument();
  });

  it("Modal, ModalPoliticaDatos, AuthSplitLayout, PageHeroBanner, PasswordInput y PasswordRequirements", () => {
    const onClose = vi.fn();
    const onAceptar = vi.fn();
    render(
      <MemoryRouter>
        <Modal abierto={false} onClose={onClose} titulo="Oculto">
          <span>No</span>
        </Modal>
        <ModalPoliticaDatos onClose={onClose} onAceptar={onAceptar} />
        <AuthSplitLayout
          leftTitle="Bienvenido"
          leftDescription="Descripción"
          iconClass="fa-solid fa-car"
          title="Acceso"
          subtitle="Ingresa"
          error="Error prueba"
        >
          <PasswordInput id="pwd" name="pwd" value="Clave123!" onChange={() => {}} />
          <PasswordRequirements password="Clave123!" isFocused={true} />
          <PasswordRequirements password="" showOnlyOnFocus={true} isFocused={false} />
        </AuthSplitLayout>
        <PageHeroBanner
          gradient="linear-gradient(#000, #111)"
          backgroundImage="/bg.png"
          shadow="none"
          badgeIcon="fa-solid fa-star"
          badgeText="Panel"
          title="Título Hero"
          description="Desc"
          stats={[{ label: "Ordenes", value: 4 }]}
          actions={<button>Accion</button>}
        />
      </MemoryRouter>
    );

    expect(screen.getByText("Error prueba")).toBeInTheDocument();
    expect(screen.getByText("Título Hero")).toBeInTheDocument();
    const toggleBtn = screen.getByLabelText("Ver contraseña");
    fireEvent.click(toggleBtn);
    expect(screen.getByLabelText("Ocultar contraseña")).toBeInTheDocument();

    fireEvent.keyDown(document, { key: "Escape" });
    fireEvent.click(screen.getByText(/He leído y Acepto/i));
    expect(onAceptar).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalled();
  });

  it("DetallePresupuestoModal y PresupuestosClienteTable muestran items y disparan acciones", () => {
    const onClose = vi.fn();
    const onResponder = vi.fn();
    const onVerDetalle = vi.fn();
    const presupuesto = {
      id: 12,
      estado: "Pendiente",
      taller_nombre: "Taller Central",
      taller_codigo: "TLR-001",
      vehiculo_placa: "ABC123",
      vehiculo_marca: "Mazda",
      vehiculo_modelo: "CX-30",
      vehiculo_anio: 2023,
      cliente_nombre: "Carlos",
      mecanico_nombre: "Pedro",
      subtotal_piezas: 90000,
      subtotal_mano_obra: 50000,
      descuento_porcentaje: 10,
      total: 126000,
      items: [{ nombre_pieza: "Filtro", cantidad: 2, precio_unitario: 45000 }],
    };

    render(
      <>
        <PresupuestosClienteTable
          presupuestos={[presupuesto, { ...presupuesto, id: 13, estado: "Aprobado", items: [] }]}
          onVerDetalle={onVerDetalle}
          onResponder={onResponder}
          mostrarTaller={true}
        />
        <DetallePresupuestoModal
          abierto={true}
          presupuesto={presupuesto}
          onClose={onClose}
          onResponder={onResponder}
          mostrarImprimir={true}
          estiloTaller={true}
        />
      </>
    );

    expect(screen.getAllByText(/Filtro/i).length).toBeGreaterThan(0);
    fireEvent.click(screen.getAllByText(/Ver Desglose/i)[0]);
    expect(onVerDetalle).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByText("Aprobar Cotización"));
    expect(onResponder).toHaveBeenCalledWith(12, "Aprobado");
  });

  it("PanelLayout, Sidebar y SidebarCliente muestran navegación por rol", () => {
    localStorage.setItem(
      "autometrica_usuario",
      JSON.stringify({ id: 1, rol: "admin", nombre_completo: "Ana", taller_nombre: "Taller Pro", taller_codigo: "TLR-9" })
    );
    const { rerender } = render(
      <AuthProvider>
        <MemoryRouter>
          <PanelLayout titulo="Dashboard">
            <div>Contenido Panel</div>
          </PanelLayout>
        </MemoryRouter>
      </AuthProvider>
    );
    expect(screen.getByText("Contenido Panel")).toBeInTheDocument();
    expect(screen.getAllByText(/Taller Pro/).length).toBeGreaterThanOrEqual(1);

    localStorage.setItem(
      "autometrica_usuario",
      JSON.stringify({ id: 2, rol: "cliente", nombre_completo: "Luis" })
    );
    rerender(
      <AuthProvider>
        <MemoryRouter>
          <SidebarCliente />
        </MemoryRouter>
      </AuthProvider>
    );
    expect(screen.getByText("MI PORTAL")).toBeInTheDocument();
    fireEvent.click(screen.getByText(/Cerrar sesión/i));
  });
});
