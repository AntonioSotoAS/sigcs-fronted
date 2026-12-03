import { Download, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { Button } from '@/components/ui/button';
import { useDocEditorDescargarMutation } from '@/modules/documento/editor/documentoEditorApi';
import { useDocumentoContexto } from '@/modules/documento/editor/useDocumentoContexto';
export function DocumentoDescargaButton({ documentoId, indice, nombre }: {
    documentoId: number;
    indice: number;
    nombre: string;
}) {
    const contexto = useDocumentoContexto();
    const [descargar, { isLoading }] = useDocEditorDescargarMutation();
    const ejecutar = async () => {
        if (isLoading || !contexto.puede('documentos.leer'))
            return;
        try {
            const { url } = await descargar({ id: documentoId, indice }).unwrap();
            try {
                const enlace = document.createElement('a');
                enlace.href = url;
                enlace.download = nombre;
                document.body.appendChild(enlace);
                enlace.click();
                enlace.remove();
            }
            finally {
                window.setTimeout(() => URL.revokeObjectURL(url), 1000);
            }
        }
        catch {
            toast.error('No se pudo descargar el archivo. Comprueba tus permisos y la disponibilidad del documento.');
        }
    };
    return <Button type="button" variant="outline" size="sm" disabled={isLoading || !contexto.puede('documentos.leer')} onClick={() => void ejecutar()} title={`Descargar ${nombre}`} className="gap-1.5">{isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}Descargar</Button>;
}
