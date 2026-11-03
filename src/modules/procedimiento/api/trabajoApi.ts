import { baseApi } from '@/store/api/baseApi';
import type { CreateTareaProcedimientoDto } from '../types';
export const trabajoApi = baseApi.injectEndpoints({ endpoints: b => ({
        trabajoEditarTarea: b.mutation<unknown, {
            id: number;
            data: Partial<CreateTareaProcedimientoDto>;
        }>({ query: ({ id, data }) => ({ url: `/procedimiento/tareas/${id}`, method: 'PATCH', body: data }), invalidatesTags: ['Proceso'] }),
        trabajoDesactivarTarea: b.mutation<unknown, number>({ query: id => ({ url: `/procedimiento/tareas/${id}`, method: 'DELETE' }), invalidatesTags: ['Proceso'] }),
        trabajoDesactivarCronograma: b.mutation<unknown, number>({ query: id => ({ url: `/procedimiento/cronogramas/${id}`, method: 'DELETE' }), invalidatesTags: ['Proceso'] }),
    }) });
export const { useTrabajoEditarTareaMutation, useTrabajoDesactivarTareaMutation, useTrabajoDesactivarCronogramaMutation } = trabajoApi;
