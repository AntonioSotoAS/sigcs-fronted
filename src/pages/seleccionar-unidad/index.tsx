import { useEffect, useRef, useState } from "react"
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

  // El sistema trabaja solo con la Segunda Sala Civil: se ingresa directo, sin elegir unidad.
  const unidadSala =
    unidades.find((u) => u.activo && u.codigo === 'UG-SALA-02') ??
    unidades.find((u) => u.activo)
  const ingresoAutomatico = useRef(false)
  useEffect(() => {
    if (ingresoAutomatico.current || isFetching || isError || !unidadSala) return
    ingresoAutomatico.current = true
    localStorage.setItem('active_unidad_gestion', JSON.stringify(unidadSala))
    dispatch(baseApi.util.resetApiState())
    navigate('/inicio', { replace: true })
  }, [unidadSala, isFetching, isError, dispatch, navigate])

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
    <div className="min-h-screen bg-brand-surface text-foreground flex flex-col justify-between relative overflow-hidden">
      {/* Fondo sutil */}
      <div className="absolute -top-40 -left-40 w-96 h-96 bg-[rgb(167_17_0/0.08)] rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-[rgb(227_166_59/0.14)] rounded-full blur-3xl pointer-events-none" />

      {/* Header */}
      <header className="p-4 md:p-6 flex items-center justify-between border-b bg-white/85 backdrop-blur-[10px] relative z-10">
        <div className="flex items-center gap-3">
          <div className="grid size-[38px] place-items-center rounded-[11px] border border-border bg-white shadow-[0_6px_16px_-8px_rgba(16,24,40,.35)]">
            <img src="/favicon.png" alt="" className="size-7" />
          </div>
          <div>
            <h1 className="text-base md:text-lg font-extrabold tracking-[-0.03em] text-brand-ink">SIG<span className="text-brand-red">CS</span></h1>
            <p className="text-xs text-muted-foreground">Sistema de gestión de calidad</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {isSuperAdmin && (
            <Button
              variant="default"
              size="sm"
              onClick={handleContinueWithoutUnidad}
              className="gap-2"
            >
              <ShieldCheck className="h-4 w-4" />
              Consola general
            </Button>
          )}

          <Button
            variant="outline"
            size="sm"
            onClick={handleLogout}
            className="gap-2 text-brand-red hover:text-brand-red-dark"
          >
            <LogOut className="h-4 w-4" />
            Cerrar sesión
          </Button>
        </div>
      </header>

      {/* Contenido principal */}
      <main className="flex-1 max-w-6xl w-full mx-auto p-6 md:p-12 flex flex-col justify-center relative z-10">
        <div className="text-center max-w-2xl mx-auto space-y-3 mb-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FBE9E7] text-brand-red-dark border border-[rgb(167_17_0/0.15)] text-xs font-semibold">
            <Sparkles className="h-3.5 w-3.5" />
            Bienvenido
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-foreground tracking-tight">
            Selecciona tu unidad de gestión
          </h2>
          <p className="text-muted-foreground text-xs sm:text-sm leading-relaxed">
            Elige la unidad de gestión con la que trabajarás en esta sesión. Todo documento y procedimiento se asociará a esta selección.
          </p>
        </div>

        {/* Carga */}
        {isLoading && (
          <div className="flex justify-center items-center py-16">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-brand-red" />
          </div>
        )}

        {isError && (
          <div className="space-y-3 rounded-[14px] border bg-white p-6 text-center">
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
          <div className="text-center py-10 max-w-md mx-auto bg-card border rounded-[14px] p-8 shadow-xs space-y-4">
            <Building2 className="h-12 w-12 text-muted-foreground mx-auto" />
            <h3 className="font-bold text-lg text-foreground">Aún no hay unidades de gestión</h3>
            <p className="text-xs text-muted-foreground">
              {isSuperAdmin
                ? "Como Administrador, puedes ingresar directamente para crear la primera unidad de gestión."
                : "Contacta al administrador para que te asigne una unidad de gestión."}
            </p>
            {isSuperAdmin && (
              <Button
                onClick={handleContinueWithoutUnidad}
                className="w-full font-semibold gap-2"
              >
                Ir a la consola de administración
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
                      ? "bg-white border-brand-red ring-3 ring-[rgb(167_17_0/0.18)] shadow-[0_10px_24px_-12px_rgba(167,17,0,.45)]"
                      : "bg-white border-border hover:border-[rgb(167_17_0/0.35)] hover:shadow-[0_10px_24px_-14px_rgba(16,24,40,.25)]"
                  }`}
                >
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <Badge className="font-mono bg-[#FBE9E7] text-brand-red-dark">
                        {ug.codigo}
                      </Badge>
                      <Badge variant="outline" className="bg-[#FEF3C7] text-[#92400E] border-transparent">
                        <Calendar className="h-3 w-3 mr-1" />
                        ISO {ug.anioISO || 2026}
                      </Badge>
                    </div>

                    <CardTitle className="text-base font-bold text-foreground group-hover:text-brand-red transition-colors">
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
                      <div className="p-2.5 rounded-[10px] bg-[#F7F8FB] border text-xs space-y-1">
                        <div className="flex items-center gap-1.5 font-bold text-foreground text-[10px]">
                          <ShieldCheck className="h-3.5 w-3.5 text-amber-600" />
                          Servicios en el alcance ({ug.alcances.length})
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
                          ? " shadow-xs"
                          : " shadow-xs"
                      }`}
                    >
                      <span>Ingresar a esta unidad</span>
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
