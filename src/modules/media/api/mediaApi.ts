import { baseApi } from '@/store/api/baseApi';

export interface UploadMediaPayload {
  file: File;
  fileName?: string;
  targetPath: string; // "la url de ruta donde quiero que se guarde"
}

export interface UploadMediaResponse {
  url: string;
  filepath: string;
  message?: string;
}

export const mediaApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    uploadMedia: builder.mutation<UploadMediaResponse, UploadMediaPayload>({
      query: (payload) => {
        // Usamos FormData porque estamos enviando un archivo (multipart/form-data)
        const formData = new FormData();
        formData.append('file', payload.file);

        if (payload.fileName) {
          formData.append('fileName', payload.fileName);
        }

        // Enviamos la ruta donde queremos guardarlo bajo el campo 'path'
        formData.append('path', payload.targetPath);

        return {
          // Asume que tu backend tiene un endpoint genérico como /media/upload
          // Si la url cambia por completo, podrías poner url: payload.targetPath
          url: '/media/upload',
          method: 'POST',
          body: formData,
          // RTK Query omitirá automáticamente el Content-Type para que el navegador
          // establezca el multipart/form-data correcto con su boundary.
        };
      },
    }),
  }),
});

export const { useUploadMediaMutation } = mediaApi;

/**
 * 💡 EJEMPLO DE USO EN UN COMPONENTE:
 * 
 * import { useUploadMediaMutation } from "@/modules/media/api/mediaApi";
 * 
 * function MiComponente() {
 *   const [uploadMedia, { isLoading }] = useUploadMediaMutation();
 * 
 *   const handleUpload = async (file: File) => {
 *     try {
 *       const response = await uploadMedia({
 *         file: file,
 *         fileName: "mi_foto_perfil.jpg",
 *         targetPath: "usuarios/perfiles" // La ruta que tu backend espera
 *       }).unwrap();
 *       
 *       console.log("Archivo subido a:", response.url);
 *     } catch (error) {
 *       console.error("Error al subir:", error);
 *     }
 *   }
 * }
 */

