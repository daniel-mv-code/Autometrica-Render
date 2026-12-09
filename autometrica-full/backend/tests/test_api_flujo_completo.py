"""
Pruebas de integración sobre la API completa de AutoMétrica usando SQLite en memoria.
Cubre routers, controladores, repositorios y servicios de negocio.
"""
import os
import datetime
import pytest
from app import models, schemas


@pytest.fixture(autouse=True)
def silenciar_hilos_notificacion(monkeypatch):
    monkeypatch.setattr(
        "app.services.email_service._despachar_en_segundo_plano",
        lambda fn, *args, **kwargs: None,
    )
    monkeypatch.setattr(
        "app.services.sms_service._despachar_sms_segundo_plano",
        lambda telefono, mensaje: None,
    )


def _crear_taller_base(client, suffix="1"):
    res = client.post(
        "/api/v1/talleres/",
        json={
            "nombre": f"Taller Test {suffix}",
            "nit": f"900111222-{suffix}",
            "correo": f"taller{suffix}@autometrica.co",
            "ciudad": "Bogotá",
        },
    )
    assert res.status_code == 201, res.text
    return res.json()


def _crear_usuario_base(client, correo, rol="cliente", taller_id=None, codigo_taller=None):
    payload = {
        "nombre_completo": f"Usuario {rol}",
        "correo": correo,
        "contrasena_hash": "ClaveSegura1!",
        "rol": rol,
        "telefono": "3001234567",
        "taller_id": taller_id,
    }
    if codigo_taller:
        payload["codigo_taller"] = codigo_taller
    if rol == "mecanico":
        payload["especialidad"] = "Frenos"
    res = client.post("/api/v1/usuarios/", json=payload)
    assert res.status_code == 201, res.text
    return res.json()


def test_root_y_health(client):
    assert client.get("/").status_code == 200
    assert client.get("/health").json() == {"status": "ok"}


def test_crud_talleres_y_validaciones(client):
    t1 = _crear_taller_base(client, "A")
    assert t1["codigo_unico"].startswith("TLR-")

    # Código personalizado y duplicados
    t2 = client.post(
        "/api/v1/talleres/",
        json={"nombre": "Taller Custom", "codigo_unico": "tlr-cust"},
    )
    assert t2.status_code == 201
    assert t2.json()["codigo_unico"] == "TLR-CUST"

    assert client.post("/api/v1/talleres/", json={"nombre": "Dup", "correo": t1["correo"]}).status_code == 400
    assert client.post("/api/v1/talleres/", json={"nombre": "Dup2", "nit": t1["nit"]}).status_code == 400
    assert client.post("/api/v1/talleres/", json={"nombre": "Dup3", "codigo_unico": "TLR-CUST"}).status_code == 400

    assert len(client.get("/api/v1/talleres/").json()) >= 2
    assert client.get(f"/api/v1/talleres/{t1['id']}").status_code == 200
    assert client.get("/api/v1/talleres/999999").status_code == 404
    assert client.get(f"/api/v1/talleres/codigo/{t1['codigo_unico']}").status_code == 200
    assert client.get(f"/api/v1/talleres/codigo/{t1['nit']}").status_code == 200
    assert client.get("/api/v1/talleres/codigo/NOEXISTE").status_code == 404

    upd = client.put(f"/api/v1/talleres/{t1['id']}", json={"ciudad": "Medellín", "codigo_unico": "TLR-NEW1"})
    assert upd.status_code == 200
    assert upd.json()["ciudad"] == "Medellín"

    assert client.put(f"/api/v1/talleres/{t1['id']}", json={"codigo_unico": "TLR-CUST"}).status_code == 400
    assert client.delete(f"/api/v1/talleres/{t2.json()['id']}").status_code == 204


def test_usuarios_login_recuperacion_y_crud(client):
    taller = _crear_taller_base(client, "U")
    cli_user = _crear_usuario_base(client, "cli1@test.com", rol="cliente", taller_id=taller["id"])
    mec_user = _crear_usuario_base(client, "mec1@test.com", rol="mecanico", codigo_taller=taller["codigo_unico"])

    # Validaciones de creación
    assert client.post(
        "/api/v1/usuarios/",
        json={"nombre_completo": "Bad", "correo": "bad@test.com", "contrasena_hash": "ClaveSegura1!", "rol": "super"},
    ).status_code == 422
    assert client.post(
        "/api/v1/usuarios/",
        json={"nombre_completo": "Dup", "correo": "cli1@test.com", "contrasena_hash": "ClaveSegura1!", "rol": "cliente"},
    ).status_code == 400
    assert client.post(
        "/api/v1/usuarios/",
        json={"nombre_completo": "Weak", "correo": "weak@test.com", "contrasena_hash": "123", "rol": "cliente"},
    ).status_code == 400

    # Consultas y login
    assert len(client.get("/api/v1/usuarios/?rol=cliente").json()) >= 1
    assert client.get(f"/api/v1/usuarios/{cli_user['id']}").status_code == 200
    assert client.get("/api/v1/usuarios/999999").status_code == 404
    assert client.get("/api/v1/usuarios/correo/cli1@test.com").status_code == 200
    assert client.get("/api/v1/usuarios/correo/nope@test.com").status_code == 404

    login_ok = client.post(
        "/api/v1/usuarios/login",
        json={"correo": "mec1@test.com", "password": "ClaveSegura1!", "taller_id": taller["id"]},
    )
    assert login_ok.status_code == 200
    assert login_ok.json()["access_token"]

    assert client.post(
        "/api/v1/usuarios/login",
        json={"correo": "mec1@test.com", "password": "Incorrecta!1"},
    ).status_code == 400

    # Actualización
    upd = client.put(
        f"/api/v1/usuarios/{cli_user['id']}",
        json={"nombre_completo": "Cliente Editado", "contrasena_hash": "NuevaClave1!"},
    )
    assert upd.status_code == 200
    assert upd.json()["nombre_completo"] == "Cliente Editado"

    # Recuperación de contraseña
    rec = client.post("/api/v1/usuarios/solicitar-recuperacion", json={"correo": "cli1@test.com"})
    assert rec.status_code == 200
    assert client.post("/api/v1/usuarios/solicitar-recuperacion", json={"correo": "noexiste@test.com"}).status_code == 404

    from app.controllers import usuarios_ctrl
    token_generado = next(iter(usuarios_ctrl._tokens_recuperacion.keys()))
    assert client.post(
        "/api/v1/usuarios/restablecer-password",
        json={"correo": "otro@test.com", "token": token_generado, "nueva_password": "NuevaClave2!"},
    ).status_code == 400
    res_pw = client.post(
        "/api/v1/usuarios/restablecer-password",
        json={"correo": "cli1@test.com", "token": token_generado, "nueva_password": "NuevaClave2!"},
    )
    assert res_pw.status_code == 200

    # Token expirado
    usuarios_ctrl._tokens_recuperacion["exp-tok"] = {
        "correo": "cli1@test.com",
        "usuario_id": cli_user["id"],
        "expira": datetime.datetime.now(datetime.timezone.utc) - datetime.timedelta(minutes=5),
    }
    assert client.post(
        "/api/v1/usuarios/restablecer-password",
        json={"correo": "cli1@test.com", "token": "exp-tok", "nueva_password": "NuevaClave3!"},
    ).status_code == 400

    assert client.delete(f"/api/v1/usuarios/{mec_user['id']}").status_code == 204


def test_flujo_vehiculos_ordenes_presupuestos_facturas_citas_y_modulos(client):
    taller = _crear_taller_base(client, "F")
    admin_u = _crear_usuario_base(client, "admin_f@test.com", rol="admin", taller_id=taller["id"])
    cli_u = _crear_usuario_base(client, "cli_f@test.com", rol="cliente", taller_id=taller["id"])
    mec_u = _crear_usuario_base(client, "mec_f@test.com", rol="mecanico", taller_id=taller["id"])

    # Clientes y Mecánicos endpoints
    clientes_lista = client.get("/api/v1/clientes/").json()
    cli_obj = next(c for c in clientes_lista if c["usuario_id"] == cli_u["id"])
    assert client.get(f"/api/v1/clientes/usuario/{cli_u['id']}").status_code == 200
    assert client.get(f"/api/v1/clientes/{cli_obj['id']}").status_code == 200
    assert client.put(f"/api/v1/clientes/{cli_obj['id']}", json={"es_vip": True, "notas": "VIP"}).status_code == 200
    assert client.get("/api/v1/clientes/999999").status_code == 404

    mecanicos_lista = client.get("/api/v1/mecanicos/").json()
    mec_obj = next(m for m in mecanicos_lista if m["usuario_id"] == mec_u["id"])
    assert client.get(f"/api/v1/mecanicos/{mec_obj['id']}").status_code == 200
    assert client.put(f"/api/v1/mecanicos/{mec_obj['id']}", json={"especialidad": "Motor"}).status_code == 200
    assert client.get("/api/v1/mecanicos/999999").status_code == 404

    # Tipos de reparación
    tipo_rep = client.post(
        "/api/v1/tipos-reparacion/",
        json={"taller_id": taller["id"], "mecanico_id": mec_obj["id"], "nombre": "Afinación", "precio_base": "120000"},
    )
    assert tipo_rep.status_code == 201
    tr_id = tipo_rep.json()["id"]
    assert len(client.get("/api/v1/tipos-reparacion/").json()) >= 1
    assert client.get(f"/api/v1/tipos-reparacion/{tr_id}").status_code == 200
    assert client.put(f"/api/v1/tipos-reparacion/{tr_id}", json={"tiempo_estimado_min": 90}).status_code == 200

    # Vehículos + validaciones
    assert client.post(
        "/api/v1/vehiculos/",
        json={"cliente_id": cli_obj["id"], "placa": "bad1", "tipo": "avion", "marca": "X", "modelo": "Y", "anio": 2022},
    ).status_code == 422
    assert client.post(
        "/api/v1/vehiculos/",
        json={"cliente_id": cli_obj["id"], "placa": "bad2", "tipo": "carro", "marca": " ", "modelo": "Y", "anio": 2022},
    ).status_code == 400
    assert client.post(
        "/api/v1/vehiculos/",
        json={"cliente_id": cli_obj["id"], "placa": "bad3", "tipo": "carro", "marca": "Mazda", "modelo": "3", "anio": 1900},
    ).status_code == 400

    veh = client.post(
        "/api/v1/vehiculos/",
        json={"cliente_id": cli_obj["id"], "placa": "abc123", "tipo": "carro", "marca": "Mazda", "modelo": "CX-30", "anio": 2023},
    )
    assert veh.status_code == 201
    veh_id = veh.json()["id"]
    assert client.post(
        "/api/v1/vehiculos/",
        json={"cliente_id": cli_obj["id"], "placa": "ABC123", "tipo": "carro", "marca": "Mazda", "modelo": "CX-30", "anio": 2023},
    ).status_code == 400
    assert client.get(f"/api/v1/vehiculos/?cliente_id={cli_obj['id']}").status_code == 200
    assert client.get("/api/v1/vehiculos/placa/ABC123").status_code == 200
    assert client.put(f"/api/v1/vehiculos/{veh_id}", json={"color": "Azul"}).status_code == 200

    # Inventario y alertas
    inv = client.post(
        "/api/v1/inventario/",
        json={"taller_id": taller["id"], "codigo": "FIL-01", "nombre": "Filtro Aceite", "cantidad_stock": 4, "stock_minimo": 5, "precio_venta": "45000"},
    )
    assert inv.status_code == 201
    inv_id = inv.json()["id"]
    assert len(client.get(f"/api/v1/inventario/?taller_id={taller['id']}").json()) >= 1
    assert len(client.get(f"/api/v1/inventario/alertas?taller_id={taller['id']}").json()) >= 1
    assert client.put(f"/api/v1/inventario/{inv_id}", json={"cantidad_stock": 10}).status_code == 200

    # Proveedores
    prov = client.post("/api/v1/proveedores/", json={"taller_id": taller["id"], "nombre": "Repuestos SAS", "nit": "800123"})
    assert prov.status_code == 201
    assert len(client.get("/api/v1/proveedores/").json()) >= 1
    assert client.put(f"/api/v1/proveedores/{prov.json()['id']}", json={"telefono": "3110000000"}).status_code == 200

    # Órdenes de servicio + cambio de estado + fotos + repuestos + historial + mensajes + próximos servicios
    orden = client.post(
        "/api/v1/ordenes/",
        json={
            "taller_id": taller["id"],
            "vehiculo_id": veh_id,
            "cliente_id": cli_obj["id"],
            "mecanico_id": mec_obj["id"],
            "tipo_reparacion_id": tr_id,
            "numero_orden": "ORD-TEST-01",
            "estado": "Recibido",
            "costo_estimado": "200000",
            "es_urgente": True,
        },
    )
    assert orden.status_code == 201
    orden_id = orden.json()["id"]
    assert client.get(f"/api/v1/ordenes/?taller_id={taller['id']}&estado=Recibido&es_urgente=true&cliente_id={cli_obj['id']}&mecanico_id={mec_obj['id']}").status_code == 200
    assert client.get("/api/v1/ordenes/numero/ORD-TEST-01").status_code == 200
    assert client.get(f"/api/v1/ordenes/{orden_id}").status_code == 200

    # Transición de estado (dispara historial y mensaje)
    upd_ord = client.put(f"/api/v1/ordenes/{orden_id}", json={"estado": "En Diagnóstico", "calificacion": 5})
    assert upd_ord.status_code == 200
    assert client.post(f"/api/v1/ordenes/{orden_id}/fotos", json={"url_foto": "https://cdn.test/foto1.jpg"}).status_code == 200

    # Foto base64
    res_foto = client.post(
        f"/api/v1/ordenes/{orden_id}/fotos",
        json={"imagen_base64": "data:image/png;base64,aG9sYQ==", "nombre_archivo": "f.png"},
    )
    assert res_foto.status_code == 200
    fotos = res_foto.json()["fotos_urls"].split(",")
    for ruta in fotos:
        if ruta.startswith("/uploads/"):
            archivo_local = os.path.join(
                os.path.dirname(os.path.dirname(os.path.abspath(__file__))),
                ruta.lstrip("/"),
            )
            if os.path.exists(archivo_local):
                os.remove(archivo_local)

    assert client.post(f"/api/v1/ordenes/{orden_id}/fotos", json={"imagen_base64": "%%%"}).status_code == 400
    assert client.post(f"/api/v1/ordenes/{orden_id}/fotos", json={}).status_code == 400

    # Repuestos en orden
    rep = client.post(
        "/api/v1/repuestos/",
        json={"orden_id": orden_id, "nombre_pieza": "Pastillas", "cantidad": 2, "precio_unitario": "50000"},
    )
    assert rep.status_code == 201
    assert len(client.get(f"/api/v1/repuestos/orden/{orden_id}").json()) == 1
    assert client.put(f"/api/v1/repuestos/{rep.json()['id']}", json={"cantidad": 3}).status_code == 200

    # Historial, mensajes, próximos servicios, reportes, contactos, audit-logs
    hist = client.post("/api/v1/historial-estados/", json={"orden_id": orden_id, "usuario_id": admin_u["id"], "estado_anterior": "Recibido", "estado_nuevo": "En Diagnóstico"})
    assert hist.status_code == 201
    assert len(client.get(f"/api/v1/historial-estados/orden/{orden_id}").json()) >= 1
    assert client.put(f"/api/v1/historial-estados/{hist.json()['id']}", json={"observacion": "Ok"}).status_code == 200

    msg = client.post("/api/v1/mensajes/", json={"taller_id": taller["id"], "orden_id": orden_id, "remitente_id": admin_u["id"], "contenido": "Listo"})
    assert msg.status_code == 201
    assert len(client.get(f"/api/v1/mensajes/orden/{orden_id}").json()) >= 1
    assert client.put(f"/api/v1/mensajes/{msg.json()['id']}", json={"leido": True}).status_code == 200

    prox = client.post("/api/v1/proximos-servicios/", json={"vehiculo_id": veh_id, "taller_id": taller["id"], "descripcion": "Cambio aceite"})
    assert prox.status_code == 201
    assert len(client.get(f"/api/v1/proximos-servicios/vehiculo/{veh_id}").json()) == 1
    assert client.put(f"/api/v1/proximos-servicios/{prox.json()['id']}", json={"completado": True}).status_code == 200

    rep_ing = client.post("/api/v1/reportes-ingresos/", json={"taller_id": taller["id"], "anio": 2026, "mes": 12, "total_ingresos": "500000", "total_ordenes": 3})
    assert rep_ing.status_code == 201
    assert len(client.get("/api/v1/reportes-ingresos/").json()) >= 1
    assert client.put(f"/api/v1/reportes-ingresos/{rep_ing.json()['id']}", json={"total_ordenes": 4}).status_code == 200

    cont = client.post("/api/v1/contactos-web/", json={"nombre": "Ana", "correo": "ana@test.com", "mensaje": "Info"})
    assert cont.status_code == 201
    assert client.put(f"/api/v1/contactos-web/{cont.json()['id']}", json={"atendido": True}).status_code == 200

    alog = client.post("/api/v1/audit-logs/", json={"taller_id": taller["id"], "accion": "TEST_RUN", "entidad": "Sistema"})
    assert alog.status_code == 201
    assert len(client.get("/api/v1/audit-logs/").json()) >= 1

    # Presupuestos + aprobación con descuento de inventario
    pres = client.post(
        "/api/v1/presupuestos/",
        json={
            "orden_id": orden_id,
            "subtotal_mano_obra": "100000",
            "descuento_porcentaje": "10",
            "items": [{"nombre_pieza": "Filtro Aceite", "cantidad": 2, "precio_unitario": "45000"}],
        },
    )
    assert pres.status_code == 201
    pres_id = pres.json()["id"]
    assert float(pres.json()["subtotal_piezas"]) == 90000.0
    assert len(client.get(f"/api/v1/presupuestos/?taller_id={taller['id']}&cliente_id={cli_obj['id']}").json()) >= 1
    assert len(client.get(f"/api/v1/presupuestos/orden/{orden_id}").json()) == 1
    assert client.get(f"/api/v1/presupuestos/{pres_id}").status_code == 200

    apr = client.put(f"/api/v1/presupuestos/{pres_id}", json={"estado": "Aprobado"})
    assert apr.status_code == 200
    assert apr.json()["estado"] == "Aprobado"

    # Facturas y pagos manuales (parcial -> Abonada, total -> Pagada)
    fac = client.post(
        "/api/v1/facturas/",
        json={"orden_id": orden_id, "numero_factura": "FAC-100", "subtotal": "100000", "iva_monto": "19000", "total_pagar": "119000"},
    )
    assert fac.status_code == 201
    fac_id = fac.json()["id"]
    assert len(client.get(f"/api/v1/facturas/orden/{orden_id}").json()) == 1
    assert client.post(f"/api/v1/facturas/{fac_id}/pagos", json={"factura_id": fac_id, "monto_pagado": "50000", "metodo_pago": "Efectivo"}).status_code == 201
    assert client.post(f"/api/v1/facturas/{fac_id}/pagos", json={"factura_id": fac_id, "monto_pagado": "69000", "metodo_pago": "Tarjeta"}).status_code == 201
    assert len(client.get(f"/api/v1/facturas/{fac_id}/pagos").json()) == 2
    assert client.put(f"/api/v1/facturas/{fac_id}", json={"estado": "Pagada"}).status_code == 200

    # Citas
    cita = client.post(
        "/api/v1/citas/",
        json={"taller_id": taller["id"], "cliente_id": cli_obj["id"], "vehiculo_id": veh_id, "fecha_cita": "2026-12-10", "hora_cita": "09:30 AM", "motivo": "Frenos"},
    )
    assert cita.status_code == 201
    cita_id = cita.json()["id"]
    assert len(client.get("/api/v1/citas/").json()) >= 1
    assert len(client.get(f"/api/v1/citas/cliente/{cli_obj['id']}").json()) >= 1
    assert client.put(f"/api/v1/citas/{cita_id}", json={"estado": "Confirmada"}).status_code == 200

    # Limpieza (DELETE endpoints)
    assert client.delete(f"/api/v1/citas/{cita_id}").status_code == 204
    assert client.delete(f"/api/v1/presupuestos/{pres_id}").status_code == 204
    assert client.delete(f"/api/v1/proveedores/{prov.json()['id']}").status_code == 204
    assert client.delete(f"/api/v1/inventario/{inv_id}").status_code == 204
    assert client.delete(f"/api/v1/contactos-web/{cont.json()['id']}").status_code == 204
    assert client.delete(f"/api/v1/reportes-ingresos/{rep_ing.json()['id']}").status_code == 204
    assert client.delete(f"/api/v1/proximos-servicios/{prox.json()['id']}").status_code == 204
    assert client.delete(f"/api/v1/mensajes/{msg.json()['id']}").status_code == 204
    assert client.delete(f"/api/v1/historial-estados/{hist.json()['id']}").status_code == 204
    assert client.delete(f"/api/v1/repuestos/{rep.json()['id']}").status_code == 204
    assert client.delete(f"/api/v1/ordenes/{orden_id}").status_code == 204
    assert client.delete(f"/api/v1/tipos-reparacion/{tr_id}").status_code == 204
    assert client.delete(f"/api/v1/vehiculos/{veh_id}").status_code == 204
    assert client.delete(f"/api/v1/mecanicos/{mec_obj['id']}").status_code == 204
    assert client.delete(f"/api/v1/clientes/{cli_obj['id']}").status_code == 204
