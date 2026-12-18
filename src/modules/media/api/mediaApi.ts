import { baseApi, getApiBaseUrl } from '@/store/api/baseApi';

export interface UploadMediaPayload {
  file: File;
  fileName?: string;
  targetPath: string;
}

export interface UploadMediaResponse {
  url: string;
  filepath: string;
  urls?: string[];
  filename?: string;
  originalName?: string;
  message?: string;
}

export const mediaApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    uploadMedia: builder.mutation<UploadMediaResponse, UploadMediaPayload>({
      queryFn: () => ({error:{status:410,data:{message:'Utiliza el endpoint del recurso propietario.'}}}),
    }),
  }),
});

export const { useUploadMediaMutation } = mediaApi;

export const getFullMediaUrl = (url?: string | null): string => {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('blob:')) {
    return url;
  }
  const cleanUrl = url.startsWith('/') ? url : `/${url}`;
  // Misma dirección del backend que usa la API, sin el /api final
  return `${getApiBaseUrl().replace(/\/api$/, '')}${cleanUrl}`;
};

