"""
Script CLI para inicializar o registrar usuarios en la base de datos activa
leyendo la configuración desde el archivo .env (sin datos quemados en el código).

Uso:
  python seed_usuarios.py
  python seed_usuarios.py --correo ... --password ... --rol admin --nombre "..."
"""
import argparse
from app.database import Base, SessionLocal, engine, settings
from app.seed import crear_o_asegurar_usuario, inicializar_desde_config


def main() -> None:
    parser = argparse.ArgumentParser(description="Inicializar usuarios de AutoMétrica")
    parser.add_argument("--correo", help="Correo del usuario individual a crear")
    parser.add_argument("--password", help="Contraseña del usuario individual")
    parser.add_argument("--nombre", help="Nombre completo del usuario")
    parser.add_argument("--rol", choices=["admin", "mecanico", "cliente"], help="Rol del usuario")
    parser.add_argument("--telefono", default=None, help="Teléfono opcional")
    parser.add_argument("--especialidad", default=None, help="Especialidad si es mecánico")
    parser.add_argument("--forzar", action="store_true", help="Asegurar usuarios del .env aunque la tabla no esté vacía")
    args = parser.parse_args()

    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        if args.correo and args.password and args.rol:
            usuario, creado = crear_o_asegurar_usuario(
                db,
                {
                    "correo": args.correo,
                    "password": args.password,
                    "nombre_completo": args.nombre or args.correo,
                    "rol": args.rol,
                    "telefono": args.telefono,
                    "especialidad": args.especialidad,
                },
            )
            estado = "creado" if creado else "ya existía"
            print(f"[Seed] Usuario {usuario.correo} ({usuario.rol}) {estado}.")
        else:
            res = inicializar_desde_config(
                db,
                taller_json=settings.SEED_TALLER_JSON,
                users_json=settings.SEED_USERS_JSON,
                solo_si_vacio=not args.forzar,
            )
            print(f"[Seed] Resultado: {res}")
    finally:
        db.close()


if __name__ == "__main__":
    main()
