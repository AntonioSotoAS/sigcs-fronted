import type { ReactNode } from "react"
import { cn } from "@/lib/utils"
import type { MetaFormato } from "../tipos"

/**
 * Piezas para armar el DOCUMENTO (réplica del papel, tamaño A4).
 * Usan medidas de impresión (mm/pt) y colores fijos en negro.
 */

export function HojaA4({ orientacion = "vertical", children, className }: { orientacion?: "vertical" | "horizontal"; children: ReactNode; className?: string }) {
  return (
    <div
      data-orientacion={orientacion}
      className={cn(
        "hoja-a4 mx-auto flex flex-col bg-white text-black shadow-[0_2px_10px_rgba(16,24,40,.12)] print:shadow-none",
        className,
      )}
      style={{
        width: orientacion === "vertical" ? "210mm" : "297mm",
        minHeight: orientacion === "vertical" ? "297mm" : "210mm",
        padding: "12mm 14mm",
        fontFamily: "Arial, Helvetica, sans-serif",
        fontSize: "9.5pt",
        lineHeight: 1.35,
      }}
    >
      {children}
    </div>
  )
}

/** Cabecera oficial: logo | título del procedimiento | Código / Versión / Pág. */
export function CabeceraOficial({ meta }: { meta: MetaFormato }) {
  const c = meta.cabecera
  return (
    <table className="mb-5 w-full border-collapse" style={{ border: "1px solid #000" }}>
      <tbody>
        <tr>
          <td style={{ border: "1px solid #000", width: "26%", padding: "4px 6px" }}>
            <img src="/formatos/logo-pj.png" alt="Poder Judicial del Perú" style={{ width: "100%", maxWidth: "150px" }} />
          </td>
          <td style={{ border: "1px solid #000", padding: "4px 8px", textAlign: "center", fontWeight: 700, fontSize: "9pt" }}>
            {c.titulo}
          </td>
          <td style={{ border: "1px solid #000", width: "19%", padding: "3px 6px", fontSize: "8.5pt", lineHeight: 1.6 }}>
            Código: {c.codigoProcedimiento}
            <br />
            Versión: {c.version}
            {c.pagina && (<><br />Pág.: {c.pagina}</>)}
          </td>
        </tr>
      </tbody>
    </table>
  )
}

export function TituloAnexo({ anexo, titulo }: { anexo?: string; titulo: string }) {
  return (
    <div className="mb-4 text-center" style={{ fontWeight: 700 }}>
      {anexo && <p style={{ marginBottom: 4 }}>{anexo.toUpperCase()}</p>}
      <p>{titulo.toUpperCase()}</p>
    </div>
  )
}

/** Pie: código del formato y leyenda de reproducción. */
export function PieOficial({ meta, leyenda = "Prohibida su reproducción sin autorización del Representante de la Dirección", sistema }: {
  meta: MetaFormato
  leyenda?: string
  /** Línea superior del recuadro, ej. "Sistema de Gestión de la Calidad" */
  sistema?: string
}) {
  return (
    <div className="mt-auto pt-6">
      {meta.pie && <p style={{ fontSize: "8.5pt", marginBottom: 10 }}>{meta.pie}</p>}
      <div style={{ border: "1px solid #000", textAlign: "center", fontSize: sistema ? "9pt" : "7.5pt", padding: sistema ? "6px 4px" : "3px", lineHeight: 1.5 }}>
        {sistema && <>{sistema}<br /></>}
        {leyenda}
      </div>
    </div>
  )
}

/** Casilla ☐ / ☒ del papel. */
export function Casilla({ marcada, size = 14 }: { marcada?: boolean; size?: number }) {
  return (
    <span
      aria-label={marcada ? "marcado" : "sin marcar"}
      style={{
        display: "inline-grid",
        placeItems: "center",
        width: size,
        height: size,
        border: "1.2px solid #000",
        borderRadius: 2,
        fontSize: size * 0.8,
        fontWeight: 700,
        lineHeight: 1,
        verticalAlign: "middle",
      }}
    >
      {marcada ? "X" : ""}
    </span>
  )
}

/** Texto sobre línea, como los espacios "_____" del papel. */
export function Linea({ children, minWidth = 120, className }: { children?: ReactNode; minWidth?: number; className?: string }) {
  return (
    <span
      className={className}
      style={{ display: "inline-block", minWidth, borderBottom: "1px solid #000", padding: "0 4px", minHeight: "1.3em" }}
    >
      {children || " "}
    </span>
  )
}

/** Recuadro con título (estilo de la boleta de atención). */
export function Recuadro({ titulo, children, redondeado }: { titulo?: string; children: ReactNode; redondeado?: boolean }) {
  return (
    <div style={{ marginBottom: 8 }}>
      {titulo && <p style={{ fontWeight: 700, fontSize: "9pt", borderBottom: "1.5px solid #000", marginBottom: 4 }}>{titulo}</p>}
      <div style={{ border: "1.5px solid #000", borderRadius: redondeado ? 6 : 0, padding: "6px 8px" }}>{children}</div>
    </div>
  )
}

