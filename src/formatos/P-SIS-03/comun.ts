/** Datos comunes de los formatos de P-SIS-03 (Gestión y respaldo de base de datos). */
export const CABECERA_P_SIS_03 = {
  titulo:
    "PROCEDIMIENTO · PROCEDIMIENTO DE GESTIÓN Y RESPALDO DE BASE DE DATOS EN EL SISTEMA DE GESTIÓN DE CALIDAD EN LA CORTE SUPERIOR DE JUSTICIA DEL SANTA",
  codigoProcedimiento: "P-SIS-03",
  version: "01",
}

export const PIE_SGC_03 = {
  sistema: "Sistema de Gestión de Calidad",
  leyenda: "Prohibida su reproducción sin autorización del Coordinador del SGC",
}

export const CRITICIDADES = ["Alta", "Media", "Baja"] as const
export const TIPOS_RESPALDO = ["Completo", "Diferencial", "Incremental", "Log de transacciones"] as const
export const PERIODICIDADES = ["Diario", "Semanal", "Quincenal", "Mensual"] as const

export type Satisfactorio = "SATISFACTORIO" | "NO_SATISFACTORIO"
export const OPCIONES_RESULTADO = [
  { valor: "SATISFACTORIO" as const, etiqueta: "Satisfactorio" },
  { valor: "NO_SATISFACTORIO" as const, etiqueta: "No satisfactorio" },
]
