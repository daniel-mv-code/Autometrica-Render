import os
import uuid
import shutil
from fastapi import APIRouter, Depends, status, HTTPException
from typing import List, Optional
from pydantic import BaseModel
from app import schemas, models
from app.services.ordenes_service import OrdenesService
from app.dependencies import get_ordenes_service, get_current_user

router = APIRouter(prefix="/ordenes", tags=["Ordenes"])


UPLOAD_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "..", "uploads")
os.makedirs(UPLOAD_DIR, exist_ok=True)


@router.get("/", response_model=List[schemas.OrdenServicioOut])
def listar_ordenes(
    filtros: schemas.FiltrosOrdenServicio = Depends(),
    service: OrdenesService = Depends(get_ordenes_service)
):
    return service.listar_ordenes(filtros)


@router.get("/numero/{numero_orden}", response_model=schemas.OrdenServicioOut)
def obtener_por_numero(numero_orden: str, service: OrdenesService = Depends(get_ordenes_service)):
    return service.obtener_por_numero_o_fallar(numero_orden)


@router.get("/{orden_id}", response_model=schemas.OrdenServicioOut)
def obtener_orden(orden_id: int, service: OrdenesService = Depends(get_ordenes_service)):
    return service.obtener_por_id_o_fallar(orden_id)


@router.post("/", response_model=schemas.OrdenServicioOut, status_code=status.HTTP_201_CREATED)
def crear_orden(data: schemas.OrdenServicioCreate, service: OrdenesService = Depends(get_ordenes_service)):
    return service.crear_orden(data)


@router.put("/{orden_id}", response_model=schemas.OrdenServicioOut)
def actualizar_orden(
    orden_id: int,
    data: schemas.OrdenServicioUpdate,
    service: OrdenesService = Depends(get_ordenes_service),
    usuario: Optional[models.Usuario] = Depends(get_current_user)
):
    usuario_id = usuario.id if usuario else None
    return service.actualizar_orden(orden_id, data, usuario_id=usuario_id)


class FotoUploadPayload(BaseModel):
    imagen_base64: Optional[str] = None
    url_foto: Optional[str] = None
    nombre_archivo: Optional[str] = None



@router.post("/{orden_id}/fotos", response_model=schemas.OrdenServicioOut)
def subir_foto_orden(
    orden_id: int,
    payload: FotoUploadPayload,
    service: OrdenesService = Depends(get_ordenes_service)
):
    """RF19: Sube una foto asociada a la orden (estado inicial, proceso o entrega final)."""
    import base64

    if payload.url_foto:
        return service.adjuntar_foto(orden_id, payload.url_foto)

    if payload.imagen_base64:
        datos = payload.imagen_base64
        ext = ".jpg"
        if "," in datos:
            header, datos = datos.split(",", 1)
            if "png" in header:
                ext = ".png"
            elif "webp" in header:
                ext = ".webp"
        try:
            contenido = base64.b64decode(datos, validate=True)
        except Exception:
            raise HTTPException(status_code=400, detail="Formato base64 de imagen inválido.")

        nombre_archivo = f"orden_{orden_id}_{uuid.uuid4().hex[:8]}{ext}"
        ruta_destino = os.path.join(UPLOAD_DIR, nombre_archivo)
        with open(ruta_destino, "wb") as f:
            f.write(contenido)
        url_generada = f"/uploads/{nombre_archivo}"
        return service.adjuntar_foto(orden_id, url_generada)

    raise HTTPException(status_code=400, detail="Debe proporcionar imagen_base64 o url_foto.")



@router.delete("/{orden_id}", status_code=status.HTTP_204_NO_CONTENT)
def eliminar_orden(orden_id: int, service: OrdenesService = Depends(get_ordenes_service)):
    service.eliminar_orden(orden_id)

