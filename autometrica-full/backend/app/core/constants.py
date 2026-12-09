"""
Constantes globales y Enums del sistema AutoMétrica.
Aplica Clean Code #1: Nombres reveladores y eliminación de números y strings mágicos.
"""
from enum import Enum


class RolUsuario(str, Enum):
    ADMIN = "admin"
    MECANICO = "mecanico"
    CLIENTE = "cliente"

    @classmethod
    def valores(cls) -> list[str]:
        return [rol.value for rol in cls]


class EstadoOrden(str, Enum):
    RECIBIDO = "Recibido"
    EN_DIAGNOSTICO = "En Diagnóstico"
    EN_REPARACION = "En Reparación"
    SERVICIO_FINALIZADO = "Servicio Finalizado"
    CANCELADO = "Cancelado"

    @classmethod
    def valores(cls) -> list[str]:
        return [estado.value for estado in cls]


# Reglas de negocio y validación de Orden de Servicio
CALIFICACION_MINIMA = 1
CALIFICACION_MAXIMA = 5

# Paginación estándar de consultas
PAGINACION_SKIP_DEFECTO = 0
PAGINACION_LIMITE_DEFECTO = 100

# Parámetros de seguridad y criptografía
PASSWORD_MIN_LONGITUD = 8
BCRYPT_ROUNDS = 12
BCRYPT_MAX_BYTES = 72

# Tokens y recuperación de contraseña
TOKEN_BYTES_SEGURIDAD = 24
TOKEN_EXPIRACION_MINUTOS = 30

# Autenticación JWT
import os
import secrets
JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY") or secrets.token_urlsafe(48)
if os.getenv("RENDER", "").lower() == "true" and not os.getenv("JWT_SECRET_KEY"):
    raise RuntimeError("JWT_SECRET_KEY es obligatoria en Render")
JWT_ALGORITHM = "HS256"
JWT_ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 24  # 24 Horas de sesión
