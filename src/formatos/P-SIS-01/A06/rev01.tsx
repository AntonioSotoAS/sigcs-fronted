import { z } from "zod"
import { PlusIcon, Trash2Icon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { definirFormato, type PropsDocumento, type PropsFormulario } from "../../tipos"
import { CabeceraOficial, HojaA4, PieOficial } from "../../base/documento"
import { Campo, Seccion, Texto } from "../../base/campos"
import { celda, celdaCabecera, err } from "../../base/util"
import { CABECERA_P_SIS_01 } from "../comun"
import { ACCIONES, PERFILES, SERVICIOS_SISTEMAS } from "./leyenda"
import { SelectNativo } from "@/components/ui/select-nativo"

/**
 * P-SIS-01 · Anexo 6 · Formulario de solicitud de cuentas de servicios y sistemas
 * (formulario de la Gerencia de Informática P-04-2017-GI-GG-PJ-F-05; se identifica como P-SIS-01-A06).
 */

const fila = z.object({
  uee: z.string().max(40),
  apellidos: z.string().trim().min(2, "Apellidos"),
  nombres: z.string().trim().min(2, "Nombres"),
  dni: z.string().regex(/^\d{8}$/, "DNI de 8 dígitos"),
  dependencia: z.string().trim().min(2, "Dependencia"),
  cargo: z.string().trim().min(2, "Cargo"),
  servicio: z.string().min(1, "Elige el servicio o sistema"),
  perfil: z.string().trim().min(1, "Perfil"),
  accion: z.string().min(1, "Elige la acción"),
  usuarioRedNovell: z.string().max(60),
  contenedorDe: z.string().max(60),
  contenedorA: z.string().max(60),
  listaGrupos: z.string().max(200),
  envioMasivo: z.string().max(60),
  capacidadAdjunto: z.string().max(60),
  celularSinoe: z.string().max(15),
  unidadEjecutora: z.string().max(60),
  corteOrganizacion: z.string().max(100),
  sede: z.string().max(100),
  observacion: z.string().max(300),
})

const generica = z.object({
  corte: z.string().trim().min(2, "Corte"),
  login: z.string().trim().min(2, "Login"),
  descripcion: z.string().trim().min(2, "Descripción"),
  responsable: z.string().trim().min(3, "Responsable"),
  dniResponsable: z.string().regex(/^\d{8}$/, "DNI de 8 dígitos"),
  cargoResponsable: z.string().trim().min(2, "Cargo"),
  accion: z.string().min(1, "Acción"),
  envioMasivo: z.string().max(60),
  capacidadAdjunto: z.string().max(60),
  observacion: z.string().max(300),
})

const schema = z
  .object({ filas: z.array(fila), genericas: z.array(generica) })
  .refine((v) => v.filas.length + v.genericas.length > 0, { message: "Agrega al menos una cuenta.", path: ["filas"] })

type Datos = z.infer<typeof schema>
type Fila = z.infer<typeof fila>
type Generica = z.infer<typeof generica>

const filaVacia = (): Fila => ({
  uee: "", apellidos: "", nombres: "", dni: "", dependencia: "", cargo: "", servicio: "", perfil: "", accion: "01",
  usuarioRedNovell: "", contenedorDe: "", contenedorA: "", listaGrupos: "", envioMasivo: "", capacidadAdjunto: "",
  celularSinoe: "", unidadEjecutora: "", corteOrganizacion: "", sede: "", observacion: "",
})
const genericaVacia = (): Generica => ({
  corte: "Santa", login: "", descripcion: "", responsable: "", dniResponsable: "", cargoResponsable: "", accion: "01",
  envioMasivo: "", capacidadAdjunto: "", observacion: "",
})

const nombreServicio = (cod: string) => SERVICIOS_SISTEMAS.find((s) => s.cod === cod)?.nombre ?? ""
const selectClase = "h-[38px] w-full rounded-[10px] border border-input bg-white px-3 text-sm"

function Selector({ etiqueta, valor, opciones, onChange, error, soloLectura }: {
  etiqueta: string; valor: string; opciones: { cod: string; nombre: string }[]; onChange: (v: string) => void; error?: string; soloLectura?: boolean
}) {
  return (
    <Campo etiqueta={etiqueta} error={error}>
      <SelectNativo className={selectClase} value={valor} disabled={soloLectura} onChange={(e) => onChange(e.target.value)}>
        <option value="">Elige…</option>
        {opciones.map((o) => <option key={o.cod} value={o.cod}>{o.cod} · {o.nombre}</option>)}
      </SelectNativo>
    </Campo>
  )
}

function Formulario({ valor, onChange, soloLectura, errores }: PropsFormulario<Datos>) {
  const setFila = (i: number, c: Partial<Fila>) => onChange({ ...valor, filas: valor.filas.map((f, k) => (k === i ? { ...f, ...c } : f)) })
  const setGen = (i: number, c: Partial<Generica>) => onChange({ ...valor, genericas: valor.genericas.map((f, k) => (k === i ? { ...f, ...c } : f)) })
  const e = (base: string, i: number, campo: string) => err(errores, `${base}.${i}.${campo}`)

  return (
    <div className="grid gap-4">
      <Seccion titulo="1.1 Cuentas de servicios y sistemas" descripcion="Una fila por usuario y por sistema.">
        {valor.filas.map((f, i) => {
          const servicio = nombreServicio(f.servicio)
          return (
            <div key={i} className="grid gap-3 rounded-[12px] border border-border bg-[#F8F9FB] p-4">
              <div className="flex items-center justify-between">
                <p className="text-sm font-bold text-brand-ink">Cuenta {i + 1}{servicio && ` · ${servicio}`}</p>
                {!soloLectura && (
                  <Button type="button" size="icon-sm" variant="ghost" aria-label={`Quitar cuenta ${i + 1}`} className="text-brand-red"
                    onClick={() => onChange({ ...valor, filas: valor.filas.filter((_, k) => k !== i) })}><Trash2Icon /></Button>
                )}
              </div>
              <div className="grid gap-3 md:grid-cols-4">
                <Texto etiqueta="Apellidos *" valor={f.apellidos} soloLectura={soloLectura} error={e("filas", i, "apellidos")} onChange={(v) => setFila(i, { apellidos: v })} />
                <Texto etiqueta="Nombres *" valor={f.nombres} soloLectura={soloLectura} error={e("filas", i, "nombres")} onChange={(v) => setFila(i, { nombres: v })} />
                <Texto etiqueta="DNI *" valor={f.dni} maxLength={8} soloLectura={soloLectura} error={e("filas", i, "dni")} onChange={(v) => setFila(i, { dni: v.replace(/\D/g, "") })} />
                <Texto etiqueta="UEE / Corte" valor={f.uee} soloLectura={soloLectura} onChange={(v) => setFila(i, { uee: v })} />
                <Texto etiqueta="Dependencia / área / oficina *" className="md:col-span-2" valor={f.dependencia} soloLectura={soloLectura} error={e("filas", i, "dependencia")} onChange={(v) => setFila(i, { dependencia: v })} />
                <Texto etiqueta="Cargo *" className="md:col-span-2" valor={f.cargo} soloLectura={soloLectura} error={e("filas", i, "cargo")} onChange={(v) => setFila(i, { cargo: v })} />
                <Selector etiqueta="Servicio o sistema *" valor={f.servicio} opciones={[...SERVICIOS_SISTEMAS]} soloLectura={soloLectura} error={e("filas", i, "servicio")} onChange={(v) => setFila(i, { servicio: v, perfil: "" })} />
                <Campo etiqueta="Perfil *" error={e("filas", i, "perfil")}>
                  <input list={`perfiles-${i}`} className={selectClase} value={f.perfil} readOnly={soloLectura} onChange={(ev) => setFila(i, { perfil: ev.target.value })} />
                  <datalist id={`perfiles-${i}`}>{(PERFILES[servicio] ?? []).map((p) => <option key={p} value={p} />)}</datalist>
                </Campo>
                <Selector etiqueta="Acción a realizar *" valor={f.accion} opciones={[...ACCIONES]} soloLectura={soloLectura} error={e("filas", i, "accion")} onChange={(v) => setFila(i, { accion: v })} />
                <Texto etiqueta="Observación" valor={f.observacion} soloLectura={soloLectura} onChange={(v) => setFila(i, { observacion: v })} />
              </div>
              {(f.servicio === "01" || f.servicio === "02" || f.servicio === "03") && (
                <div className="grid gap-3 md:grid-cols-4">
                  <Texto etiqueta="Usuario Red Novell (lo llena Informática)" valor={f.usuarioRedNovell} soloLectura={soloLectura} onChange={(v) => setFila(i, { usuarioRedNovell: v })} />
                  {f.accion === "07" && <>
                    <Texto etiqueta="Cambio de contenedor · de" valor={f.contenedorDe} soloLectura={soloLectura} onChange={(v) => setFila(i, { contenedorDe: v })} />
                    <Texto etiqueta="Cambio de contenedor · a" valor={f.contenedorA} soloLectura={soloLectura} onChange={(v) => setFila(i, { contenedorA: v })} />
                  </>}
                  {f.servicio === "02" && <>
                    <Texto etiqueta="Lista de grupos de distribución" valor={f.listaGrupos} soloLectura={soloLectura} onChange={(v) => setFila(i, { listaGrupos: v })} />
                    <Texto etiqueta="Envío masivo (grupo o cantidad)" valor={f.envioMasivo} soloLectura={soloLectura} onChange={(v) => setFila(i, { envioMasivo: v })} />
                    <Texto etiqueta="Capacidad de adjunto (aprox.)" valor={f.capacidadAdjunto} soloLectura={soloLectura} onChange={(v) => setFila(i, { capacidadAdjunto: v })} />
                  </>}
                </div>
              )}
              {f.servicio === "05" && <Texto etiqueta="N° de celular (SINOE)" valor={f.celularSinoe} maxLength={15} soloLectura={soloLectura} onChange={(v) => setFila(i, { celularSinoe: v })} />}
              {f.servicio === "11" && (
                <div className="grid gap-3 md:grid-cols-3">
                  <Texto etiqueta="Unidad ejecutora (UEE)" valor={f.unidadEjecutora} soloLectura={soloLectura} onChange={(v) => setFila(i, { unidadEjecutora: v })} />
                  <Texto etiqueta="Corte / organización" valor={f.corteOrganizacion} soloLectura={soloLectura} onChange={(v) => setFila(i, { corteOrganizacion: v })} />
                  <Texto etiqueta="Sede" valor={f.sede} soloLectura={soloLectura} onChange={(v) => setFila(i, { sede: v })} />
                </div>
              )}
            </div>
          )
        })}
        {!soloLectura && (
          <Button type="button" variant="outline" className="w-fit gap-1.5" onClick={() => onChange({ ...valor, filas: [...valor.filas, filaVacia()] })}>
            <PlusIcon className="h-4 w-4" />Agregar cuenta
          </Button>
        )}
        {err(errores, "filas") && <p className="text-xs text-destructive">{err(errores, "filas")}</p>}
      </Seccion>

      <Seccion titulo="1.2 Cuentas de correo genéricas" descripcion="Solo si necesitas una cuenta genérica (no incluye Internet). El login debe ser una abreviatura.">
        {valor.genericas.map((g, i) => (
          <div key={i} className="grid gap-3 rounded-[12px] border border-border bg-[#F8F9FB] p-4">
            <div className="flex items-center justify-between">
              <p className="text-sm font-bold text-brand-ink">Cuenta genérica {i + 1}</p>
              {!soloLectura && (
                <Button type="button" size="icon-sm" variant="ghost" aria-label={`Quitar cuenta genérica ${i + 1}`} className="text-brand-red"
                  onClick={() => onChange({ ...valor, genericas: valor.genericas.filter((_, k) => k !== i) })}><Trash2Icon /></Button>
              )}
            </div>
            <div className="grid gap-3 md:grid-cols-4">
              <Texto etiqueta="Corte *" valor={g.corte} soloLectura={soloLectura} error={e("genericas", i, "corte")} onChange={(v) => setGen(i, { corte: v })} />
              <Texto etiqueta="Nombre (login) *" valor={g.login} soloLectura={soloLectura} error={e("genericas", i, "login")} onChange={(v) => setGen(i, { login: v })} />
              <Texto etiqueta="Descripción *" className="md:col-span-2" valor={g.descripcion} soloLectura={soloLectura} error={e("genericas", i, "descripcion")} onChange={(v) => setGen(i, { descripcion: v })} />
              <Texto etiqueta="Responsable (apellidos y nombres) *" className="md:col-span-2" valor={g.responsable} soloLectura={soloLectura} error={e("genericas", i, "responsable")} onChange={(v) => setGen(i, { responsable: v })} />
              <Texto etiqueta="DNI del responsable *" maxLength={8} valor={g.dniResponsable} soloLectura={soloLectura} error={e("genericas", i, "dniResponsable")} onChange={(v) => setGen(i, { dniResponsable: v.replace(/\D/g, "") })} />
              <Texto etiqueta="Cargo del responsable *" valor={g.cargoResponsable} soloLectura={soloLectura} error={e("genericas", i, "cargoResponsable")} onChange={(v) => setGen(i, { cargoResponsable: v })} />
              <Selector etiqueta="Acción *" valor={g.accion} opciones={[...ACCIONES]} soloLectura={soloLectura} onChange={(v) => setGen(i, { accion: v })} />
              <Texto etiqueta="Envío masivo" valor={g.envioMasivo} soloLectura={soloLectura} onChange={(v) => setGen(i, { envioMasivo: v })} />
              <Texto etiqueta="Capacidad de adjunto" valor={g.capacidadAdjunto} soloLectura={soloLectura} onChange={(v) => setGen(i, { capacidadAdjunto: v })} />
              <Texto etiqueta="Observación" valor={g.observacion} soloLectura={soloLectura} onChange={(v) => setGen(i, { observacion: v })} />
            </div>
          </div>
        ))}
        {!soloLectura && (
          <Button type="button" variant="outline" className="w-fit gap-1.5" onClick={() => onChange({ ...valor, genericas: [...valor.genericas, genericaVacia()] })}>
            <PlusIcon className="h-4 w-4" />Agregar cuenta genérica
          </Button>
        )}
      </Seccion>
    </div>
  )
}

const c = { ...celda, fontSize: "6.5pt", padding: "2px 3px" }
const h = { ...celdaCabecera, fontSize: "6pt", padding: "2px 3px", background: "#e5e5e5" }

function Documento({ valor }: PropsDocumento<Datos>) {
  const filas = valor.filas.length ? valor.filas : [filaVacia()]
  const genericas = valor.genericas.length ? valor.genericas : [genericaVacia()]
  return (
    <HojaA4 orientacion="horizontal">
      <CabeceraOficial meta={formato.meta} />
      <div style={{ textAlign: "center", marginBottom: 8 }}>
        <p style={{ fontWeight: 700 }}>Anexo N° 06</p>
        <p style={{ fontWeight: 700, fontSize: "8.5pt" }}>FORMULARIO DE SOLICITUD DE CUENTAS DE SERVICIOS Y SISTEMAS (formulario digital)</p>
        <p style={{ fontSize: "7pt" }}>P-04-2017-GI-GG-PJ-F-05; Formulario Aprobado: AGOSTO.2017; Aprobado por: SSSTI-GI-GG</p>
      </div>

      <p style={{ fontWeight: 700, textDecoration: "underline", fontSize: "8.5pt" }}>1. SOLICITUD DE CUENTAS DE SERVICIOS y SISTEMAS:</p>
      <p style={{ fontStyle: "italic", fontSize: "7.5pt", margin: "4px 0 4px 16px" }}>1.1. Llene el siguiente cuadro para solicitar una cuenta de acceso para un SERVICIO (Red, Correo e Internet) Y SISTEMA (una fila por cada usuario y por Sistema):</p>
      <table style={{ width: "100%", borderCollapse: "collapse", tableLayout: "fixed" }}>
        <thead>
          <tr>
            <th style={h} colSpan={10}>Para ser llenado por el Solicitante *</th>
            <th style={h} colSpan={6}>Llenar solo para SERVICIOS (Red, Correo e Internet)</th>
            <th style={h} colSpan={4}>Llenar solo para SISTEMAS</th>
            <th style={h} rowSpan={2}>Observación</th>
          </tr>
          <tr>
            {["N°", "UEE / Corte", "Apellidos", "Nombres", "DNI", "Dependencia / Área / Oficina", "Cargo", "Servicio y/o Sistema a solicitar (1)", "Perfil del Sistema (2)", "Acción a realizar (3)",
              "Usuario Red Novell", "Contenedor De", "Contenedor A", "Lista de Grupos (LD)", "Envío Masivo", "Capacidad adjunto",
              "N° Celular (SINOE)", "Unidad Ejecutora", "Corte / Organización", "Sede"].map((t) => <th key={t} style={h}>{t}</th>)}
          </tr>
        </thead>
        <tbody>
          {filas.map((f, i) => (
            <tr key={i}>
              {[String(i + 1), f.uee, f.apellidos, f.nombres, f.dni, f.dependencia, f.cargo, f.servicio && `${f.servicio} ${nombreServicio(f.servicio)}`, f.perfil, f.accion,
                f.usuarioRedNovell, f.contenedorDe, f.contenedorA, f.listaGrupos, f.envioMasivo, f.capacidadAdjunto,
                f.celularSinoe, f.unidadEjecutora, f.corteOrganizacion, f.sede, f.observacion].map((v, k) => <td key={k} style={c}>{v}</td>)}
            </tr>
          ))}
        </tbody>
      </table>

      <p style={{ fontStyle: "italic", fontSize: "7.5pt", margin: "10px 0 4px 16px" }}>1.2. En caso de requerir una Cuenta de Correo Genérica, llenar la siguiente tabla (las cuentas genéricas no cuentan con servicio de Internet)****:</p>
      <table style={{ width: "100%", borderCollapse: "collapse", tableLayout: "fixed" }}>
        <thead>
          <tr>
            {["N°", "Corte", "Nombre (LOGIN) de la cta. Genérica*****", "Descripción de la cta. genérica", "Apellidos y Nombres del responsable de la cta. genérica", "DNI del responsable de la cta. genérica", "Cargo del responsable de la cuenta genérica", "Acción a realizar (3)", "Envío Masivo", "Capacidad adjunto", "Observación"].map((t) => <th key={t} style={h}>{t}</th>)}
          </tr>
        </thead>
        <tbody>
          {genericas.map((g, i) => (
            <tr key={i}>
              {[String(i + 1), g.corte, g.login, g.descripcion, g.responsable, g.dniResponsable, g.cargoResponsable, g.accion, g.envioMasivo, g.capacidadAdjunto, g.observacion].map((v, k) => <td key={k} style={c}>{v}</td>)}
            </tr>
          ))}
        </tbody>
      </table>

      <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 26 }}>
        <div style={{ textAlign: "center", fontSize: "7.5pt", width: 260 }}>
          <div style={{ borderTop: "1px solid #000", paddingTop: 3 }}>Firma y Sello</div>
          <div>(Presidente o Administrador o Gerente o Subgerente)</div>
        </div>
      </div>

      <div style={{ fontSize: "6.5pt", marginTop: 8, lineHeight: 1.4 }}>
        <p>* Todos los campos son obligatorios.</p>
        <p>** El envío masivo a Nivel Nacional solo para cuentas de correo genérico.</p>
        <p>*** A excepción del Perfil "Trabajador" (código "24"). Debe llenarse obligatoriamente el campo "Unidad a cargo".</p>
        <p>**** Las Cuentas de Correo Genérica para los Sindicatos y/o Federaciones, debe ser solicitado a través de documento dirigido a la Gerencia de Recursos Humanos y Bienestar.</p>
        <p>***** El LOGIN de la cta. genérica debe ser abreviaturas.</p>
        <p style={{ marginTop: 4 }}>
          (1) {SERVICIOS_SISTEMAS.map((s) => `${s.cod} ${s.nombre}`).join(" · ")}<br />
          (3) {ACCIONES.map((a) => `${a.cod} ${a.nombre}`).join(" · ")}
        </p>
      </div>

      <PieOficial meta={formato.meta} />
    </HojaA4>
  )
}

const formato = definirFormato<Datos>({
  meta: {
    codigo: "P-SIS-01-A06",
    revision: "01",
    nombre: "Formulario de solicitud de cuentas de servicios y sistemas",
    anexo: "Anexo 6",
    momentoSugerido: "REGISTRO",
    firmas: [{ rol: "RESPONSABLE", etiqueta: "Presidente, administrador, gerente o subgerente" }],
    cabecera: { ...CABECERA_P_SIS_01, pagina: "11 de 12" },
    orientacion: "horizontal",
  },
  schema,
  valoresIniciales: (ctx) => ({
    filas: [{
      ...filaVacia(),
      uee: "Santa",
      apellidos: [ctx.usuario?.apellidoPaterno, ctx.usuario?.apellidoMaterno].filter(Boolean).join(" "),
      nombres: ctx.usuario?.nombres ?? "",
      dni: ctx.usuario?.dni ?? "",
      dependencia: ctx.usuario?.area ?? "",
    }],
    genericas: [],
  }),
  Formulario,
  Documento,
})

export default formato
