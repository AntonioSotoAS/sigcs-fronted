import { baseApi } from '@/store/api/baseApi';

export interface UploadMediaPayload {
  file: File;
  fileName?: string;
  targetPath: string;
}

export interface UploadMediaResponse {
  url: string;
  filepath: string;
  urls?: string[];
  message?: string;
}

export const mediaApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    uploadMedia: builder.mutation<UploadMediaResponse, UploadMediaPayload>({
      query: (payload) => {
        const formData = new FormData();
        formData.append('file', payload.file);
        formData.append('files', payload.file);

        if (payload.fileName) {
          formData.append('fileName', payload.fileName);
        }

        formData.append('path', payload.targetPath);

        return {
          url: '/media/upload',
          method: 'POST',
          body: formData,
        };
      },
    }),
  }),
});

export const { useUploadMediaMutation } = mediaApi;
