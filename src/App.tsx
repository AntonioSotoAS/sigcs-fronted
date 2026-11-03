import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom"
import { LoginPage } from "@/pages/auth/login"
import SeleccionarUnidadPage from "@/pages/seleccionar-unidad/index"
import { Dashboard } from "@/pages/inicio/index"
import { CronogramasPage } from "@/pages/inicio/cronogramas/index"
import { TareasPage } from "@/pages/inicio/tareas/index"
import { UsuariosPage } from "@/pages/inicio/usuarios/index"
import { UsuariosNuevoPage } from "@/pages/inicio/usuarios/nuevo"
import { UsuariosEditarPage } from "@/pages/inicio/usuarios/editar"
import { RolesPage } from "@/pages/inicio/roles/index"
import { RolesNuevoPage } from "@/pages/inicio/roles/nuevo"
import { RolesEditarPage } from "@/pages/inicio/roles/editar"
import { RolesVistaPage } from "@/pages/inicio/roles-vista/index"
import { VistasModuloPage } from "@/pages/inicio/vistas-modulo/index"
import { VistasModuloNuevoPage } from "@/pages/inicio/vistas-modulo/nuevo"
import { VistasModuloEditarPage } from "@/pages/inicio/vistas-modulo/editar"
import { AreasPage } from "@/pages/inicio/areas/index"
import { AreasNuevoPage } from "@/pages/inicio/areas/nuevo"
import { AreasEditarPage } from "@/pages/inicio/areas/editar"
import { EstructuraAreasPage } from "@/pages/inicio/estructura-areas/index"
import { UnidadesGestionPage } from "@/pages/inicio/unidades-gestion/index"
import { UnidadesGestionNuevoPage } from "@/pages/inicio/unidades-gestion/nuevo"
import { UnidadesGestionEditarPage } from "@/pages/inicio/unidades-gestion/editar"
import { ProcesosPage } from "@/pages/inicio/procesos/index"
import { ProcesosNuevoPage } from "@/pages/inicio/procesos/nuevo"
import { ProcesosEditarPage } from "@/pages/inicio/procesos/editar"
import { ProcesoDetallePage } from "@/pages/inicio/procesos/detalle/index"
import { DocumentosPage } from "@/pages/inicio/documentos/index"
import { DocumentosNuevoPage } from "@/pages/inicio/documentos/nuevo"
import { DocumentosEditarPage } from "@/pages/inicio/documentos/editar"
import { TiposDocumentoPage } from "@/pages/inicio/tipos-documento/index"
import { AuditoriaLoginPage } from "@/pages/inicio/auditoria-login/index"

import { SolicitudesPage } from "@/pages/inicio/solicitudes/index"
import { SolicitudesNuevaPage } from "@/pages/inicio/solicitudes/nueva"
import { SolicitudesDetallePage } from "@/pages/inicio/solicitudes/detalle"
import { MisPendientesPage } from "@/pages/inicio/solicitudes/pendientes"
import { BandejaAreaPage } from "@/pages/inicio/solicitudes/bandeja-area"
import { ExpedientesSijPage } from "@/pages/inicio/expedientes-sij"

import { ProtectedRoute, PublicRoute } from "@/components/protected-route"
import { RequireUnidadGestion } from "@/components/require-unidad-gestion"
import { RequirePermisos } from "@/components/require-permisos"

function App() {
  return (
    <Router>
      <Routes>
        <Route element={<PublicRoute />}>
          <Route path="/" element={<LoginPage />} />
        </Route>

        <Route element={<ProtectedRoute />}>
          <Route path="/seleccionar-unidad" element={<SeleccionarUnidadPage />} />

          <Route element={<RequireUnidadGestion />}>
            <Route path="/inicio" element={<Dashboard />} />
            <Route path="/inicio/estructura-areas" element={<EstructuraAreasPage />} />
            <Route path="/inicio/cronogramas" element={<CronogramasPage />} />
            <Route path="/inicio/cronograma" element={<Navigate to="/inicio/cronogramas" replace />} />
            <Route path="/inicio/tareas" element={<TareasPage />} />
            <Route path="/inicio/usuarios" element={<UsuariosPage />} />
            <Route path="/inicio/usuarios/nuevo" element={<UsuariosNuevoPage />} />
            <Route path="/inicio/usuarios/editar/:id" element={<UsuariosEditarPage />} />
            <Route path="/inicio/roles" element={<RolesPage />} />
            <Route path="/inicio/roles/nuevo" element={<RolesNuevoPage />} />
            <Route path="/inicio/roles/editar/:id" element={<RolesEditarPage />} />
            <Route path="/inicio/roles-vista" element={<RolesVistaPage />} />
            <Route path="/inicio/vistas-modulo" element={<VistasModuloPage />} />
            <Route path="/inicio/vistas-modulo/nuevo" element={<VistasModuloNuevoPage />} />
            <Route path="/inicio/vistas-modulo/editar/:id" element={<VistasModuloEditarPage />} />
            <Route path="/inicio/areas" element={<AreasPage />} />
            <Route path="/inicio/areas/nuevo" element={<AreasNuevoPage />} />
            <Route path="/inicio/areas/editar/:id" element={<AreasEditarPage />} />
            <Route path="/inicio/unidades-gestion" element={<UnidadesGestionPage />} />
            <Route path="/inicio/unidades-gestion/nuevo" element={<UnidadesGestionNuevoPage />} />
            <Route path="/inicio/unidades-gestion/:id/editar" element={<UnidadesGestionEditarPage />} />
            <Route path="/inicio/procesos" element={<ProcesosPage />} />
            <Route path="/inicio/procesos/nuevo" element={<ProcesosNuevoPage />} />
            <Route path="/inicio/procesos/editar/:id" element={<ProcesosEditarPage />} />
            <Route path="/inicio/procesos/detalle/:id" element={<ProcesoDetallePage />} />
            <Route path="/inicio/tipos-documento" element={<TiposDocumentoPage />} />

            <Route
              element={
                <RequirePermisos permisos={['documentos.leer']} />
              }
            >
              <Route
                path="/inicio/documentos"
                element={<DocumentosPage />}
              />
            </Route>

            <Route
              element={
                <RequirePermisos permisos={['documentos.crear']} />
              }
            >
              <Route
                path="/inicio/documentos/nuevo"
                element={<DocumentosNuevoPage />}
              />
            </Route>

            <Route
              element={
                <RequirePermisos permisos={['documentos.editar']} />
              }
            >
              <Route
                path="/inicio/documentos/editar/:id"
                element={<DocumentosEditarPage />}
              />
            </Route>

            <Route path="/inicio/auditoria-login" element={<AuditoriaLoginPage />} />

            {/* Solicitudes y Requerimientos de Apoyo */}
            <Route path="/inicio/solicitudes" element={<SolicitudesPage />} />
            <Route
              element={
                <RequirePermisos permisos={['solicitudes.crear']} />
              }
            >
              <Route
                path="/inicio/solicitudes/nueva"
                element={<SolicitudesNuevaPage />}
              />
            </Route>
            <Route path="/inicio/solicitudes/:id" element={<SolicitudesDetallePage />} />
            <Route path="/inicio/solicitudes/pendientes" element={<MisPendientesPage />} />
            <Route path="/inicio/solicitudes/bandeja-area" element={<BandejaAreaPage />} />

            {/* Flujo Principal Jurisdiccional Segunda Sala Civil (ODBC SIJ) */}
            <Route path="/inicio/expedientes-sij" element={<ExpedientesSijPage />} />
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  )
}

export default App
