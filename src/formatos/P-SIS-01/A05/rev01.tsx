import { z } from "zod"
import { ShieldAlertIcon } from "lucide-react"
import { definirFormato, type PropsDocumento, type PropsFormulario } from "../../tipos"
import { CabeceraOficial, HojaA4, PieOficial, TituloAnexo } from "../../base/documento"
import { Seccion, Texto, TextoLargo } from "../../base/campos"
import { err, hoyISO, horaActual, nombreCompleto } from "../../base/util"
import { CABECERA_P_SIS_01 } from "../comun"

/**
 * P-SIS-01 · Anexo 5 · Cuentas de acceso y palabras clave
 * (el papel no tiene código de formato SGC; se identifica como P-SIS-01-A05).
 * POR SEGURIDAD LA CLAVE NO SE GUARDA: se escribe a mano o se entrega por separado.
 */

const MESES = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"]

const schema = z.object({
  fecha: z.string().min(1, "Indica la fecha."),
  hora: z.string(),
  lugar: z.string().trim().min(2, "Indica el lugar."),
  beneficiario: z.string().trim().min(3, "Escribe el nombre de la persona."),
  perfilAsignado: z.string().trim().min(2, "Indica el perfil asignado."),
  instancias: z.string().max(1000),
  pisos: z.string().max(500),
  usuarioSij: z.string().trim().min(2, "Indica el usuario del SIJ."),
})

type Datos = z.infer<typeof schema>

function Formulario({ valor, onChange, soloLectura, errores }: PropsFormulario<Datos>) {
  const set = (c: Partial<Datos>) => onChange({ ...valor, ...c })
  return (
    <div className="grid gap-4">
      <div className="flex items-start gap-3 rounded-[12px] border border-[#FDE68A] bg-[#FEF3C7] p-4 text-sm text-[#92400E]">
        <ShieldAlertIcon className="mt-0.5 h-4 w-4 shrink-0" />
        <span>La clave de acceso <strong>no se guarda en el sistema</strong>. En el documento impreso queda el espacio en blanco para escribirla a mano o entregarla por separado.</span>
      </div>
      <Seccion titulo="Entrega de cuenta">
        <div className="grid gap-4 md:grid-cols-2">
          <Texto etiqueta="Apellidos y nombres *" valor={valor.beneficiario} soloLectura={soloLectura} error={err(errores, "beneficiario")} onChange={(v) => set({ beneficiario: v })} />
          <Texto etiqueta="Perfil asignado *" valor={valor.perfilAsignado} soloLectura={soloLectura} placeholder="Ej. Usuario de consulta" error={err(errores, "perfilAsignado")} onChange={(v) => set({ perfilAsignado: v })} />
          <Texto etiqueta="Usuario de SIJ *" valor={valor.usuarioSij} soloLectura={soloLectura} error={err(errores, "usuarioSij")} onChange={(v) => set({ usuarioSij: v })} />
          <Texto etiqueta="Lugar *" valor={valor.lugar} soloLectura={soloLectura} error={err(errores, "lugar")} onChange={(v) => set({ lugar: v })} />
          <Texto etiqueta="Fecha *" tipo="date" valor={valor.fecha} soloLectura={soloLectura} error={err(errores, "fecha")} onChange={(v) => set({ fecha: v })} />
          <Texto etiqueta="Hora" tipo="time" valor={valor.hora} soloLectura={soloLectura} onChange={(v) => set({ hora: v })} />
        </div>
        <TextoLargo etiqueta="Instancia(s)" valor={valor.instancias} soloLectura={soloLectura} placeholder="Una por línea" onChange={(v) => set({ instancias: v })} />
        <TextoLargo etiqueta="Piso(s)" valor={valor.pisos} soloLectura={soloLectura} filas={2} onChange={(v) => set({ pisos: v })} />
      </Seccion>
    </div>
  )
}

const recuadro = { border: "1px solid #000", padding: "2px 6px", minHeight: 16 }

function Documento({ valor }: PropsDocumento<Datos>) {
  const [a, m, d] = (valor.fecha || "").split("-")
  const fechaLarga = a && m && d ? `${Number(d)} de ${MESES[Number(m) - 1]} de ${a}` : ""
  return (
    <HojaA4 className="relative overflow-hidden">
      <CabeceraOficial meta={formato.meta} />
      <TituloAnexo anexo="Anexo N° 5" titulo="" />

      <span aria-hidden style={{ position: "absolute", top: "42%", left: "18%", transform: "rotate(-35deg)", fontFamily: "Georgia, serif", fontSize: "64pt", color: "rgba(0,0,0,.12)", pointerEvents: "none" }}>
        Confidencial
      </span>

      <div style={{ display: "grid", gridTemplateColumns: "60px 1fr auto", alignItems: "start", gap: 12, marginBottom: 12 }}>
        <img src="/formatos/isotipo-pj.png" alt="" style={{ width: 54 }} />
        <p style={{ textAlign: "center", fontFamily: "'Times New Roman', serif", fontSize: "20pt", fontWeight: 700, lineHeight: 1.1 }}>
          CUENTAS DE ACCESO<br />Y<br />PALABRAS CLAVE
        </p>
        <p style={{ fontSize: "8pt" }}>{d && `${d}/${m}/${a}`} {valor.hora}</p>
      </div>

      <p>Por medio de la presente se le hace entrega de la Cuentas y Claves de acceso a la red y Base de datos del(os) Sistema(s) al(a) Sr(a/ta):</p>
      <div style={{ ...recuadro, margin: "8px 0 12px", minHeight: 26, fontWeight: 700 }}>{valor.beneficiario}</div>

      <p>Quien tendrá el siguiente perfil de seguridad:</p>
      <p style={{ display: "flex", gap: 10, margin: "4px 0" }}><strong style={{ width: 110 }}>Perfil asignado:</strong><span style={{ ...recuadro, flex: 1, maxWidth: 260 }}>{valor.perfilAsignado}</span></p>
      <p style={{ display: "flex", gap: 10 }}><strong style={{ width: 110 }}>Instancia(s):</strong><span style={{ whiteSpace: "pre-wrap", flex: 1, minHeight: 60 }}>{valor.instancias}</span></p>
      <p style={{ display: "flex", gap: 10, marginTop: 8 }}><strong style={{ width: 110 }}>Piso(s):</strong><span style={{ whiteSpace: "pre-wrap", flex: 1, minHeight: 30 }}>{valor.pisos}</span></p>

      <p style={{ marginTop: 10 }}>Y a quien se le esta asignando:</p>
      <p style={{ display: "flex", gap: 10, margin: "4px 0" }}><strong style={{ width: 110 }}>Usuario de SIJ:</strong><span style={{ ...recuadro, flex: 1, maxWidth: 260 }}>{valor.usuarioSij}</span></p>
      <p style={{ display: "flex", gap: 10 }}><strong style={{ width: 110 }}>Clave de Acceso:</strong><span style={{ ...recuadro, flex: 1, maxWidth: 260 }}></span></p>

      <p style={{ marginTop: 16 }}>Haciendose responsable de su privacidad y resguardo, así como por cualquier uso indebido que se haga con las mismas.</p>
      <p style={{ marginTop: 8 }}>Por lo tanto se le recuerda que <strong>ES OBLIGATORIO</strong> efectuar el cambio de su clave quedando bajo su responsabilidad el no hacerlo.</p>

      <p style={{ textAlign: "right", marginTop: 16 }}>{valor.lugar}, {fechaLarga}</p>

      <div style={{ border: "1px solid #000", width: "62%", minHeight: 70, marginTop: 30, display: "flex", alignItems: "flex-end", justifyContent: "center", paddingBottom: 6 }}>
        {valor.beneficiario}
      </div>

      <PieOficial meta={formato.meta} />
    </HojaA4>
  )
}

const formato = definirFormato<Datos>({
  meta: {
    codigo: "P-SIS-01-A05",
    revision: "01",
    nombre: "Cuentas de acceso y palabras clave",
    anexo: "Anexo 5",
    momentoSugerido: "ATENCION",
    firmas: [{ rol: "INGENIERO", etiqueta: "Entrega (Informática)" }, { rol: "SOLICITANTE", etiqueta: "Recibe (usuario)" }],
    cabecera: { ...CABECERA_P_SIS_01, pagina: "10 de 12" },
  },
  schema,
  valoresIniciales: (ctx) => ({
    fecha: hoyISO(ctx.fecha),
    hora: horaActual(ctx.fecha),
    lugar: "Chimbote",
    beneficiario: nombreCompleto(ctx.solicitud?.solicitante),
    perfilAsignado: "",
    instancias: "",
    pisos: "",
    usuarioSij: "",
  }),
  Formulario,
  Documento,
})

export default formato
