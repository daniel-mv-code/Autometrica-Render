"""
Pruebas unitarias para dependencias JWT/RBAC, excepciones, seguridad y servicios (email/SMS) con mocks.
"""
import hashlib
from types import SimpleNamespace
import pytest
from fastapi import HTTPException
from fastapi.security import HTTPAuthorizationCredentials

from app import dependencies, exceptions, models, security
from app.services import email_service, sms_service


def test_excepciones_http():
    assert exceptions.not_found("Orden", 5).status_code == 404
    assert exceptions.already_exists("correo", "a@b.com").status_code == 400
    assert exceptions.bad_request("error").status_code == 400
    assert exceptions.valor_invalido("rol", ["admin"]).status_code == 422
    assert exceptions.conflict("conflicto").status_code == 409


def test_security_hash_y_verify_variantes():
    # hash_password con vacío y ya hasheada
    assert security.hash_password("").startswith("$2b$")
    hashed = security.hash_password("ClaveSegura1!")
    assert security.hash_password(hashed) == hashed

    assert security.verify_password("", hashed) is False
    assert security.verify_password("ClaveSegura1!", "$2b$invalido") is False
    assert security.verify_password("plain123", "plain123") is True
    sha = hashlib.sha256(b"secreto").hexdigest()
    assert security.verify_password("secreto", sha) is True
    assert security.verify_password("otro", sha) is False


def test_dependencies_jwt_y_roles(db_session):
    assert dependencies.get_current_user(None, db_session) is None

    with pytest.raises(HTTPException) as exc:
        dependencies.get_current_user(HTTPAuthorizationCredentials(scheme="Bearer", credentials="invalido"), db_session)
    assert exc.value.status_code == 401

    with pytest.raises(HTTPException) as exc_req:
        dependencies.requerir_autenticacion(None)
    assert exc_req.value.status_code == 401

    user = models.Usuario(
        nombre_completo="Admin Test",
        correo="dep_admin@test.com",
        contrasena_hash=security.hash_password("ClaveSegura1!"),
        rol="admin",
    )
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)

    token = security.crear_access_token({"sub": str(user.id), "rol": "admin"})
    res_user = dependencies.get_current_user(
        HTTPAuthorizationCredentials(scheme="Bearer", credentials=token),
        db_session,
    )
    assert res_user.id == user.id
    assert dependencies.requerir_autenticacion(res_user).id == user.id

    checker_ok = dependencies.requerir_roles(["admin"])
    assert checker_ok(res_user).id == user.id

    checker_deny = dependencies.requerir_roles(["cliente"])
    with pytest.raises(HTTPException) as exc_role:
        checker_deny(res_user)
    assert exc_role.value.status_code == 403


def test_sms_service_formato_y_envio(monkeypatch):
    assert sms_service._formatear_telefono_colombia("") == ""
    assert sms_service._formatear_telefono_colombia("3138494523") == "+573138494523"
    assert sms_service._formatear_telefono_colombia("573138494523") == "+573138494523"
    assert sms_service._formatear_telefono_colombia("12345") == "+12345"
    assert sms_service._formatear_telefono_colombia("+573001112233") == "+573001112233"

    monkeypatch.setenv("TWILIO_ACCOUNT_SID", "")
    monkeypatch.setenv("TWILIO_AUTH_TOKEN", "")
    monkeypatch.setenv("TWILIO_PHONE_NUMBER", "")
    assert sms_service._enviar_sms_proceso("", "hola") is False
    assert sms_service._enviar_sms_proceso("3105556677", "Mensaje prueba") is True

    disparos = []
    monkeypatch.setattr(sms_service, "_despachar_sms_segundo_plano", lambda t, m: disparos.append((t, m)))
    sms_service.enviar_sms_bienvenida("", "Ana", "cliente")
    sms_service.enviar_sms_bienvenida("3105556677", "Ana Maria", "mecanico")
    assert len(disparos) == 1
    assert "Ana" in disparos[0][1]


def test_email_service_smtp_resend_y_plantillas(monkeypatch):
    class FakeSMTP:
        def __init__(self, *args, **kwargs):
            pass
        def __enter__(self):
            return self
        def __exit__(self, *args):
            return False
        def ehlo(self):
            pass
        def starttls(self, context=None):
            assert context is not None
        def login(self, u, p):
            pass
        def sendmail(self, frm, to, msg):
            pass

    monkeypatch.setattr(
        email_service,
        "_obtener_config_smtp",
        lambda: {
            "host": "smtp.test.com",
            "port": 587,
            "user": "u@test.com",
            "password": "secret",
            "from_name": "AutoMétrica",
            "from_email": "u@test.com",
            "configurado": True,
        },
    )
    monkeypatch.setattr(email_service.smtplib, "SMTP", FakeSMTP)
    assert email_service._enviar_email_smtp("dest@test.com", "Asunto", "<p>Hola</p>", "Hola") is True

    monkeypatch.setattr(
        email_service,
        "_obtener_config_smtp",
        lambda: {
            "host": "smtp.test.com",
            "port": 465,
            "user": "u@test.com",
            "password": "secret",
            "from_name": "AutoMétrica",
            "from_email": "u@test.com",
            "configurado": True,
        },
    )
    monkeypatch.setattr(email_service.smtplib, "SMTP_SSL", FakeSMTP)
    assert email_service._enviar_email_smtp("dest@test.com", "Asunto", "<p>Hola</p>", "Hola") is True

    monkeypatch.setattr(email_service, "_obtener_config_smtp", lambda: {"configurado": False})
    monkeypatch.setattr(email_service, "_obtener_config_resend", lambda: {"configurado": False})
    assert email_service._procesar_envio_email("a@b.com", "S", "<p>x</p>", "x") is False

    monkeypatch.setattr(email_service, "_obtener_config_resend", lambda: {"api_key": "re_123", "from_email": "a@b.com", "configurado": True})
    import resend
    monkeypatch.setattr(resend.Emails, "send", lambda params: SimpleNamespace(id="email_1"))
    assert email_service._enviar_email_resend("a@b.com", "S", "<p>x</p>", "x") is True
    assert email_service._procesar_envio_email("a@b.com", "S", "<p>x</p>", "x") is True

    enviados = []
    monkeypatch.setattr(email_service, "_despachar_en_segundo_plano", lambda fn, *a: enviados.append(a))
    email_service.enviar_correo_recuperacion("a@b.com", "Carlos", "http://link", "tok")
    email_service.enviar_correo_bienvenida("a@b.com", "Carlos", "mecanico", "Taller A", "TLR-1001")
    email_service.enviar_correo_notificacion_estado("a@b.com", "Carlos", "ORD-1", "En Reparación", "ABC123", "Todo bien")
    assert len(enviados) == 3

    # Fallos controlados SMTP / Resend / Fallback
    def _boom(*args, **kwargs):
        raise RuntimeError("Fallo de red")

    monkeypatch.setattr(email_service.smtplib, "SMTP", _boom)
    monkeypatch.setattr(
        email_service,
        "_obtener_config_smtp",
        lambda: {
            "host": "smtp.test.com",
            "port": 587,
            "user": "u@test.com",
            "password": "secret",
            "from_name": "AutoMétrica",
            "from_email": "u@test.com",
            "configurado": True,
        },
    )
    assert email_service._enviar_email_smtp("dest@test.com", "Asunto", "<p>Hola</p>", "Hola") is False
    monkeypatch.setattr(resend.Emails, "send", _boom)
    assert email_service._enviar_email_resend("a@b.com", "S", "<p>x</p>", "x") is False
    assert email_service._procesar_envio_email("a@b.com", "S", "<p>x</p>", "x") is False


def test_endpoints_sistema_y_limpieza(client, db_session, monkeypatch):
    from app import database
    monkeypatch.setattr(database, "SessionLocal", lambda: db_session)
    assert client.get("/").status_code == 200
    assert client.get("/health").status_code == 200
    res_limpiar = client.post("/api/v1/sistema/limpiar-base-datos")
    assert res_limpiar.status_code == 200
    body = res_limpiar.json()
    assert "mensaje" in body or "error" in body
