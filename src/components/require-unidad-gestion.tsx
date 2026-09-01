import { Navigate, Outlet } from "react-router-dom"

export function RequireUnidadGestion() {
  const activeUnidad = localStorage.getItem("active_unidad_gestion")

  if (!activeUnidad) {
    return <Navigate to="/seleccionar-unidad" replace />
  }

  return <Outlet />
}
