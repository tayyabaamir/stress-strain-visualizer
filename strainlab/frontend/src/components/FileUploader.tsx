import { useState, useCallback } from 'react';
import { Upload, FileText, AlertCircle, X } from 'lucide-react';

interface FileUploaderProps {
    onFileSelect: (file: File) => void;
    isLoading: boolean;
    error: string | null;
}

export default function FileUploader({ onFileSelect, isLoading, error }: FileUploaderProps) {
    const [isDragging, setIsDragging] = useState(false);
    const [selectedFile, setSelectedFile] = useState<File | null>(null);

    const handleDragOver = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(true);
    }, []);

    const handleDragLeave = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(false);
    }, []);

    const handleDrop = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(false);

        const files = e.dataTransfer.files;
        if (files.length > 0) {
            const file = files[0];
            setSelectedFile(file);
            onFileSelect(file);
        }
    }, [onFileSelect]);

    const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
        const files = e.target.files;
        if (files && files.length > 0) {
            const file = files[0];
            setSelectedFile(file);
            onFileSelect(file);
        }
    }, [onFileSelect]);

    const handleClear = useCallback(() => {
        setSelectedFile(null);
    }, []);

    return (
        <div className="space-y-4">
            <div
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                className={`relative border-2 border-dashed rounded-xl p-8 text-center transition-all duration-300 ${isDragging
                        ? 'border-primary-400 bg-primary-500/10'
                        : 'border-slate-600 hover:border-slate-500 bg-slate-800/30'
                    } ${isLoading ? 'pointer-events-none opacity-60' : ''}`}
            >
                <input
                    type="file"
                    accept=".csv,.xlsx,.xls"
                    onChange={handleFileInput}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    disabled={isLoading}
                />

                <div className="flex flex-col items-center gap-4">
                    {isLoading ? (
                        <>
                            <div className="w-12 h-12 border-4 border-primary-500 border-t-transparent rounded-full animate-spin" />
                            <p className="text-slate-300">Processing file...</p>
                        </>
                    ) : (
                        <>
                            <div className={`p-4 rounded-full ${isDragging ? 'bg-primary-500/20' : 'bg-slate-700/50'}`}>
                                <Upload className={`w-8 h-8 ${isDragging ? 'text-primary-400' : 'text-slate-400'}`} />
                            </div>
                            <div>
                                <p className="text-lg font-medium text-slate-200">
                                    Drop your file here or click to browse
                                </p>
                                <p className="text-sm text-slate-500 mt-1">
                                    Supports CSV, Excel (.xlsx, .xls)
                                </p>
                            </div>
                        </>
                    )}
                </div>
            </div>

            {selectedFile && !isLoading && (
                <div className="flex items-center gap-3 p-3 bg-slate-800/50 rounded-lg">
                    <FileText className="w-5 h-5 text-accent-400" />
                    <span className="flex-1 text-sm text-slate-300">{selectedFile.name}</span>
                    <button
                        onClick={handleClear}
                        className="p-1 text-slate-500 hover:text-slate-300"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>
            )}

            {error && (
                <div className="flex items-start gap-2 p-3 bg-red-500/10 border border-red-500/30 rounded-lg">
                    <AlertCircle className="w-5 h-5 text-red-400 flex-shrink-0" />
                    <p className="text-sm text-red-400">{error}</p>
                </div>
            )}
        </div>
    );
}
