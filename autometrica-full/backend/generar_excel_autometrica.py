"""
Generador de la versión actualizada de Requisitos Funcionales: requisitos_funcionales_autometrica.xlsx
Preserva estilos, fórmulas, diseño y estructura original, actualizando las evidencias técnicas con las mejoras de Clean Code, SOLID, JWT, Inventario y Pagos.
"""
import openpyxl
import os
import shutil

src_excel = r"Autometrica\Documentos Escritos\requisitos_funcionales_SIGTM_v3_completo.xlsx"
out_excel_1 = r"Autometrica\Documentos Escritos\requisitos_funcionales_autometrica.xlsx"
out_excel_2 = r"requisitos_funcionales_autometrica.xlsx"
out_excel_3 = r"C:\Users\SENA\Downloads\requisitos_funcionales_autometrica.xlsx"

wb = openpyxl.load_workbook(src_excel)

# 1. Hoja: Resumen y Métricas RF
if "Resumen y Métricas RF" in wb.sheetnames:
    ws = wb["Resumen y Métricas RF"]
    # Actualizar título si aplica
    ws.cell(1, 1).value = "CONSOLIDADO GENERAL Y AUDITORÍA TÉCNICA DE REQUISITOS FUNCIONALES — AutoMétrica"

    # Actualizaciones de Evidencias Técnicas
    # RF02 (Fila 15): Autenticación y token JWT
    ws.cell(15, 9).value = "Autenticación segura con JWT (PyJWT HS256) criptográfico de 24h, inyección automática Bearer en Axios, persistencia en localStorage y redirección por rol."

    # RF08 (Fila 21): Registro de piezas y descuento de inventario
    ws.cell(21, 9).value = "Vinculación de piezas a la orden y descuento automático de existencias en InventarioItem al aprobar el presupuesto (presupuestos.py)."

    # RF09 (Fila 22): Costos, presupuesto y facturación con abonos
    ws.cell(22, 9).value = "Cálculo automático de mano de obra, piezas y descuentos. Gestión de pagos acumulados y abonos parciales con estado 'Abonada' o 'Pagada'."

    # RF10 (Fila 23): Actualización de estado
    ws.cell(23, 9).value = "Actualización vía PUT /api/v1/ordenes/{id} con registro histórico en historial_estados y validación de reglas de negocio."

    # RF16 (Fila 29): Cierre de sesión seguro
    ws.cell(29, 9).value = "Botón 'Cerrar Sesión' en Sidebar que destruye el token JWT y credenciales en localStorage y redirige a /login."

    # RF23 (Fila 36): Control de stock y alertas
    ws.cell(36, 9).value = "Alertas de stock mínimo (/api/v1/inventario/alertas), filtrado multi-taller y actualización reactiva de stock con consumo de piezas."

    # RF30 (Fila 43): Multi-sede / Sucursales
    ws.cell(43, 9).value = "Aislamiento multi-sede reforzado con filtrado por taller_id en consultas base de inventario, clientes y órdenes."

# 2. Hoja: Historias de Usuario
if "Historias de Usuario" in wb.sheetnames:
    ws_hu = wb["Historias de Usuario"]
    ws_hu.cell(1, 1).value = "HISTORIAS DE USUARIO COMPLETAS — AutoMétrica (Método INVEST, HU01 a HU34)"

    for r in range(4, ws_hu.max_row + 1):
        hu_id = ws_hu.cell(r, 1).value
        if hu_id == "HU02":
            ws_hu.cell(r, 6).value = "Validar credenciales (correo/contraseña).\nGenerar token JWT firmado (HS256) con expiración de 24 horas.\nMostrar mensaje de error claro si son incorrectas."
        elif hu_id == "HU06":
            ws_hu.cell(r, 6).value = "Permitir seleccionar repuestos por orden o cotización.\nValidar disponibilidad de stock en inventario.\nDescontar automáticamente existencias de inventario al aprobar el presupuesto."
        elif hu_id == "HU17":
            ws_hu.cell(r, 6).value = "Generar factura a partir de orden de servicio.\nRegistrar pagos manuales o transferencias.\nCalcular sumatoria acumulada de pagos: marcar como 'Abonada' en pagos parciales y 'Pagada' al saldar el 100%."

# Guardar en las rutas requeridas
wb.save(out_excel_1)
wb.save(out_excel_2)
try:
    wb.save(out_excel_3)
except Exception as e:
    print("Aviso al guardar en descargas:", e)

print("Versión actualizada guardada exitosamente en:")
print("1.", out_excel_1)
print("2.", out_excel_2)
print("3.", out_excel_3)
