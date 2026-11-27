/** Datos comunes de los formatos de P-SIS-04 (Requerimiento y asignación de equipos informáticos). */
export const CABECERA_P_SIS_04 = {
  titulo:
    "PROCEDIMIENTO · PROCEDIMIENTO DE REQUERIMIENTO Y ASIGNACIÓN DE EQUIPOS INFORMÁTICOS EN EL SISTEMA DE GESTIÓN DE CALIDAD EN LA CORTE SUPERIOR DE JUSTICIA DEL SANTA",
  codigoProcedimiento: "P-SIS-04",
  version: "01",
}

export const PIE_SGC_04 = {
  sistema: "Sistema de Gestión de Calidad",
  leyenda: "Prohibida su reproducción sin autorización del Coordinador del SGC",
}

export const TIPOS_REQUERIMIENTO = ["Equipo nuevo", "Reemplazo de equipo", "Reasignación de equipo"] as const
export const EQUIPOS_REQUERIDOS = ["Computadora de escritorio", "Laptop", "Monitor", "Impresora", "Periférico"] as const
