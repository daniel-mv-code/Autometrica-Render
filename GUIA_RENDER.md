# Despliegue de prueba en Render

No publicar datos reales: las rutas existentes aún requieren revisión de autorización.

1. Conservar el ZIP original y extraer su SQLite privada fuera del repositorio. Si la fuente real es PostgreSQL local, usar pg_dump/pg_restore en vez de SQLite.
2. Crear PostgreSQL en Render. Antes de desplegar el backend, desde backend instalar requirements y configurar DATABASE_URL con la URL externa de Render, RENDER=true y JWT_SECRET_KEY con un secreto aleatorio. Ejecutar `python migrar_sqlite.py RUTA_PRIVADA` solo si SQLite es la fuente elegida. El destino debe estar vacío. No subir la SQLite ni los secretos.
3. Backend Web Service: root directory `autometrica-full/backend`, build `pip install -r requirements.txt`, start `uvicorn app.main:app --host 0.0.0.0 --port $PORT`. Variables DATABASE_URL (URL interna), JWT_SECRET_KEY, CORS_ORIGINS (URL del frontend). Health check `/health`. No configurar seed si se migraron los usuarios.
4. Frontend Static Site: root `autometrica-full/frontend`, build `npm ci && npm run build`, publish `dist`, variable `VITE_API_URL` con URL HTTPS del backend sin /api/v1. Rewrite /* a /index.html.
5. Probar los cinco usuarios y reiniciar el servicio para comprobar persistencia. Los archivos de uploads necesitan almacenamiento persistente aparte. Verificar vigencia y backups del plan PostgreSQL.
