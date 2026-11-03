interface MediaFileUploaderProps {
    targetPath: string;
    onFileUploaded: (fileData: {
        url: string;
        filename: string;
        originalName: string;
        size?: number;
    }) => void;
    onFileRemoved?: () => void;
    initialUrl?: string;
    initialName?: string;
    label?: string;
    description?: string;
    accept?: string;
    disabled?: boolean;
    required?: boolean;
}
export function MediaFileUploader({ label = 'Documento o evidencia' }: MediaFileUploaderProps) {
    return <div className="rounded border p-3 text-sm"><strong>{label}</strong><p>Utiliza la carga de archivos del documento, procedimiento, manual o solicitud correspondiente.</p></div>;
}
