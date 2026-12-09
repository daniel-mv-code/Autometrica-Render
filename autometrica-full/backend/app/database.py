
from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker
import os
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    DATABASE_URL: str = "postgresql://postgres:1234@localhost:5432/autometrica_db"

    # Configuración SMTP (Gmail / otros)
    SMTP_HOST: str = "smtp.gmail.com"
    SMTP_PORT: int = 587
    SMTP_USER: str = ""
    SMTP_PASSWORD: str = ""
    SMTP_FROM_NAME: str = "AutoMétrica"
    SMTP_FROM_EMAIL: str = ""

    # Configuración SMS (Twilio)
    TWILIO_ACCOUNT_SID: str = ""
    TWILIO_AUTH_TOKEN: str = ""
    TWILIO_PHONE_NUMBER: str = ""

    # Configuración Resend
    RESEND_API_KEY: str = ""
    RESEND_FROM: str = "AutoMétrica <onboarding@resend.dev>"

    # Configuración opcional de inicialización
    SEED_TALLER_JSON: str = ""
    SEED_USERS_JSON: str = ""

    model_config = SettingsConfigDict(
        env_file=".env",
        extra="ignore"
    )


settings = Settings()

ON_RENDER = os.getenv("RENDER", "").lower() == "true"

# Verificar que Render tenga configurada la base de datos
if ON_RENDER and not os.getenv("DATABASE_URL"):
    raise RuntimeError("DATABASE_URL es obligatoria en Render")

# Normalizar la URL y especificar el controlador PostgreSQL
settings.DATABASE_URL = settings.DATABASE_URL.strip()

if settings.DATABASE_URL.startswith("postgres://"):
    settings.DATABASE_URL = settings.DATABASE_URL.replace(
        "postgres://", "postgresql://", 1
    )

if settings.DATABASE_URL.startswith("postgresql://"):
    settings.DATABASE_URL = settings.DATABASE_URL.replace(
        "postgresql://", "postgresql+psycopg2://", 1
    )

if ON_RENDER and not settings.DATABASE_URL.startswith("postgresql"):
    raise RuntimeError("Render requiere PostgreSQL")

# Configurar conexión con la base de datos
try:
    connect_args = (
        {"connect_timeout": 30}
        if settings.DATABASE_URL.startswith("postgresql")
        else {}
    )

    engine = create_engine(
        settings.DATABASE_URL,
        connect_args=connect_args,
        pool_pre_ping=True
    )

    # Verificar la conexión
    with engine.connect() as conn:
        pass

    print(
        f"[Base de Datos] Conectado exitosamente a {engine.dialect.name}.",
        flush=True
    )

except Exception as e:

    # Mostrar diagnóstico sin exponer credenciales
    print(
        f"[Base de Datos] Tipo de error: {type(e).__name__}",
        flush=True
    )

    original = getattr(e, "orig", e)
    mensaje = str(original).lower()

    causas = (
        "password authentication failed",
        "connection refused",
        "timeout",
        "could not translate host name",
        "does not exist",
        "no module named",
        "ssl",
        "invalid",
        "network is unreachable",
        "no route to host"
    )

    for causa in causas:
        if causa in mensaje:
            print(
                f"[Base de Datos] Diagnostico: {causa}",
                flush=True
            )

    # En Render no permitir fallback a SQLite
    if ON_RENDER:
        raise RuntimeError(
            "No se pudo conectar a PostgreSQL en Render"
        ) from None

    # Fallback únicamente para ejecución local
    print("[Base de Datos] No se pudo conectar a PostgreSQL")
    print("[Base de Datos] Activando fallback a SQLite local...")

    sqlite_url = "sqlite:///./autometrica_db.db"

    engine = create_engine(
        sqlite_url,
        connect_args={"check_same_thread": False}
    )


# Configuración de sesiones
SessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine
)

Base = declarative_base()


# Obtener una sesión de base de datos
def get_db():
    db = SessionLocal()

    try:
        yield db
    finally:
        db.close()
