import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(
    title="Autometrica API",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[x.strip() for x in os.getenv("CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173").split(",") if x.strip()],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

from app.database import engine, Base
from app.routers import (
    talleres,
    usuarios,
    clientes,
    vehiculos,
    mecanicos,
    tipos_reparacion,
    ordenes,
    repuestos,
    historial_estados,
    mensajes,
    proximos_servicios,
    reportes_ingresos,
    contactos_web,
    citas,
    inventario,
    presupuestos,
    facturas,
    proveedores,
    audit_logs,
)

# Crear tablas si no existen y verificar columnas requeridas
try:
    Base.metadata.create_all(bind=engine)
    
    # Migración de columnas adicionales en tablas existentes si aplica
    from sqlalchemy import text
    with engine.begin() as conn:
        try:
            conn.execute(text("ALTER TABLE talleres ADD COLUMN IF NOT EXISTS codigo_unico VARCHAR(30);"))
            conn.execute(text("ALTER TABLE tipos_reparacion ADD COLUMN IF NOT EXISTS mecanico_id INTEGER;"))
            conn.execute(text("ALTER TABLE tipos_reparacion ADD COLUMN IF NOT EXISTS precio_base NUMERIC(10, 2) DEFAULT 0;"))
            conn.execute(text("ALTER TABLE tipos_reparacion ADD COLUMN IF NOT EXISTS tiempo_estimado_min INTEGER DEFAULT 60;"))
            conn.execute(text("ALTER TABLE ordenes_servicio ADD COLUMN IF NOT EXISTS garantia_dias INTEGER DEFAULT 0;"))
            conn.execute(text("ALTER TABLE ordenes_servicio ADD COLUMN IF NOT EXISTS garantia_vencimiento DATE;"))
            conn.execute(text("ALTER TABLE ordenes_servicio ADD COLUMN IF NOT EXISTS tiempo_inicio TIMESTAMP;"))
            conn.execute(text("ALTER TABLE ordenes_servicio ADD COLUMN IF NOT EXISTS tiempo_fin TIMESTAMP;"))
            conn.execute(text("ALTER TABLE ordenes_servicio ADD COLUMN IF NOT EXISTS tiempo_total_minutos INTEGER DEFAULT 0;"))
            conn.execute(text("ALTER TABLE ordenes_servicio ADD COLUMN IF NOT EXISTS fotos_urls TEXT;"))
            conn.execute(text("ALTER TABLE presupuestos ADD COLUMN IF NOT EXISTS taller_id INTEGER;"))
            conn.execute(text("ALTER TABLE presupuestos ADD COLUMN IF NOT EXISTS vehiculo_id INTEGER;"))
            conn.execute(text("ALTER TABLE presupuestos ADD COLUMN IF NOT EXISTS cliente_id INTEGER;"))
            conn.execute(text("ALTER TABLE presupuestos ADD COLUMN IF NOT EXISTS mecanico_id INTEGER;"))
            conn.execute(text("ALTER TABLE presupuestos ALTER COLUMN orden_id DROP NOT NULL;"))
        except Exception as _e:
            pass

    print("[Base de Datos] Esquemas y tablas sincronizados correctamente (sin datos quemados).")

    import sys
    if "pytest" not in sys.modules:
        from app.database import SessionLocal, settings
        from app.seed import inicializar_desde_config
        if settings.SEED_USERS_JSON or settings.SEED_TALLER_JSON:
            _db_seed = SessionLocal()
            try:
                inicializar_desde_config(
                    _db_seed,
                    taller_json=settings.SEED_TALLER_JSON,
                    users_json=settings.SEED_USERS_JSON,
                    solo_si_vacio=True,
                )
            finally:
                _db_seed.close()

except Exception as e:
    if os.getenv("RENDER", "").lower() == "true":
        raise RuntimeError("Falló la inicialización de la base de datos") from None
    print(f"[Advertencia] No se pudo conectar a la base de datos al iniciar: {e}")

PREFIX = "/api/v1"

app.include_router(talleres.router, prefix=PREFIX)
app.include_router(usuarios.router, prefix=PREFIX)
app.include_router(clientes.router, prefix=PREFIX)
app.include_router(vehiculos.router, prefix=PREFIX)
app.include_router(mecanicos.router, prefix=PREFIX)
app.include_router(tipos_reparacion.router, prefix=PREFIX)
app.include_router(ordenes.router, prefix=PREFIX)
app.include_router(repuestos.router, prefix=PREFIX)
app.include_router(historial_estados.router, prefix=PREFIX)
app.include_router(mensajes.router, prefix=PREFIX)
app.include_router(proximos_servicios.router, prefix=PREFIX)
app.include_router(reportes_ingresos.router, prefix=PREFIX)
app.include_router(contactos_web.router, prefix=PREFIX)
app.include_router(citas.router, prefix=PREFIX)
app.include_router(inventario.router, prefix=PREFIX)
app.include_router(presupuestos.router, prefix=PREFIX)
app.include_router(facturas.router, prefix=PREFIX)
app.include_router(proveedores.router, prefix=PREFIX)
app.include_router(audit_logs.router, prefix=PREFIX)

# Montar carpeta pública para fotos del vehículo (RF19)
import os
from fastapi.staticfiles import StaticFiles
uploads_path = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "uploads")
os.makedirs(uploads_path, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=uploads_path), name="uploads")


@app.get("/")

def root():
    return {"mensaje": "Autometrica API funcionando", "docs": "/docs"}


@app.get("/health")
def health():
    return {"status": "ok"}


