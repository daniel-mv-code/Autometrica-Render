"""
Inicialización idempotente de talleres y usuarios desde variables de entorno o parámetros.
No contiene correos ni contraseñas quemadas en el código fuente.
"""
import json
from typing import Any, Dict, List, Optional
from sqlalchemy.orm import Session

from app import models, security
from app.core.constants import RolUsuario


def _asegurar_taller(db: Session, datos_taller: Dict[str, Any]) -> Optional[models.Taller]:
    """Obtiene o crea un taller según su código único."""
    codigo = (datos_taller.get("codigo_unico") or "").strip().upper()
    if not codigo:
        return db.query(models.Taller).first()

    taller = db.query(models.Taller).filter(models.Taller.codigo_unico == codigo).first()
    if taller:
        return taller

    taller = models.Taller(
        nombre=datos_taller.get("nombre", "Taller Principal"),
        codigo_unico=codigo,
        nit=datos_taller.get("nit"),
        telefono=datos_taller.get("telefono"),
        correo=datos_taller.get("correo"),
        direccion=datos_taller.get("direccion"),
        ciudad=datos_taller.get("ciudad"),
        activo=datos_taller.get("activo", True),
    )
    db.add(taller)
    db.commit()
    db.refresh(taller)
    return taller


def _asegurar_perfil_usuario(
    db: Session,
    usuario: models.Usuario,
    datos_usuario: Dict[str, Any],
    taller_defecto: Optional[models.Taller],
) -> None:
    """Crea el perfil complementario de mecánico o cliente si aún no existe."""
    if usuario.rol == RolUsuario.MECANICO.value:
        taller_id = usuario.taller_id or (taller_defecto.id if taller_defecto else None)
        if taller_id and not usuario.taller_id:
            usuario.taller_id = taller_id
            db.commit()
        if taller_id:
            mec = db.query(models.Mecanico).filter(models.Mecanico.usuario_id == usuario.id).first()
            if not mec:
                db.add(
                    models.Mecanico(
                        usuario_id=usuario.id,
                        taller_id=taller_id,
                        especialidad=datos_usuario.get("especialidad") or "Mecánica General",
                        activo=True,
                    )
                )
                db.commit()
    elif usuario.rol == RolUsuario.CLIENTE.value:
        cli = db.query(models.Cliente).filter(models.Cliente.usuario_id == usuario.id).first()
        if not cli:
            db.add(
                models.Cliente(
                    usuario_id=usuario.id,
                    cedula=datos_usuario.get("cedula"),
                    es_vip=bool(datos_usuario.get("es_vip", False)),
                    notas=datos_usuario.get("notas"),
                )
            )
            db.commit()


def crear_o_asegurar_usuario(
    db: Session,
    datos_usuario: Dict[str, Any],
    taller_defecto: Optional[models.Taller] = None,
) -> tuple[models.Usuario, bool]:
    """Crea un usuario si no existe por correo (idempotente) y devuelve (usuario, fue_creado)."""
    correo = (datos_usuario.get("correo") or "").strip().lower()
    if not correo:
        raise ValueError("El campo 'correo' es obligatorio para crear un usuario.")

    existente = db.query(models.Usuario).filter(models.Usuario.correo == correo).first()
    if existente:
        _asegurar_perfil_usuario(db, existente, datos_usuario, taller_defecto)
        return existente, False

    rol = (datos_usuario.get("rol") or RolUsuario.CLIENTE.value).strip().lower()
    if rol not in RolUsuario.valores():
        raise ValueError(f"Rol inválido '{rol}'. Permitidos: {RolUsuario.valores()}")

    password_plana = datos_usuario.get("password") or ""
    es_valida, msg_error = security.validar_complejidad_password(password_plana)
    if not es_valida:
        raise ValueError(f"Contraseña inválida para {correo}: {msg_error}")

    taller_id = datos_usuario.get("taller_id")
    if taller_id is None and rol in (RolUsuario.ADMIN.value, RolUsuario.MECANICO.value) and taller_defecto:
        taller_id = taller_defecto.id

    nuevo = models.Usuario(
        taller_id=taller_id,
        nombre_completo=datos_usuario.get("nombre_completo") or correo.split("@")[0],
        correo=correo,
        contrasena_hash=security.hash_password(password_plana),
        rol=rol,
        telefono=datos_usuario.get("telefono"),
        activo=bool(datos_usuario.get("activo", True)),
    )
    db.add(nuevo)
    db.commit()
    db.refresh(nuevo)

    _asegurar_perfil_usuario(db, nuevo, datos_usuario, taller_defecto)
    return nuevo, True


def inicializar_desde_config(
    db: Session,
    taller_json: str = "",
    users_json: str = "",
    solo_si_vacio: bool = True,
) -> Dict[str, Any]:
    """
    Carga taller y usuarios definidos en configuración externa (.env).
    Si no hay configuración provista, no inserta ningún dato.
    """
    if not users_json and not taller_json:
        return {"creados": 0, "existentes": 0, "omitido": True}

    if solo_si_vacio and db.query(models.Usuario).count() > 0:
        return {"creados": 0, "existentes": db.query(models.Usuario).count(), "omitido": True}

    taller_defecto: Optional[models.Taller] = None
    if taller_json:
        datos_taller = json.loads(taller_json)
        if isinstance(datos_taller, dict):
            taller_defecto = _asegurar_taller(db, datos_taller)

    creados = 0
    existentes = 0
    if users_json:
        lista_usuarios: List[Dict[str, Any]] = json.loads(users_json)
        for item in lista_usuarios:
            _, fue_creado = crear_o_asegurar_usuario(db, item, taller_defecto)
            if fue_creado:
                creados += 1
            else:
                existentes += 1

    return {"creados": creados, "existentes": existentes, "omitido": False}
