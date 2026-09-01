import { Navigate, Outlet } from "react-router-dom"

export function RequireUnidadGestion() {
  const activeUnidad = localStorage.getItem("active_unidad_gestion")

  const currentUser = (() => {
    try {
      const raw = localStorage.getItem("usuario")
      return raw ? JSON.parse(raw) : null
    } catch {
      return null
    }
  })()

  const isSuperAdmin =
    currentUser?.rol?.nombre?.toUpperCase() === "SUPERADMIN" ||
    currentUser?.rol?.nombre?.toUpperCase() === "SUPER ADMIN" ||
    currentUser?.rol?.nombre?.toUpperCase() === "SUPER_ADMIN" ||
    currentUser?.rol?.nombre?.toUpperCase() === "ADMINISTRADOR" ||
    currentUser?.rol?.nombre?.toUpperCase() === "ADMIN" ||
    !currentUser?.area?.id

  // Si no hay unidad seleccionada y NO es SuperAdmin, redirigir a selección
  if (!activeUnidad && !isSuperAdmin) {
    return <Navigate to="/seleccionar-unidad" replace />
  }

  return <Outlet />
}
