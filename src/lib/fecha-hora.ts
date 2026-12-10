/** Fecha y hora de Lima (dd/mm/aaaa hh:mm). */
export const fechaHora = (iso?: string | null) =>
  iso ? new Date(iso).toLocaleString("es-PE", { timeZone: "America/Lima", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: false }) : ""
