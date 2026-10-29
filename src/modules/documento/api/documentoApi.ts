import { baseApi } from "@/store/api/baseApi"
import type { Documento, CreateDocumentoDto, UpdateDocumentoDto } from "../types"

export interface DocumentosQueryParams {
  page?: number
  limit?: number
  fechaInicio?: string
  fechaFin?: string
  search?: string
  unidadGestionId?: number
}

export interface PaginatedDocumentosResponse {
  items: Documento[]
  total: number
  page: number
  limit: number
  totalPages: number
}

export const documentoApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getDocumentos: builder.query<PaginatedDocumentosResponse, DocumentosQueryParams | void>({
      query: (params) => ({
        url: "/documentos",
        params: params || undefined,
      }),
      providesTags: (result) =>
        result?.items
          ? [
            ...result.items.map(({ id }) => ({ type: "Documento" as const, id })),
            { type: "Documento", id: "LIST" },
          ]
          : [{ type: "Documento", id: "LIST" }],
    }),

    getDocumento: builder.query<Documento, number>({
      query: (id) => `/documentos/${id}`,
      providesTags: (_result, _error, id) => [{ type: "Documento", id }],
    }),

    getDocumentosByArea: builder.query<Documento[], number>({
      query: (areaId) => `/documentos/area/${areaId}`,
      providesTags: (_result, _error, areaId) => [
        { type: "Documento", id: `AREA_${areaId}` },
      ],
    }),

    createDocumento: builder.mutation<Documento, CreateDocumentoDto | FormData>({
      query: (data) => ({
        url: "/documentos",
        method: "POST",
        body: data,
      }),
      invalidatesTags: [{ type: "Documento", id: "LIST" }],
    }),

    updateDocumento: builder.mutation<Documento, { id: number; data: UpdateDocumentoDto }>({
      query: ({ id, data }) => ({
        url: `/documentos/${id}`,
        method: "PATCH",
        body: data,
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: "Documento", id },
        { type: "Documento", id: "LIST" },
      ],
    }),

    deleteDocumento: builder.mutation<void, number>({
      query: (id) => ({
        url: `/documentos/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: [{ type: "Documento", id: "LIST" }],
    }),

    // Subida de archivo único al módulo media (/media/upload)
    uploadMediaFile: builder.mutation<{ url: string; filepath: string }, FormData>({
      query: (formData) => ({
        url: "/media/upload",
        method: "POST",
        body: formData,
      }),
    }),

    // Subida múltiple de archivos al módulo media (/media/upload-multiple)
    uploadMultipleMediaFiles: builder.mutation<
      { urls: string[]; files: Array<{ url: string; filepath: string }> },
      FormData
    >({
      query: (formData) => ({
        url: "/media/upload-multiple",
        method: "POST",
        body: formData,
      }),
    }),
  }),
})

export const {
  useGetDocumentosQuery,
  useGetDocumentoQuery,
  useGetDocumentosByAreaQuery,
  useCreateDocumentoMutation,
  useUpdateDocumentoMutation,
  useDeleteDocumentoMutation,
  useUploadMediaFileMutation,
  useUploadMultipleMediaFilesMutation,
} = documentoApi
