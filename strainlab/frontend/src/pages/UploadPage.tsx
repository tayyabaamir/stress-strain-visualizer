import { useState, useCallback } from 'react';
import toast from 'react-hot-toast';
import { ArrowRight, FileCheck, Upload, Edit3 } from 'lucide-react';
import { UploadResponse, ColumnMapping } from '../types';
import { uploadFile, uploadManualData } from '../services/api';
import FileUploader from '../components/FileUploader';
import ColumnMapper from '../components/ColumnMapper';
import DataTablePreview from '../components/DataTablePreview';
import ManualDataInput from '../components/ManualDataInput';

interface UploadPageProps {
    uploadData: UploadResponse | null;
    columnMapping: ColumnMapping | null;
    onComplete: (data: UploadResponse, mapping: ColumnMapping) => void;
}

type InputMode = 'file' | 'manual';

export default function UploadPage({
    uploadData,
    columnMapping: initialMapping,
    onComplete,
}: UploadPageProps) {
    const [inputMode, setInputMode] = useState<InputMode>('file');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [data, setData] = useState<UploadResponse | null>(uploadData);
    const [mapping, setMapping] = useState<ColumnMapping | null>(
        initialMapping || null
    );

    const handleFileSelect = useCallback(async (file: File) => {
        setIsLoading(true);
        setError(null);

        try {
            const response = await uploadFile(file);
            setData(response);

            // Initialize mapping with detected columns
            const strainCol = response.detected_strain_column || '';
            const stressCol = response.detected_stress_column || '';

            setMapping({
                strain_column: strainCol,
                stress_column: stressCol,
                strain_unit: 'mm/mm',
                stress_unit: 'MPa',
            });

            toast.success(`Uploaded ${response.filename} successfully`);
        } catch (err) {
            const errorMessage = err instanceof Error ? err.message : 'Upload failed';
            setError(errorMessage);
            toast.error(errorMessage);
        } finally {
            setIsLoading(false);
        }
    }, []);

    const handleManualDataSubmit = useCallback(async (strain: number[], stress: number[]) => {
        setIsLoading(true);
        setError(null);

        try {
            const response = await uploadManualData(strain, stress, 'experimental_data');
            setData(response);

            // Auto-set mapping for manual data
            setMapping({
                strain_column: 'strain',
                stress_column: 'stress',
                strain_unit: 'mm/mm',
                stress_unit: 'MPa',
            });

            toast.success(`Loaded ${strain.length} experimental data points`);
        } catch (err) {
            const errorMessage = err instanceof Error ? err.message : 'Data processing failed';
            setError(errorMessage);
            toast.error(errorMessage);
        } finally {
            setIsLoading(false);
        }
    }, []);

    const handleMappingChange = useCallback((newMapping: ColumnMapping) => {
        setMapping(newMapping);
    }, []);

    const handleContinue = useCallback(() => {
        if (!data || !mapping) return;

        if (!mapping.strain_column || !mapping.stress_column) {
            toast.error('Please select both strain and stress columns');
            return;
        }

        if (mapping.strain_column === mapping.stress_column) {
            toast.error('Strain and stress columns must be different');
            return;
        }

        onComplete(data, mapping);
    }, [data, mapping, onComplete]);

    const handleReset = useCallback(() => {
        setData(null);
        setMapping(null);
        setError(null);
    }, []);

    const isValid =
        data &&
        mapping?.strain_column &&
        mapping?.stress_column &&
        mapping.strain_column !== mapping.stress_column;

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="glass-card p-6">
                <h2 className="text-2xl font-bold text-white mb-2">Input Experimental Data</h2>
                <p className="text-slate-400">
                    Provide your stress-strain experimental data by uploading a file or entering values manually.
                </p>
            </div>

            {/* Input mode selection - only show when no data is loaded */}
            {!data && (
                <div className="glass-card p-6">
                    {/* Input Mode Tabs */}
                    <div className="flex border-b border-slate-700 mb-6">
                        <button
                            onClick={() => setInputMode('file')}
                            className={`flex items-center gap-2 px-4 py-3 font-medium transition-all ${inputMode === 'file'
                                ? 'text-primary-400 border-b-2 border-primary-400'
                                : 'text-slate-400 hover:text-slate-300'
                                }`}
                        >
                            <Upload className="w-4 h-4" />
                            Upload CSV/Excel File
                        </button>
                        <button
                            onClick={() => setInputMode('manual')}
                            className={`flex items-center gap-2 px-4 py-3 font-medium transition-all ${inputMode === 'manual'
                                ? 'text-accent-400 border-b-2 border-accent-400'
                                : 'text-slate-400 hover:text-slate-300'
                                }`}
                        >
                            <Edit3 className="w-4 h-4" />
                            Enter Data Manually
                        </button>
                    </div>

                    {/* File Upload Mode */}
                    {inputMode === 'file' && (
                        <FileUploader
                            onFileSelect={handleFileSelect}
                            isLoading={isLoading}
                            error={error}
                        />
                    )}

                    {/* Manual Input Mode */}
                    {inputMode === 'manual' && (
                        <ManualDataInput
                            onDataSubmit={handleManualDataSubmit}
                            isLoading={isLoading}
                        />
                    )}
                </div>
            )}

            {/* Data loaded - show info, mapping, preview */}
            {data && (
                <>
                    {/* File/Data info */}
                    <div className="glass-card p-4">
                        <div className="flex items-center gap-4">
                            <div className="p-3 bg-accent-500/10 rounded-xl">
                                <FileCheck className="w-6 h-6 text-accent-400" />
                            </div>
                            <div className="flex-1">
                                <p className="text-sm font-medium text-white">{data.filename}</p>
                                <p className="text-xs text-slate-400">
                                    {data.total_rows} data points × {data.total_columns} columns
                                </p>
                            </div>
                            <button
                                onClick={handleReset}
                                className="btn-ghost text-sm"
                            >
                                Use different data
                            </button>
                        </div>
                    </div>

                    {/* Column Mapping - only show for file uploads with multiple columns */}
                    {data.total_columns > 2 && (
                        <div className="glass-card p-6">
                            <h3 className="text-lg font-semibold text-white mb-4">
                                Column Mapping
                            </h3>
                            <ColumnMapper
                                columns={data.columns}
                                mapping={mapping!}
                                onChange={handleMappingChange}
                                detectedStrain={data.detected_strain_column}
                                detectedStress={data.detected_stress_column}
                            />
                        </div>
                    )}

                    {/* Data Preview */}
                    <DataTablePreview
                        data={data.sample_data}
                        title="Data Preview"
                        maxRows={10}
                    />

                    {/* Continue button */}
                    <div className="flex justify-end">
                        <button
                            onClick={handleContinue}
                            disabled={!isValid}
                            className="btn-primary flex items-center gap-2"
                        >
                            <span>Continue to Preprocessing</span>
                            <ArrowRight className="w-5 h-5" />
                        </button>
                    </div>
                </>
            )}
        </div>
    );
}
