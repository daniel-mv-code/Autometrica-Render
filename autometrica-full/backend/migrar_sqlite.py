"""Copia una SQLite privada a PostgreSQL vacío, sin cambiar hashes ni IDs."""
import argparse
from pathlib import Path
from sqlalchemy import create_engine, MetaData, select, func, text
from sqlalchemy.engine import URL
from app.database import Base, engine
from app import models


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("origen", type=Path)
    args = parser.parse_args()
    if not args.origen.is_file():
        raise SystemExit("No existe el archivo de origen")
    if engine.dialect.name != "postgresql":
        raise SystemExit("El destino debe ser PostgreSQL")
    source = create_engine(URL.create("sqlite", database=str(args.origen.resolve())))
    metadata = MetaData()
    metadata.reflect(bind=source)
    Base.metadata.create_all(engine)
    with source.connect() as src, engine.begin() as dst:
        for table in Base.metadata.sorted_tables:
            if dst.scalar(select(func.count()).select_from(table)):
                raise RuntimeError(f"Destino no vacío: {table.name}")
        for table in Base.metadata.sorted_tables:
            if table.name not in metadata.tables:
                raise RuntimeError(f"Falta tabla de origen: {table.name}")
            old = metadata.tables[table.name]
            rows = [dict(row) for row in src.execute(select(old)).mappings()]
            unknown = set(old.c.keys()) - set(table.c.keys())
            if unknown and rows:
                raise RuntimeError(f"Columnas no reconocidas en {table.name}: {unknown}")
            if rows:
                dst.execute(table.insert(), rows)
            for pk in table.primary_key.columns:
                if pk.autoincrement is not False:
                    seq = dst.scalar(text("SELECT pg_get_serial_sequence(:t, :c)"), {"t": table.name, "c": pk.name})
                    if seq:
                        maximum = dst.scalar(select(func.max(pk)))
                        dst.execute(text("SELECT setval(CAST(:seq AS regclass), :n, :used)"), {"seq": seq, "n": maximum or 1, "used": maximum is not None})
            print(f"{table.name}: {len(rows)} registros")
    print("Migración completada")

if __name__ == "__main__":
    main()
