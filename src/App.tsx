import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom"
import { LoginPage } from "@/pages/auth/login"
import { Dashboard } from "@/pages/dashboard/index"
import { UsuariosPage } from "@/pages/dashboard/usuarios/index"
import { UsuariosNuevoPage } from "@/pages/dashboard/usuarios/nuevo"
import { UsuariosEditarPage } from "@/pages/dashboard/usuarios/editar"
import { RolesPage } from "@/pages/dashboard/roles/index"
import { RolesNuevoPage } from "@/pages/dashboard/roles/nuevo"
import { RolesEditarPage } from "@/pages/dashboard/roles/editar"
import { AreasPage } from "@/pages/dashboard/areas/index"
import { AreasNuevoPage } from "@/pages/dashboard/areas/nuevo"
import { AreasEditarPage } from "@/pages/dashboard/areas/editar"
import { UnidadesGestionPage } from "@/pages/dashboard/unidades-gestion/index"
import { UnidadesGestionNuevoPage } from "@/pages/dashboard/unidades-gestion/nuevo"
import { UnidadesGestionEditarPage } from "@/pages/dashboard/unidades-gestion/editar"

import { ProtectedRoute, PublicRoute } from "@/components/protected-route"

function App() {
  return (
    <Router>
      <Routes>
        <Route element={<PublicRoute />}>
          <Route path="/" element={<LoginPage />} />
        </Route>

        <Route element={<ProtectedRoute />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/dashboard/usuarios" element={<UsuariosPage />} />
          <Route path="/dashboard/usuarios/nuevo" element={<UsuariosNuevoPage />} />
          <Route path="/dashboard/usuarios/editar/:id" element={<UsuariosEditarPage />} />
          <Route path="/dashboard/roles" element={<RolesPage />} />
          <Route path="/dashboard/roles/nuevo" element={<RolesNuevoPage />} />
          <Route path="/dashboard/roles/editar/:id" element={<RolesEditarPage />} />
          <Route path="/dashboard/areas" element={<AreasPage />} />
          <Route path="/dashboard/areas/nuevo" element={<AreasNuevoPage />} />
          <Route path="/dashboard/areas/editar/:id" element={<AreasEditarPage />} />
          <Route path="/dashboard/unidades-gestion" element={<UnidadesGestionPage />} />
          <Route path="/dashboard/unidades-gestion/nuevo" element={<UnidadesGestionNuevoPage />} />
          <Route path="/dashboard/unidades-gestion/:id/editar" element={<UnidadesGestionEditarPage />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  )
}

export default App