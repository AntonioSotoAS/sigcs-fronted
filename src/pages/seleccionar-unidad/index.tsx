import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { useGetMisUnidadesGestionQuery } from "@/modules/unidad-gestion/api/unidadGestionApi"
import { type UnidadGestion } from "@/modules/unidad-gestion/types"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Building2, ArrowRight, Calendar, ShieldCheck, LogOut, Sparkles } from "lucide-react"
import toast from "react-hot-toast"
import { useAppDispatch, useAppSelector } from "@/store/hooks"
import { logout } from "@/modules/auth/store/authSlice"
import { baseApi } from "@/store/api/baseApi"
import { esSuperadmin } from "@/modules/auth/utils/es-superadmin"

export default function SeleccionarUnidadPage() {
  const navigate = useNavigate()
  const dispatch = useAppDispatch()
  const {
    data: unidades = [],
    isLoading,
    isFetching,
    isError,
    refetch,
  } = useGetMisUnidadesGestionQuery(undefined, {
    refetchOnMountOrArgChange: true,
  })
  const [selectedId, setSelectedId] = useState<number | null>(null)

  const currentUser = useAppSelector(
    (state) => state.auth.user,
  )

  const isSuperAdmin = esSuperadmin(currentUser)

  const handleSelectUnidad = (unidad: UnidadGestion) => {
    const autorizada = unidades.find(
      (item) => item.id === unidad.id && item.activo,
    )

    if (isFetching || isError || !autorizada) {
      toast.error(
        'No se pudo validar el acceso a esta gestión.',
      )
      return
    }

    localStorage.setItem(
      'active_unidad_gestion',
      JSON.stringify(autorizada),
    )

    // Elimina resultados correspondientes a la gestión anterior.
    dispatch(baseApi.util.resetApiState())

    toast.success(`Unidad activa: ${autorizada.nombre}`)
    navigate('/inicio', { replace: true })
  }

  const handleContinueWithoutUnidad = () => {
    if (!isSuperAdmin) {
      return
    }

    localStorage.removeItem('active_unidad_gestion')
    dispatch(baseApi.util.resetApiState())

    navigate('/inicio', { replace: true })
  }

  const handleLogout = () => {
    localStorage.removeItem("active_unidad_gestion")
    dispatch(logout())
    toast.success("Sesión cerrada correctamente")
    navigate("/", { replace: true })
  }

  return (
    <div className="min-h-screen bg-slate-50/60 dark:bg-slate-950 text-foreground flex flex-col justify-between relative overflow-hidden">
      {/* Fondo sutil */}
      <div className="absolute -top-40 -left-40 w-96 h-96 bg-red-500/10 dark:bg-red-600/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-red-700/10 dark:bg-red-900/10 rounded-full blur-3xl pointer-events-none" />

      {/* Header */}
      <header className="p-4 md:p-6 flex items-center justify-between border-b bg-card/80 dark:bg-slate-950/80 backdrop-blur-md relative z-10 shadow-2xs">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-red-700 text-white font-bold shadow-xs">
            <Building2 className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-base md:text-lg font-bold tracking-tight text-foreground">SIGCS - Poder Judicial</h1>
            <p className="text-xs text-muted-foreground">Sistema de Gestión de Calidad Sección Especializada</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {isSuperAdmin && (
            <Button
              variant="default"
              size="sm"
              onClick={handleContinueWithoutUnidad}
              className="gap-2 bg-red-700 hover:bg-red-800 text-white font-semibold text-xs shadow-xs"
            >
              <ShieldCheck className="h-4 w-4" />
              Acceder a Consola General (SuperAdmin)
            </Button>
          )}

          <Button
            variant="outline"
            size="sm"
            onClick={handleLogout}
            className="gap-2 border-slate-300 dark:border-slate-800 text-muted-foreground hover:text-foreground hover:bg-accent"
          >
            <LogOut className="h-4 w-4 text-red-600" />
            Cerrar Sesión
          </Button>
        </div>
      </header>

      {/* Contenido principal */}
      <main className="flex-1 max-w-6xl w-full mx-auto p-6 md:p-12 flex flex-col justify-center relative z-10">
        <div className="text-center max-w-2xl mx-auto space-y-3 mb-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-400 border border-red-200 dark:border-red-900/50 text-xs font-semibold uppercase tracking-wider">
            <Sparkles className="h-3.5 w-3.5" />
            Bienvenido al Sistema
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-foreground tracking-tight">
            Selecciona tu Unidad de Gestión de Calidad
          </h2>
          <p className="text-muted-foreground text-xs sm:text-sm leading-relaxed">
            Elige la unidad de gestión con la que trabajarás en esta sesión. Todo documento y procedimiento se asociará a esta selección.
          </p>
        </div>

        {/* Carga */}
        {isLoading && (
          <div className="flex justify-center items-center py-16">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-red-700" />
          </div>
        )}

        {isError && (
          <div className="space-y-3 rounded-xl border p-6 text-center">
            <p>No se pudieron consultar tus gestiones.</p>

            <Button
              variant="outline"
              onClick={() => void refetch()}
              disabled={isFetching}
            >
              Reintentar
            </Button>
          </div>
        )}

        {/* Estado 0 unidades */}
        {!isLoading && !isFetching && !isError && unidades.length === 0 && (
          <div className="text-center py-10 max-w-md mx-auto bg-card border rounded-2xl p-8 shadow-xs space-y-4">
            <Building2 className="h-12 w-12 text-muted-foreground mx-auto" />
            <h3 className="font-bold text-lg text-foreground">No hay Unidades de Gestión registradas</h3>
            <p className="text-xs text-muted-foreground">
              {isSuperAdmin
                ? "Como Administrador, puedes ingresar directamente para crear la primera Unidad de Gestión de Calidad."
                : "Contacta al administrador para que registre tu Unidad de Gestión."}
            </p>
            {isSuperAdmin && (
              <Button
                onClick={handleContinueWithoutUnidad}
                className="w-full bg-red-700 hover:bg-red-800 text-white font-semibold gap-2"
              >
                Ingresar a Consola de Administración
                <ArrowRight className="h-4 w-4" />
              </Button>
            )}
          </div>
        )}

        {/* Grid de Cards */}
        {!isLoading && unidades.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {unidades.map((ug) => {
              const isSelected = selectedId === ug.id

              return (
                <Card
                  key={ug.id}
                  onClick={() => setSelectedId(ug.id)}
                  className={`group relative overflow-hidden transition-all duration-300 cursor-pointer border backdrop-blur-xl ${
                    isSelected
                      ? "bg-red-50/50 dark:bg-red-950/30 border-red-600 shadow-md ring-2 ring-red-600/20 scale-[1.02]"
                      : "bg-card hover:bg-accent/40 border-border hover:border-red-600/40 hover:shadow-md"
                  }`}
                >
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <Badge className="font-mono font-bold bg-red-700 text-white border-0 text-xs px-2.5 py-0.5 shadow-2xs">
                        {ug.codigo}
                      </Badge>
                      <Badge variant="outline" className="text-[11px] font-bold bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/30 dark:text-amber-400 dark:border-amber-900/50">
                        <Calendar className="h-3 w-3 mr-1" />
                        ISO {ug.anioISO || 2026}
                      </Badge>
                    </div>

                    <CardTitle className="text-base font-bold text-foreground group-hover:text-red-700 transition-colors">
                      {ug.nombre}
                    </CardTitle>

                    {ug.descripcion && (
                      <CardDescription className="text-xs text-muted-foreground line-clamp-2 mt-1">
                        {ug.descripcion}
                      </CardDescription>
                    )}
                  </CardHeader>

                  <CardContent className="space-y-4 pt-0">
                    {ug.alcances && ug.alcances.length > 0 && (
                      <div className="p-2.5 rounded-xl bg-muted/40 border text-xs space-y-1">
                        <div className="flex items-center gap-1.5 font-bold text-foreground uppercase tracking-wider text-[10px]">
                          <ShieldCheck className="h-3.5 w-3.5 text-amber-600" />
                          Servicios en el Alcance ({ug.alcances.length})
                        </div>
                        <p className="text-xs text-muted-foreground truncate">
                          {ug.alcances.map((a) => a.servicio).join(" • ")}
                        </p>
                      </div>
                    )}

                    <Button
                      onClick={(e) => {
                        e.stopPropagation()
                        handleSelectUnidad(ug)
                      }}
                      className={`w-full font-semibold gap-2 transition-all ${
                        isSelected
                          ? "bg-red-700 hover:bg-red-800 text-white shadow-xs"
                          : "bg-red-700 hover:bg-red-800 text-white shadow-xs"
                      }`}
                    >
                      <span>Ingresar a esta Unidad</span>
                      <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
                    </Button>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        )}
      </main>

      <footer className="p-4 text-center text-xs text-muted-foreground border-t bg-card/40 backdrop-blur-xs relative z-10">
        Corte Superior de Justicia del Santa &copy; {new Date().getFullYear()} — Sistema Integrado de Gestión de Calidad
      </footer>
    </div>
  )
}
