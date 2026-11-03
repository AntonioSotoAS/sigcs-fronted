import type { Area } from "@/modules/area/types"
import type { Proceso } from "@/modules/proceso/types"
import type { Usuario } from "@/modules/usuario/types"
import type { TipoDocumento } from "@/modules/tipo-documento/types"

export interface Documento {
  unidadGestionRel?: { id: number; nombre: string } | null
  id: number
  codigo: string
  nombre: string
  unidadGestion?: string
  tipoDocumento?: TipoDocumento
  area: Area
  proceso?: Proceso
  procedimiento?: Proceso
  responsable?: Usuario
  descripcion?: string
  fechaDocumento?: string
  archivoUrl?: string
  archivoNombre?: string
  archivoTamaño?: string
  pathArchivos?: string[]
  activo: boolean
  createdAt: string
  updatedAt: string
}

export interface CreateDocumentoDto {
  codigo: string
  nombre: string
  unidadGestion?: string
  tipoDocumentoId?: number
  areaId: number
  procesoId?: number
  procedimientoId?: number
  responsableId?: number
  descripcion?: string
  fechaDocumento?: string
  archivoUrl?: string
  archivoNombre?: string
  archivoTamaño?: string
  pathArchivos?: string[]
  activo?: boolean
}

export interface UpdateDocumentoDto extends Partial<CreateDocumentoDto> { }
