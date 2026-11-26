import { z } from "zod"
import { definirFormato, type PropsDocumento, type PropsFormulario } from "../../tipos"
import { CabeceraOficial, Casilla, HojaA4, PieOficial } from "../../base/documento"
import { Check, Seccion, TablaEditable, Texto, TextoLargo, type ColumnaTabla } from "../../base/campos"
import { err, hoyISO, nombreCompleto } from "../../base/util"
import { CABECERA_P_SIS_02, PIE_SGC, SEDES, TIPOS_EQUIPO } from "../comun"

/**
 * P-SIS-02 · Anexo 5 · Conformidad del servicio de mantenimiento preventivo
 * (el papel trae impreso "P-SIS-01-F3" por error de copia; aquí se usa P-SIS-02-F03).
 * Lo llena quien hace el mantenimiento; el usuario da la conformidad.
 */

/** Actividades del papel, cada una con su casilla. */
const BLOQUES = [
  {
    titulo: "Mantenimiento Físico",
    grupos: [
      {
        nombre: "→ CPU",
        items: [
          { id: "cpu1", texto: "Limpiar la fuente de alimentación y dispositivos de almacenamiento como el disco duro, lectora, disquetera, etc." },
          { id: "cpu2", texto: "Limpiar los demás dispositivos internos como son la placa mainboard, la memoria RAM, cooler del procesador, conectores SATA, etc." },
          { id: "cpu3", texto: "Limpieza del case, encendido y verificar el funcionamiento del equipo." },
        ],
      },
      {
        nombre: "→ MONITOR, TELEVISOR",
        items: [
          { id: "mon1", texto: "Limpieza externa de la pantalla y los demás componentes como la carcasa de la pantalla, la base del monitor, etc." },
          { id: "mon2", texto: "Verificar encendido y configuración de pantalla (resolución)" },
        ],
      },
      { nombre: "→ TECLADO", items: [{ id: "tec1", texto: "Limpieza de teclas y toda la parte externa del teclado." }] },
      { nombre: "→ MOUSE, ESTABILIZADORES Y SUPRESORES:", items: [{ id: "mou1", texto: "Limpieza cuidadosa y externa de todo el dispositivo." }] },
      {
        nombre: "→ OTROS PERIFÉRICOS (LECTORA DE CÓDIGO DE BARRAS, WEB CAM, LECTORA DE HUELLA, ETC.)",
        items: [{ id: "otr1", texto: "Limpieza cuidadosa y externa de todo el dispositivo." }],
      },
      {
        nombre: "IMPRESORAS, MULTIFUNCIONALES Y ETIQUETERA",
        items: [{ id: "imp1", texto: "Retirar tóner, fotoconductor, bandejas y papel según el modelo y realizar la limpieza interna de todo el equipo. Limpieza externa de la impresora y verificar funcionamiento." }],
      },
    ],
  },
  {
    titulo: "Mantenimiento Lógico",
    grupos: [
      {
        nombre: "",
        items: [
          { id: "log1", texto: "→ Instalación y/o actualización de parches de seguridad." },
          { id: "log2", texto: "→ Actualización manual del antivirus." },
          { id: "log3", texto: "→ Actualización de programas (paquete office, navegadores web, etc.) de ser el caso." },
        ],
      },
    ],
  },
] as const

const fila = z.object({
  equipo: z.string().trim().min(1, "Indica el equipo."),
  marca: z.string().max(150),
  modelo: z.string().max(150),
  serie: z.string().max(150),
  codigoInventario: z.string().max(150),
})
type Fila = z.infer<typeof fila>

const schema = z.object({
  fecha: z.string().min(1, "Indica la fecha."),
  sede: z.string().trim().min(1, "Indica la sede."),
  soporteTecnico: z.string().trim().min(3, "Indica quién realizó el mantenimiento."),
  dependencia: z.string().trim().min(2, "Indica la dependencia."),
  usuario: z.string().trim().min(3, "Indica el usuario del equipo."),
  equipos: z.array(fila).min(1, "Agrega al menos un equipo.").max(20),
  actividades: z.array(z.string()).min(1, "Marca al menos una actividad realizada."),
  observaciones: z.string().max(2000),
})
type Datos = z.infer<typeof schema>

const COLUMNAS: ColumnaTabla<Fila>[] = [
  { clave: "equipo", etiqueta: "Equipo *", sugerencias: TIPOS_EQUIPO, ancho: 130 },
  { clave: "marca", etiqueta: "Marca", ancho: 110 },
  { clave: "modelo", etiqueta: "Modelo", ancho: 120 },
  { clave: "serie", etiqueta: "Serie", ancho: 120 },
  { clave: "codigoInventario", etiqueta: "Código inventario", ancho: 130 },
]
const filaVacia = (): Fila => ({ equipo: "", marca: "", modelo: "", serie: "", codigoInventario: "" })

function Formulario({ valor, onChange, soloLectura, errores }: PropsFormulario<Datos>) {
  const set = (c: Partial<Datos>) => onChange({ ...valor, ...c })
  const marcar = (id: string, m: boolean) =>
    set({ actividades: m ? [...new Set([...valor.actividades, id])] : valor.actividades.filter((x) => x !== id) })
  const todos = BLOQUES.flatMap((b) => b.grupos.flatMap((g) => g.items.map((i) => i.id)))
  return (
    <div className="grid gap-4">
      <Seccion titulo="Datos del servicio">
        <div className="grid gap-4 md:grid-cols-3">
          <Texto etiqueta="Fecha *" tipo="date" valor={valor.fecha} soloLectura={soloLectura} error={err(errores, "fecha")} onChange={(v) => set({ fecha: v })} />
          <Texto etiqueta="Sede *" valor={valor.sede} soloLectura={soloLectura} error={err(errores, "sede")} placeholder={SEDES.join(" / ")} onChange={(v) => set({ sede: v })} />
          <Texto etiqueta="Soporte técnico *" valor={valor.soporteTecnico} soloLectura={soloLectura} error={err(errores, "soporteTecnico")} onChange={(v) => set({ soporteTecnico: v })} />
          <Texto etiqueta="Dependencia *" valor={valor.dependencia} soloLectura={soloLectura} error={err(errores, "dependencia")} onChange={(v) => set({ dependencia: v })} />
          <Texto etiqueta="Usuario *" valor={valor.usuario} soloLectura={soloLectura} error={err(errores, "usuario")} className="md:col-span-2" onChange={(v) => set({ usuario: v })} />
        </div>
      </Seccion>

      <Seccion titulo="Equipos atendidos">
        <TablaEditable prefijo="equipos" columnas={COLUMNAS} filas={valor.equipos} errores={errores} soloLectura={soloLectura}
          max={20} textoAgregar="Agregar equipo" nueva={filaVacia} onChange={(equipos) => set({ equipos })} />
      </Seccion>

      <Seccion titulo="Actividades realizadas" descripcion="Este tipo de mantenimiento tiene dos etapas: físico y lógico. Marca lo que se hizo.">
        {!soloLectura && (
          <div className="flex gap-2">
            <button type="button" className="text-xs font-semibold text-brand-red hover:underline" onClick={() => set({ actividades: todos })}>Marcar todo</button>
            <span className="text-xs text-brand-slate">·</span>
            <button type="button" className="text-xs font-semibold text-brand-slate hover:underline" onClick={() => set({ actividades: [] })}>Desmarcar</button>
          </div>
        )}
        {BLOQUES.map((b) => (
          <div key={b.titulo} className="grid gap-2">
            <p className="text-sm font-bold text-brand-ink">{b.titulo}</p>
            {b.grupos.map((g) => (
              <div key={g.nombre || b.titulo} className="grid gap-1.5">
                {g.nombre && <p className="text-xs font-semibold text-brand-slate">{g.nombre}</p>}
                {g.items.map((i) => (
                  <Check key={i.id} etiqueta={i.texto} marcado={valor.actividades.includes(i.id)} soloLectura={soloLectura} onChange={(m) => marcar(i.id, m)} />
                ))}
              </div>
            ))}
          </div>
        ))}
        {err(errores, "actividades") && <p className="text-xs text-destructive">{err(errores, "actividades")}</p>}
      </Seccion>

      <Seccion titulo="Observaciones / recomendaciones">
        <TextoLargo etiqueta="Observaciones" valor={valor.observaciones} soloLectura={soloLectura} onChange={(v) => set({ observaciones: v })} />
      </Seccion>
    </div>
  )
}

const caja = { display: "inline-block", border: "1px solid #000", minWidth: 120, minHeight: 15, padding: "0 4px", verticalAlign: "middle" } as const
const tdT = { border: "1px solid #000", padding: "2px 4px", height: 16, fontSize: "8pt" } as const

function Documento({ valor }: PropsDocumento<Datos>) {
  const equipos: (Fila | null)[] = [...valor.equipos]
  while (equipos.length < 5) equipos.push(null)
  const [a, m, d] = (valor.fecha || "").split("-")
  return (
    <HojaA4>
      <CabeceraOficial meta={formato.meta} />
      <div style={{ textAlign: "center", fontWeight: 700, marginBottom: 6 }}>
        <p>ANEXO 5</p>
        <p>CONFORMIDAD DEL SERVICIO DE MANTENIMIENTO PREVENTIVO</p>
        <p style={{ textDecoration: "underline", fontSize: "10.5pt" }}>MANTENIMIENTO PREVENTIVO DE LA CORTE SUPERIOR DE JUSTICIA DEL SANTA</p>
      </div>
      <p style={{ textAlign: "right", fontSize: "10pt" }}>Fecha: {d ? `${d} / ${m} / ${a}` : " /  / "}</p>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "4px 20px", margin: "6px 0", fontSize: "8.5pt" }}>
        <span>Sede: <span style={caja}>{valor.sede}</span></span>
        <span>Soporte Técnico: <span style={caja}>{valor.soporteTecnico}</span></span>
        <span>Dependencia: <span style={caja}>{valor.dependencia}</span></span>
        <span>Usuario: <span style={caja}>{valor.usuario}</span></span>
      </div>

      <table style={{ width: "100%", borderCollapse: "collapse", marginBottom: 6 }}>
        <thead>
          <tr>
            {["EQUIPO", "MARCA", "MODELO", "SERIE", "CÓDIGO INVENTARIO"].map((t) => (
              <th key={t} style={{ ...tdT, fontWeight: 700, textAlign: "center" }}>{t}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {equipos.map((f, i) => (
            <tr key={i}>
              <td style={tdT}>{f?.equipo}</td>
              <td style={tdT}>{f?.marca}</td>
              <td style={tdT}>{f?.modelo}</td>
              <td style={tdT}>{f?.serie}</td>
              <td style={tdT}>{f?.codigoInventario}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div style={{ fontSize: "8pt", lineHeight: 1.45 }}>
        <p>NOTA:</p>
        <p>Este tipo de mantenimiento tiene dos etapas: físico y lógico.</p>
        {BLOQUES.map((b) => (
          <div key={b.titulo} style={{ marginTop: 4 }}>
            <p style={{ textDecoration: "underline" }}>{b.titulo}</p>
            {b.grupos.map((g) => (
              <div key={g.nombre || b.titulo}>
                {g.nombre && <p>{g.nombre}</p>}
                {g.items.map((i) => (
                  <div key={i.id} style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "flex-start" }}>
                    <span>{i.texto}</span>
                    <Casilla marcada={valor.actividades.includes(i.id)} size={15} />
                  </div>
                ))}
              </div>
            ))}
          </div>
        ))}
        <p style={{ marginTop: 4 }}>OBSERVACIONES/RECOMENDACIONES:</p>
        <div style={{ border: "1px solid #000", minHeight: 24, width: "64%", padding: "2px 4px", whiteSpace: "pre-wrap" }}>{valor.observaciones}</div>
      </div>

      <p style={{ fontSize: "8.5pt", marginTop: 14 }}>Se da conformidad del Servicio de Mantenimiento Preventivo para este equipo</p>
      <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 26 }}>
        <div style={{ width: "38%", textAlign: "center" }}>
          <div style={{ borderTop: "1.5px solid #000", paddingTop: 2 }}>Usuario</div>
          <div style={{ fontSize: "8pt" }}>{valor.usuario}</div>
        </div>
      </div>

      <PieOficial meta={formato.meta} sistema={PIE_SGC.sistema} leyenda={PIE_SGC.leyenda} />
    </HojaA4>
  )
}

const formato = definirFormato<Datos>({
  meta: {
    codigo: "P-SIS-02-F03",
    revision: "01",
    nombre: "Conformidad del servicio de mantenimiento preventivo",
    anexo: "Anexo 5",
    momentoSugerido: "CONFORMIDAD",
    firmas: [{ rol: "SOLICITANTE", etiqueta: "Usuario" }],
    cabecera: { ...CABECERA_P_SIS_02, pagina: "11 de 12" },
    pie: "P-SIS-02-F03",
  },
  schema,
  valoresIniciales: (ctx) => ({
    fecha: hoyISO(ctx.fecha),
    sede: "",
    soporteTecnico: nombreCompleto(ctx.usuario),
    dependencia: ctx.solicitud?.areaSolicitante ?? "",
    usuario: nombreCompleto(ctx.solicitud?.solicitante),
    equipos: [filaVacia()],
    actividades: [],
    observaciones: "",
  }),
  Formulario,
  Documento,
})

export default formato

