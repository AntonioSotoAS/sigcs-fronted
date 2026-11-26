/** Datos comunes de los formatos de P-SIS-02 (Mantenimiento de equipos informáticos). */
export const CABECERA_P_SIS_02 = {
  titulo:
    "PROCEDIMIENTO · MANTENIMIENTO DE EQUIPOS INFORMÁTICOS EN LOS JUZGADOS DE FAMILIA TRANSITORIO SUB ESPECIALIZADO EN VIOLENCIA CONTRA LA MUJER E INTEGRANTES DEL GRUPO FAMILIAR Y SEGUNDA SALA CIVIL CON COMPETENCIA EN VIOLENCIA CONTRA LAS MUJERES E INTEGRANTES DEL GRUPO FAMILIAR CORTE SUPERIOR DE JUSTICIA DEL SANTA",
  codigoProcedimiento: "P-SIS-02",
  version: "01",
}

export const PIE_SGC = {
  sistema: "Sistema de Gestión de la Calidad",
  leyenda: "Prohibida su reproducción sin autorización del Coordinador del SGC",
}

export const SEDES = ["Sede Central", "Del Santa"] as const

export const TIPOS_EQUIPO = [
  "CPU", "Monitor", "Teclado", "Mouse", "Estabilizador", "Supresor", "Impresora", "Multifuncional",
  "Etiquetera", "Escáner", "Laptop", "Televisor", "Lectora de código de barras", "Web cam", "Lectora de huella",
] as const
