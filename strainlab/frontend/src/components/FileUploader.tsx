import { useCallback } from 'react';
import { useDropzone, Accept } from 'react-dropzone';
import { Upload, FileSpreadsheet, AlertCircle } from 'lucide-react';
import { clsx } from 'clsx';

interface FileUploaderProps {
    onFileSelect: (file: File) => void;
    isLoading?: boolean;
    error?: string | null;
    acceptedFormats?: string[];
}

export default function FileUploader({
    onFileSelect,
    isLoading = false,
    error = null,
    acceptedFormats = ['.csv', '.xlsx', '.xls'],
}: FileUploaderProps) {
    const onDrop = useCallback(
        (acceptedFiles: File[]) => {
            if (acceptedFiles.length > 0) {
                onFileSelect(acceptedFiles[0]);
            }
        },
        [onFileSelect]
    );

    const accept: Accept = {
        'text/csv': ['.csv'],
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
        'application/vnd.ms-excel': ['.xls'],
    };

    const { getRootProps, getInputProps, isDragActive, isDragReject } = useDropzone({
        onDrop,
        accept,
        multiple: false,
        disabled: isLoading,
    });

    return (
        <div className="w-full">
            <div
                {...getRootProps()}
                className={clsx(
                    'dropzone',
                    isDragActive && !isDragReject && 'dropzone-active',
                    isDragReject && 'border-red-500 bg-red-500/10',
                    isLoading && 'opacity-50 cursor-not-allowed'
                )}
            >
                <input {...getInputProps()} />

                <div className="flex flex-col items-center gap-4">
                    {isLoading ? (
                        <>
                            <div className="spinner" />
                            <p className="text-slate-300">Processing file...</p>
                        </>
                    ) : isDragActive ? (
                        <>
                            <div className="w-16 h-16 bg-primary-500/20 rounded-full flex items-center justify-center">
                                <Upload className="w-8 h-8 text-primary-400" />
                            </div>
                            <p className="text-lg text-primary-400">Drop the file here</p>
                        </>
                    ) : (
                        <>
                            <div className="w-20 h-20 bg-slate-700/50 rounded-2xl flex items-center justify-center">
                                <FileSpreadsheet className="w-10 h-10 text-slate-400" />
                            </div>
                            <div className="text-center">
                                <p className="text-lg text-slate-200 mb-2">
                                    Drag & drop your data file here
                                </p>
                                <p className="text-sm text-slate-400">
                                    or <span className="text-primary-400 hover:underline">browse files</span>
                                </p>
                            </div>
                            <div className="flex items-center gap-2 mt-2">
                                {acceptedFormats.map((format) => (
                                    <span key={format} className="badge-primary">
                                        {format}
                                    </span>
                                ))}
                            </div>
                        </>
                    )}
                </div>
            </div>

            {error && (
                <div className="mt-4 p-4 bg-red-500/10 border border-red-500/30 rounded-xl flex items-start gap-3">
                    <AlertCircle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
                    <p className="text-sm text-red-400">{error}</p>
                </div>
            )}
        </div>
    );
}
