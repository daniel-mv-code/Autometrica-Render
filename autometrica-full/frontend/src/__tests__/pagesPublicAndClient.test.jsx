import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { AuthProvider } from "../context/AuthContext";
import { setupApiMocks } from "./mockApiHelper";

import App from "../App";
import Index from "../pages/Index";
import Login from "../pages/Login";
import Registro from "../pages/Registro";
import RegistroMecanico from "../pages/RegistroMecanico";
import RegistroTaller from "../pages/RegistroTaller";
import RecuperarPassword from "../pages/RecuperarPassword";
import RestablecerPassword from "../pages/RestablecerPassword";
import PortalCliente from "../pages/PortalCliente";
import CitasCliente from "../pages/CitasCliente";
import PresupuestosCliente from "../pages/PresupuestosCliente";
import ServiciosCliente from "../pages/ServiciosCliente";

function renderPage(ui, usuario = null, route = "/") {
  localStorage.clear();
  if (usuario) {
    localStorage.setItem("autometrica_usuario", JSON.stringify(usuario));
  }
  return render(
    <AuthProvider>
      <MemoryRouter initialEntries={[route]}>{ui}</MemoryRouter>
    </AuthProvider>
  );
}

describe("Rutas principales y páginas públicas", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    setupApiMocks();
  });

  it("renderiza App y páginas públicas Index, Login, Registros y Recuperación", async () => {
    localStorage.clear();
    render(<App />);
    expect(document.body.textContent.length).toBeGreaterThan(0);

    const { unmount } = renderPage(<Index />);
    expect(screen.getAllByText(/AutoMétrica/i).length).toBeGreaterThan(0);
    unmount();

    const loginView = renderPage(<Login />);
    const correoInput = document.querySelector('input[type="email"], input[name="correo"]');
    if (correoInput) fireEvent.change(correoInput, { target: { value: "ana@test.com" } });
    const passInput = document.querySelector('input[type="password"]');
    if (passInput) fireEvent.change(passInput, { target: { value: "Clave123!" } });
    const formLogin = document.querySelector("form");
    if (formLogin) fireEvent.submit(formLogin);
    loginView.unmount();

    const regView = renderPage(<Registro />);
    expect(regView.container.textContent).toMatch(/AutoMétrica/i);
    const regForm = regView.container.querySelector("form");
    if (regForm) fireEvent.submit(regForm);
    regView.unmount();

    const regMecView = renderPage(<RegistroMecanico />);
    expect(regMecView.container.textContent).toMatch(/AutoMétrica/i);
    const regMecForm = regMecView.container.querySelector("form");
    if (regMecForm) fireEvent.submit(regMecForm);
    regMecView.unmount();

    const regTalView = renderPage(<RegistroTaller />);
    expect(regTalView.container.textContent).toMatch(/Taller/i);
    const regTalForm = regTalView.container.querySelector("form");
    if (regTalForm) fireEvent.submit(regTalForm);
    regTalView.unmount();

    const recView = renderPage(<RecuperarPassword />);
    const recEmail = document.querySelector('input[type="email"]');
    if (recEmail) fireEvent.change(recEmail, { target: { value: "cli@test.com" } });
    const recForm = document.querySelector("form");
    if (recForm) fireEvent.submit(recForm);
    await waitFor(() => expect(recView.container.textContent.length).toBeGreaterThan(0));
    recView.unmount();

    const resView = renderPage(<RestablecerPassword />, null, "/restablecer-password?token=tok123&correo=cli@test.com");
    expect(resView.container.textContent).toMatch(/contraseña/i);
    resView.unmount();
  });

  it("renderiza e interactúa con las páginas del Portal Cliente", async () => {
    const clienteUser = {
      id: 2,
      rol: "cliente",
      nombre_completo: "Carlos Perez",
      correo: "cli@test.com",
      taller_id: 1,
      access_token: "tok",
    };

    const portal = renderPage(<PortalCliente />, clienteUser);
    await waitFor(() => expect(portal.container.textContent).toMatch(/Carlos/i));
    const verDesgloseBtns = screen.queryAllByText(/Ver Desglose/i);
    if (verDesgloseBtns[0]) fireEvent.click(verDesgloseBtns[0]);
    portal.unmount();

    const citas = renderPage(<CitasCliente />, clienteUser);
    await waitFor(() => expect(citas.container.textContent).toMatch(/Citas/i));
    const solCitaBtn = screen.queryByText(/Solicitar Nueva Cita/i);
    if (solCitaBtn) {
      fireEvent.click(solCitaBtn);
      const citaForm = document.querySelector(".modal form");
      if (citaForm) fireEvent.submit(citaForm);
    }
    const cancelCitaBtn = screen.queryAllByText(/Cancelar Cita/i)[0];
    if (cancelCitaBtn) fireEvent.click(cancelCitaBtn);
    citas.unmount();

    const presup = renderPage(<PresupuestosCliente />, clienteUser);
    await waitFor(() => expect(presup.container.textContent).toMatch(/Presupuestos/i));
    const aprBtn = screen.queryAllByText(/^Aprobar$/i)[0];
    if (aprBtn) fireEvent.click(aprBtn);
    presup.unmount();

    const serv = renderPage(<ServiciosCliente />, clienteUser);
    await waitFor(() => expect(serv.container.textContent).toMatch(/Servicios/i));
    const servButtons = Array.from(serv.container.querySelectorAll("button"));
    servButtons.forEach((b) => {
      if (/Calificar|Detalle|Foto|Ver/i.test(b.textContent || "")) fireEvent.click(b);
    });
    serv.unmount();
  });
});
