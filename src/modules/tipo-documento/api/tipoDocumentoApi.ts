import { baseApi } from "@/store/api/baseApi"
import type { TipoDocumento, CreateTipoDocumentoDto, UpdateTipoDocumentoDto } from "../types"

export const tipoDocumentoApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getTiposDocumento: builder.query<TipoDocumento[], void>({
      query: () => "/tipos-documento",
      providesTags: (result) =>
        result
          ? [
              ...result.map(({ id }) => ({ type: "TipoDocumento" as const, id })),
              { type: "TipoDocumento", id: "LIST" },
            ]
          : [{ type: "TipoDocumento", id: "LIST" }],
    }),

    getTipoDocumento: builder.query<TipoDocumento, number>({
      query: (id) => `/tipos-documento/${id}`,
      providesTags: (_result, _error, id) => [{ type: "TipoDocumento", id }],
    }),

    createTipoDocumento: builder.mutation<TipoDocumento, CreateTipoDocumentoDto>({
      query: (data) => ({
        url: "/tipos-documento",
        method: "POST",
        body: data,
      }),
      invalidatesTags: [{ type: "TipoDocumento", id: "LIST" }],
    }),

    updateTipoDocumento: builder.mutation<TipoDocumento, { id: number; data: UpdateTipoDocumentoDto }>({
      query: ({ id, data }) => ({
        url: `/tipos-documento/${id}`,
        method: "PATCH",
        body: data,
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: "TipoDocumento", id },
        { type: "TipoDocumento", id: "LIST" },
      ],
    }),

    deleteTipoDocumento: builder.mutation<void, number>({
      query: (id) => ({
        url: `/tipos-documento/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: [{ type: "TipoDocumento", id: "LIST" }],
    }),
  }),
})

export const {
  useGetTiposDocumentoQuery,
  useGetTipoDocumentoQuery,
  useCreateTipoDocumentoMutation,
  useUpdateTipoDocumentoMutation,
  useDeleteTipoDocumentoMutation,
} = tipoDocumentoApi
