export const HORAS_CITA = [
  '08:00 AM',
  '09:30 AM',
  '11:00 AM',
  '02:00 PM',
  '04:00 PM',
];

export function formatearFechaLimpia(fechaStr) {
  if (!fechaStr) return '';
  const meses = [
    'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
    'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
  ];
  try {
    const partes = fechaStr.split('-');
    if (partes.length === 3) {
      const dia = Number.parseInt(partes[2], 10);
      const mesIndex = Number.parseInt(partes[1], 10) - 1;
      if (!Number.isNaN(dia) && mesIndex >= 0 && mesIndex < 12) {
        return `${dia} de ${meses[mesIndex]}`;
      }
    }
    return fechaStr;
  } catch {
    return fechaStr;
  }
}
