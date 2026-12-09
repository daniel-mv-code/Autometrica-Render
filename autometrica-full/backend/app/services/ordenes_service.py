"""
Servicio de Órdenes de Servicio para AutoMétrica.
Aplica SOLID (S) y (D): Encapsula reglas de negocio e interactúa a través del repositorio inyectado.
"""
from typing import List, Optional
from app import models, schemas, exceptions
from app.repositories.ordenes_repo import OrdenesRepository
from app.core.constants import EstadoOrden, CALIFICACION_MINIMA, CALIFICACION_MAXIMA


class OrdenesService:
    def __init__(self, repo: OrdenesRepository):
        self.repo = repo

    def _validar_calificacion(self, calificacion: Optional[int]) -> None:
        if calificacion is not None:
            if calificacion < CALIFICACION_MINIMA or calificacion > CALIFICACION_MAXIMA:
                raise exceptions.bad_request(
                    f"La calificacion debe ser entre {CALIFICACION_MINIMA} y {CALIFICACION_MAXIMA}"
                )

    def listar_ordenes(self, filtros: schemas.FiltrosOrdenServicio) -> List[models.OrdenServicio]:
        return self.repo.get_all(filtros)

    def obtener_por_id_o_fallar(self, orden_id: int) -> models.OrdenServicio:
        orden = self.repo.get_by_id(orden_id)
        if orden is None:
            raise exceptions.not_found("OrdenServicio", orden_id)
        return orden

    def obtener_por_numero_o_fallar(self, numero: str) -> models.OrdenServicio:
        orden = self.repo.get_by_numero(numero)
        if orden is None:
            raise exceptions.not_found("OrdenServicio numero", numero)
        return orden

    def crear_orden(self, data: schemas.OrdenServicioCreate) -> models.OrdenServicio:
        if data.estado not in EstadoOrden.valores():
            raise exceptions.valor_invalido("estado", EstadoOrden.valores())
        self._validar_calificacion(data.calificacion)

        existente = self.repo.get_by_numero(data.numero_orden)
        if existente:
            raise exceptions.already_exists("numero_orden", data.numero_orden)

        return self.repo.create(data)

    def actualizar_orden(self, orden_id: int, data: schemas.OrdenServicioUpdate, usuario_id: Optional[int] = None) -> models.OrdenServicio:
        orden = self.obtener_por_id_o_fallar(orden_id)
        estado_anterior = orden.estado
        cambios = data.model_dump(exclude_unset=True)

        if "estado" in cambios and cambios["estado"] not in EstadoOrden.valores():
            raise exceptions.valor_invalido("estado", EstadoOrden.valores())
        if "calificacion" in cambios:
            self._validar_calificacion(cambios["calificacion"])

        orden_actualizada = self.repo.update(orden, cambios)

        # RF21: Si cambió el estado, registrar en HistorialEstado y notificar al cliente (in-app y correo)
        if "estado" in cambios and cambios["estado"] != estado_anterior:
            nuevo_est = cambios["estado"]
            try:
                # 1. Registrar en historial de estados
                self.repo.db.add(models.HistorialEstado(
                    orden_id=orden_actualizada.id,
                    usuario_id=usuario_id,
                    estado_anterior=estado_anterior,
                    estado_nuevo=nuevo_est,
                    observacion=cambios.get("comentario_cliente") or f"Cambio de estado a {nuevo_est}"
                ))

                # 2. Generar notificación in-app (Mensaje) para el cliente
                cliente_usuario = None
                if orden_actualizada.cliente and orden_actualizada.cliente.usuario:
                    cliente_usuario = orden_actualizada.cliente.usuario

                remitente_id = usuario_id
                if not remitente_id:
                    admin_taller = self.repo.db.query(models.Usuario).filter(
                        models.Usuario.taller_id == orden_actualizada.taller_id,
                        models.Usuario.rol == "admin"
                    ).first()
                    remitente_id = admin_taller.id if admin_taller else (cliente_usuario.id if cliente_usuario else 1)

                veh_desc = ""
                if orden_actualizada.vehiculo:
                    v = orden_actualizada.vehiculo
                    veh_desc = f"{v.placa} ({v.marca} {v.modelo})"

                mensaje_notif = models.Mensaje(
                    taller_id=orden_actualizada.taller_id,
                    orden_id=orden_actualizada.id,
                    remitente_id=remitente_id,
                    asunto=f"Actualización de Orden #{orden_actualizada.numero_orden}: {nuevo_est}",
                    contenido=f"Tu orden #{orden_actualizada.numero_orden} para el vehículo {veh_desc} ha cambiado a: {nuevo_est}.",
                    leido=False
                )
                self.repo.db.add(mensaje_notif)
                self.repo.db.commit()

                # 3. Disparar correo electrónico de notificación al cliente si tiene correo
                if cliente_usuario and cliente_usuario.correo:
                    from app.services.email_service import enviar_correo_notificacion_estado
                    enviar_correo_notificacion_estado(
                        destinatario=cliente_usuario.correo,
                        nombre_cliente=cliente_usuario.nombre_completo or "Cliente",
                        numero_orden=orden_actualizada.numero_orden,
                        nuevo_estado=nuevo_est,
                        vehiculo_info=veh_desc,
                        observacion=cambios.get("diagnostico_tecnico") or ""
                    )
            except Exception as e:
                print(f"[Aviso RF21] Error registrando notificación de estado: {e}")

        return orden_actualizada

    def adjuntar_foto(self, orden_id: int, url_foto: str) -> models.OrdenServicio:
        """RF19: Asocia una nueva imagen/fotografía al registro fotográfico de la orden."""
        orden = self.obtener_por_id_o_fallar(orden_id)
        fotos_actuales = []
        if orden.fotos_urls:
            fotos_actuales = [f.strip() for f in orden.fotos_urls.split(",") if f.strip()]
        
        if url_foto not in fotos_actuales:
            fotos_actuales.append(url_foto)
            orden.fotos_urls = ",".join(fotos_actuales)
            self.repo.db.commit()
            self.repo.db.refresh(orden)
        return orden

    def eliminar_orden(self, orden_id: int) -> None:
        orden = self.obtener_por_id_o_fallar(orden_id)
        self.repo.delete(orden)

