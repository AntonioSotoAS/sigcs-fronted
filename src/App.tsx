import {RequireVista} from '@/components/require-vista';
import {RequireSuperadmin} from '@/components/require-superadmin';
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom"
import { LoginPage } from "@/pages/auth/login"
import SeleccionarUnidadPage from "@/pages/seleccionar-unidad/index"
import { Dashboard } from "@/pages/inicio/index"
import { OrganigramaPage } from "@/pages/inicio/organigrama"
import { VisarIndicadoresPage } from "@/pages/inicio/visar-indicadores"
import { MisIndicadoresPage } from "@/pages/inicio/mis-indicadores"
import { VerificarVisadoPage } from "@/pages/verificar"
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
import { ProcesosNuevaVersionPage } from "@/pages/inicio/procesos/nueva-version"
import { FormatoPage } from "@/pages/inicio/formatos"
import { ConfiguracionProcedimientosPage } from "@/pages/inicio/configuracion/procedimientos"
import { ConfiguracionServiciosPage } from "@/pages/inicio/configuracion/servicios"
import { ConfiguracionOpcionesServicioPage } from "@/pages/inicio/configuracion/opciones-servicio"
import { ProcesoDetallePage } from "@/pages/inicio/procesos/detalle/index"
import { DocumentosPage } from "@/pages/inicio/documentos/index"
import { DocumentosNuevoPage } from "@/pages/inicio/documentos/nuevo"
import { DocumentosEditarPage } from "@/pages/inicio/documentos/editar"
import { TiposDocumentoPage } from "@/pages/inicio/tipos-documento/index"
import { AuditoriaLoginPage } from "@/pages/inicio/auditoria-login/index"

import { SolicitudesPage, SolicitudesInicio } from "@/pages/inicio/solicitudes/index"
import { SolicitudesNuevaPage } from "@/pages/inicio/solicitudes/nueva"
import { SolicitudesDetallePage } from "@/pages/inicio/solicitudes/detalle"
import { ExpedientesSijPage } from "@/pages/inicio/expedientes-sij"

import { ProtectedRoute, PublicRoute } from "@/components/protected-route"
import { RequireUnidadGestion } from "@/components/require-unidad-gestion"
import { RequirePermisos } from "@/components/require-permisos"

function App() {
  return (
    <Router>
      <Routes>
        {/* Verificación pública de visados (sin iniciar sesión) */}
        <Route path="/verificar" element={<VerificarVisadoPage />} />
        <Route path="/verificar/:codigo" element={<VerificarVisadoPage />} />
        <Route element={<PublicRoute />}>
          <Route path="/" element={<LoginPage />} />
        </Route>

        <Route element={<ProtectedRoute />}>
          <Route path="/seleccionar-unidad" element={<SeleccionarUnidadPage />} />

          <Route element={<RequireUnidadGestion />}>
            <Route path="/inicio" element={<Dashboard />} />
            <Route path="/inicio/organigrama" element={<OrganigramaPage />} />
            <Route path="/inicio/visar-indicadores" element={<VisarIndicadoresPage />} />
            <Route path="/inicio/mis-indicadores" element={<MisIndicadoresPage />} />
<Route element={<RequirePermisos permisos={['procedimientos.leer']} />}>
            <Route path="/inicio/estructura-areas" element={<EstructuraAreasPage />} />
</Route>
<Route element={<RequirePermisos permisos={['procedimientos.leer']} />}>
            <Route path="/inicio/cronogramas" element={<CronogramasPage />} />
</Route>
            <Route path="/inicio/cronograma" element={<Navigate to="/inicio/cronogramas" replace />} />
<Route element={<RequirePermisos permisos={['tareas.leer']} />}>
            <Route path="/inicio/tareas" element={<TareasPage />} />
</Route>
<Route element={<RequireSuperadmin />}>
            <Route path="/inicio/usuarios" element={<UsuariosPage />} />
</Route>
<Route element={<RequireSuperadmin />}>
            <Route path="/inicio/usuarios/nuevo" element={<UsuariosNuevoPage />} />
</Route>
<Route element={<RequireSuperadmin />}>
            <Route path="/inicio/usuarios/editar/:id" element={<UsuariosEditarPage />} />
</Route>
<Route element={<RequireSuperadmin />}>
            <Route path="/inicio/roles" element={<RolesPage />} />
</Route>
<Route element={<RequireSuperadmin />}>
            <Route path="/inicio/roles/nuevo" element={<RolesNuevoPage />} />
</Route>
<Route element={<RequireSuperadmin />}>
            <Route path="/inicio/roles/editar/:id" element={<RolesEditarPage />} />
</Route>
<Route element={<RequirePermisos alguno permisos={['gestion.roles.administrar','gestion.miembros.administrar']} />}>
            <Route path="/inicio/roles-vista" element={<RolesVistaPage />} />
</Route>
<Route element={<RequireSuperadmin />}>
            <Route path="/inicio/vistas-modulo" element={<VistasModuloPage />} />
</Route>
<Route element={<RequireSuperadmin />}>
            <Route path="/inicio/vistas-modulo/nuevo" element={<VistasModuloNuevoPage />} />
</Route>
<Route element={<RequireSuperadmin />}>
            <Route path="/inicio/vistas-modulo/editar/:id" element={<VistasModuloEditarPage />} />
</Route>
<Route element={<RequireSuperadmin />}>
            <Route path="/inicio/areas" element={<AreasPage />} />
</Route>
<Route element={<RequireSuperadmin />}>
            <Route path="/inicio/areas/nuevo" element={<AreasNuevoPage />} />
</Route>
<Route element={<RequireSuperadmin />}>
            <Route path="/inicio/areas/editar/:id" element={<AreasEditarPage />} />
</Route>
<Route element={<RequireSuperadmin />}>
            <Route path="/inicio/unidades-gestion" element={<UnidadesGestionPage />} />
</Route>
<Route element={<RequireSuperadmin />}>
            <Route path="/inicio/unidades-gestion/nuevo" element={<UnidadesGestionNuevoPage />} />
</Route>
<Route element={<RequireSuperadmin />}>
            <Route path="/inicio/unidades-gestion/:id/editar" element={<UnidadesGestionEditarPage />} />
</Route>
<Route element={<RequirePermisos permisos={['procedimientos.leer']} />}>
            <Route path="/inicio/procesos" element={<ProcesosPage />} />
</Route>
<Route element={<RequirePermisos permisos={['procedimientos.crear']} />}>
            <Route path="/inicio/procesos/nuevo" element={<ProcesosNuevoPage />} />
</Route>
<Route element={<RequirePermisos permisos={['procedimientos.leer', 'procedimientos.editar']} />}>
            <Route path="/inicio/procesos/editar/:id" element={<ProcesosEditarPage />} />
</Route>
<Route element={<RequirePermisos permisos={['procedimientos.leer', 'procedimientos.crear']} />}>
            <Route path="/inicio/procesos/nueva-version/:id" element={<ProcesosNuevaVersionPage />} />
</Route>
<Route element={<RequirePermisos permisos={['procedimientos.leer']} />}>
            <Route path="/inicio/formatos/:codigo/:revision" element={<FormatoPage />} />
</Route>
<Route element={<RequirePermisos alguno permisos={['procedimientos.crear', 'procedimientos.editar']} />}>
            <Route path="/inicio/configuracion/procedimientos" element={<ConfiguracionProcedimientosPage />} />
</Route>
<Route element={<RequirePermisos permisos={['procedimientos.editar']} />}>
            <Route path="/inicio/configuracion/servicios" element={<ConfiguracionServiciosPage />} />
</Route>
<Route element={<RequirePermisos permisos={['procedimientos.editar']} />}>
            <Route path="/inicio/configuracion/opciones-servicio" element={<ConfiguracionOpcionesServicioPage />} />
</Route>
<Route element={<RequirePermisos permisos={['procedimientos.leer']} />}>
            <Route path="/inicio/procesos/detalle/:id" element={<ProcesoDetallePage />} />
</Route>
<Route element={<RequireSuperadmin />}>
            <Route path="/inicio/tipos-documento" element={<TiposDocumentoPage />} />
</Route>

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
                <RequirePermisos permisos={['documentos.leer', 'documentos.editar']} />
              }
            >
              <Route
                path="/inicio/documentos/editar/:id"
                element={<DocumentosEditarPage />}
              />
            </Route>

<Route element={<RequireSuperadmin />}>
            <Route path="/inicio/auditoria-login" element={<AuditoriaLoginPage />} />
</Route>

            {/* Solicitudes y Requerimientos de Apoyo */}
            <Route path="/inicio/solicitudes" element={<SolicitudesInicio />} />
            <Route path="/inicio/solicitudes/enviadas" element={<Navigate to="/inicio/solicitudes/requerimientos" replace />} />
            <Route path="/inicio/solicitudes/requerimientos" element={<SolicitudesPage key="enviadas" modo="enviadas" />} />
            <Route path="/inicio/solicitudes/recibidas" element={<SolicitudesPage key="recibidas" modo="recibidas" />} />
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
            {/* «Pendientes» se unió al módulo Solicitudes */}
            <Route path="/inicio/solicitudes/pendientes" element={<Navigate to="/inicio/solicitudes/recibidas" replace />} />
            <Route path="/inicio/solicitudes/bandeja-area" element={<Navigate to="/inicio/solicitudes/recibidas?tab=pendiente-derivar" replace />} />

            {/* Flujo Principal Jurisdiccional Segunda Sala Civil (ODBC SIJ) */}
<Route element={<RequireVista url="/inicio/expedientes-sij" />}>
            <Route path="/inicio/expedientes-sij" element={<ExpedientesSijPage />} />
</Route>
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  )
}

export default App
