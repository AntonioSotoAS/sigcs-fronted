/** Leyenda oficial del formulario P-04-2017-GI-GG-PJ-F-05 (Anexo 6 de P-SIS-01). */

export const SERVICIOS_SISTEMAS = [
  { cod: "01", nombre: "Red", tipo: "Servicio", descripcion: "Red Novell" },
  { cod: "02", nombre: "Correo", tipo: "Servicio", descripcion: "Correo Groupwise" },
  { cod: "03", nombre: "Internet", tipo: "Servicio", descripcion: "Internet" },
  { cod: "04", nombre: "SIGOB", tipo: "Sistema", descripcion: "Sistema de Gestión para la Gobernabilidad" },
  { cod: "05", nombre: "SINOE", tipo: "Sistema", descripcion: "Sistema de Notificaciones Electrónicas" },
  { cod: "06", nombre: "SISRENV", tipo: "Sistema", descripcion: "Sistemas de Rendición de Viáticos" },
  { cod: "07", nombre: "SISMOV", tipo: "Sistema", descripcion: "Sistema de Movilidad" },
  { cod: "08", nombre: "Libro de Reclamaciones", tipo: "Sistema", descripcion: "Libro de Reclamaciones" },
  { cod: "09", nombre: "Portal Web", tipo: "Sistema", descripcion: "Portal Web" },
  { cod: "10", nombre: "Intranet", tipo: "Sistema", descripcion: "Intranet" },
  { cod: "11", nombre: "SICAPE", tipo: "Sistema", descripcion: "Sistema de Control de Asistencia y Permanencia" },
  { cod: "12", nombre: "SIGA PJ", tipo: "Sistema", descripcion: "Sistema Integrado de Gestión Administrativa" },
  { cod: "13", nombre: "Peritos Contables NLPT", tipo: "Sistema", descripcion: "Sistema de Peritos Contables NLPT" },
] as const

export const ACCIONES = [
  { cod: "01", nombre: "Creación" },
  { cod: "02", nombre: "Actualización" },
  { cod: "03", nombre: "Baja" },
  { cod: "04", nombre: "Cambio de clave" },
  { cod: "05", nombre: "Reactivación" },
  { cod: "06", nombre: "Cambio de perfil" },
  { cod: "07", nombre: "Rotación" },
  { cod: "08", nombre: "Modificación de directorio - SIGOB" },
  { cod: "09", nombre: "Reemplazo - SIGOB" },
] as const

/** Sugerencias de perfil por sistema (resumen de la leyenda (2)). */
export const PERFILES: Record<string, string[]> = {
  Internet: ["Restringido", "Superior", "Soporte (solo personal informático)"],
  Correo: ["Básico", "Recepción de correos externos", "Envío masivo", "Ampliar capacidad de adjunto"],
  SIGOB: ["Programación y gestión", "Centro de gestión", "Monitoreo de actores y temas"],
  SINOE: ["Operador", "Administrador"],
  SISRENV: ["Administrador UE", "Comisionado", "Jefe de oficina", "Consulta"],
  SISMOV: ["Comisionado", "Jefe de oficina", "GAF"],
  "Libro de Reclamaciones": ["Libro de reclamaciones"],
  "Portal Web": ["ContentAutors", "SiteAdmins", "ContentApprovers"],
  SICAPE: ["Administrador", "Jefe", "Operador", "Soporte", "Trabajador"],
  "SIGA PJ": ["Presupuesto", "Jefe logística", "Asistente logística", "Jefe almacén", "Asistente almacén", "Control patrimonial", "Jefe contabilidad", "Asistente contabilidad", "Jefe tesorería", "Caja chica", "Recaudación", "Personal", "Consultas"],
}
