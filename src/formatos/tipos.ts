import type { ComponentType } from "react"
import type { z } from "zod"

export type MomentoFormato = "REGISTRO" | "ATENCION" | "CONFORMIDAD" | "INTERNO"

export const ETIQUETA_MOMENTO: Record<MomentoFormato, string> = {
  REGISTRO: "Al registrar la solicitud",
  ATENCION: "En la atención",
  CONFORMIDAD: "En la conformidad",
  INTERNO: "Registro interno del área",
}

/** Quién llena el formato según su momento (se configura en el procedimiento). */
export const QUIEN_LLENA: Record<MomentoFormato, string> = {
  REGISTRO: "Solicitante · al registrar",
  ATENCION: "Responsable que atiende · en la atención",
  CONFORMIDAD: "Solicitante · al dar conformidad",
  INTERNO: "Personal del área · registro interno",
}

/** Datos que el sistema ya conoce y sirven para autocompletar. */
export interface ContextoFormato {
  fecha: Date
  usuario?: {
    nombres?: string
    apellidoPaterno?: string
    apellidoMaterno?: string
    dni?: string
    correo?: string
    area?: string
    escalafon?: string
    dependencia?: string
    cargo?: string
  }
  solicitud?: {
    id?: number
    codigo?: string
    asunto?: string
    descripcion?: string
    fecha?: string
    solicitante?: { nombres?: string; apellidoPaterno?: string; apellidoMaterno?: string; dni?: string }
    areaSolicitante?: string
  }
  procedimiento?: { id?: number; codigo?: string; version?: string; nombre?: string }
}

export interface MetaFormato {
  /** Código del formato, ej. P-SIS-01-F02 */
  codigo: string
  /** Revisión, ej. 02 */
  revision: string
  nombre: string
  anexo?: string
  momentoSugerido: MomentoFormato
  /** Cabecera oficial del documento */
  cabecera: { titulo: string; codigoProcedimiento: string; version: string; pagina?: string }
  /** Texto del pie que identifica el formato, ej. "P-SIS-01-F02. Rev. 02" */
  pie?: string
  orientacion?: "vertical" | "horizontal"
  /** Firmas digitales que lleva el documento, en orden. Sin firmas = no se firma. */
  firmas?: FirmaRequerida[]
}

export type ErroresFormato = Record<string, string>

/** Quién firma: INGENIERO (quien atiende), SOLICITANTE, RESPONSABLE (jefe / VºB°). */
export type RolFirma = "INGENIERO" | "SOLICITANTE" | "RESPONSABLE"
export interface FirmaRequerida { rol: RolFirma; etiqueta: string }

export interface PropsFormulario<T> {
  valor: T
  onChange: (valor: T) => void
  soloLectura?: boolean
  errores?: ErroresFormato
  contexto: ContextoFormato
}

export interface PropsDocumento<T> {
  valor: T
  contexto: ContextoFormato
}

/** Contrato que cumple cada formato digital (un archivo por código y revisión). */
export interface FormatoDef<T = Record<string, unknown>> {
  meta: MetaFormato
  schema: z.ZodType<T>
  valoresIniciales: (contexto: ContextoFormato) => T
  Formulario: ComponentType<PropsFormulario<T>>
  Documento: ComponentType<PropsDocumento<T>>
  /** Opcional: resume lo llenado para autocompletar asunto y descripción de la solicitud. */
  resumen?: (valor: T) => { asunto?: string; descripcion?: string }
}

/** Ayuda de tipos para declarar un formato. */
export function definirFormato<T>(def: FormatoDef<T>): FormatoDef<T> {
  return def
}
