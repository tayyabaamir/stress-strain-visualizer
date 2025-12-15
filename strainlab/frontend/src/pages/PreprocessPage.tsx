import { useState, useCallback, useEffect } from 'react';
import toast from 'react-hot-toast';
import { ArrowRight, ArrowLeft, Loader2 } from 'lucide-react';
import {
    ColumnMapping,
    CleaningOptions,
    CleanResponse,
    CleanStats,
} from '../types';
import { cleanData, getCleanedData } from '../services/api';
import PreprocessingControls from '../components/PreprocessingControls';
import StressStrainPlot from '../components/StressStrainPlot';

interface PreprocessPageProps {
    datasetId: string;
    columnMapping: ColumnMapping;
    cleaningOptions: CleaningOptions;
    onComplete: (response: CleanResponse, options: CleaningOptions) => void;
    onBack: () => void;
}

export default function PreprocessPage({
    datasetId,
    columnMapping,
    cleaningOptions: initialOptions,
    onComplete,
    onBack,
}: PreprocessPageProps) {
    const [options, setOptions] = useState<CleaningOptions>(initialOptions);
    const [isProcessing, setIsProcessing] = useState(false);
    const [previewData, setPreviewData] = useState<{
        strain: number[];
        stress: number[];
    } | null>(null);
    const [stats, setStats] = useState<CleanStats | null>(null);
    const [lastResponse, setLastResponse] = useState<CleanResponse | null>(null);

    // Estimated strain range from sample (for UI)
    const [strainRange, setStrainRange] = useState({ min: 0, max: 0.2 });

    // Load initial preview
    useEffect(() => {
        handlePreviewUpdate();
    }, []);

    const handlePreviewUpdate = useCallback(async () => {
        setIsProcessing(true);
        try {
            const response = await cleanData(datasetId, columnMapping, options);
            setLastResponse(response);
            setStats(response.stats);

            // Get full cleaned data for plotting
            const data = await getCleanedData(datasetId);
            setPreviewData(data);
            setStrainRange({
                min: response.stats.strain_min,
                max: response.stats.strain_max,
            });
        } catch (err) {
            const errorMessage = err instanceof Error ? err.message : 'Processing failed';
            toast.error(errorMessage);
        } finally {
            setIsProcessing(false);
        }
    }, [datasetId, columnMapping, options]);

    const handleOptionsChange = useCallback((newOptions: CleaningOptions) => {
        setOptions(newOptions);
    }, []);

    const handleApply = useCallback(async () => {
        await handlePreviewUpdate();
        toast.success('Preprocessing applied');
    }, [handlePreviewUpdate]);

    const handleContinue = useCallback(() => {
        if (!lastResponse) {
            toast.error('Please apply preprocessing first');
            return;
        }
        onComplete(lastResponse, options);
    }, [lastResponse, options, onComplete]);

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="glass-card p-6">
                <h2 className="text-2xl font-bold text-white mb-2">Preprocess Data</h2>
                <p className="text-slate-400">
                    Clean and prepare your data for interpolation. Configure options and
                    preview the results.
                </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Controls */}
                <div className="space-y-6">
                    <div className="glass-card p-6">
                        <h3 className="text-lg font-semibold text-white mb-4">
                            Preprocessing Options
                        </h3>
                        <PreprocessingControls
                            options={options}
                            onChange={handleOptionsChange}
                            strainRange={strainRange}
                        />

                        <div className="mt-6 flex justify-end">
                            <button
                                onClick={handleApply}
                                disabled={isProcessing}
                                className="btn-secondary flex items-center gap-2"
                            >
                                {isProcessing ? (
                                    <>
                                        <Loader2 className="w-4 h-4 animate-spin" />
                                        <span>Processing...</span>
                                    </>
                                ) : (
                                    <span>Apply & Preview</span>
                                )}
                            </button>
                        </div>
                    </div>

                    {/* Stats */}
                    {stats && (
                        <div className="glass-card p-6">
                            <h3 className="text-lg font-semibold text-white mb-4">
                                Dataset Statistics
                            </h3>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="stat-card">
                                    <p className="stat-value">{stats.original_rows}</p>
                                    <p className="stat-label">Original Rows</p>
                                </div>
                                <div className="stat-card">
                                    <p className="stat-value text-accent-400">{stats.cleaned_rows}</p>
                                    <p className="stat-label">Cleaned Rows</p>
                                </div>
                                <div className="stat-card">
                                    <p className="stat-value text-amber-400">{stats.rows_dropped}</p>
                                    <p className="stat-label">Rows Dropped</p>
                                </div>
                                <div className="stat-card">
                                    <p className={`stat-value ${stats.is_monotonic ? 'text-accent-400' : 'text-red-400'}`}>
                                        {stats.is_monotonic ? 'Yes' : 'No'}
                                    </p>
                                    <p className="stat-label">Monotonic</p>
                                </div>
                            </div>

                            <div className="mt-4 grid grid-cols-2 gap-4 text-sm">
                                <div className="p-3 bg-slate-800/50 rounded-lg">
                                    <p className="text-slate-500">Strain Range</p>
                                    <p className="font-mono text-slate-300">
                                        [{stats.strain_min.toFixed(6)}, {stats.strain_max.toFixed(6)}]
                                    </p>
                                </div>
                                <div className="p-3 bg-slate-800/50 rounded-lg">
                                    <p className="text-slate-500">Stress Range</p>
                                    <p className="font-mono text-slate-300">
                                        [{stats.stress_min.toFixed(2)}, {stats.stress_max.toFixed(2)}] MPa
                                    </p>
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                {/* Preview Chart */}
                <div>
                    {previewData ? (
                        <StressStrainPlot
                            traces={[
                                {
                                    strain: previewData.strain,
                                    stress: previewData.stress,
                                    name: 'Cleaned Data',
                                    mode: 'markers',
                                    color: '#6366F1',
                                },
                            ]}
                            title="Data Preview"
                            height={500}
                        />
                    ) : (
                        <div className="glass-card h-[500px] flex items-center justify-center">
                            {isProcessing ? (
                                <div className="text-center">
                                    <Loader2 className="w-10 h-10 text-primary-400 animate-spin mx-auto mb-4" />
                                    <p className="text-slate-400">Processing data...</p>
                                </div>
                            ) : (
                                <p className="text-slate-500">
                                    Click "Apply & Preview" to see the cleaned data
                                </p>
                            )}
                        </div>
                    )}
                </div>
            </div>

            {/* Navigation */}
            <div className="flex justify-between">
                <button onClick={onBack} className="btn-secondary flex items-center gap-2">
                    <ArrowLeft className="w-5 h-5" />
                    <span>Back</span>
                </button>
                <button
                    onClick={handleContinue}
                    disabled={!lastResponse || isProcessing}
                    className="btn-primary flex items-center gap-2"
                >
                    <span>Continue to Interpolation</span>
                    <ArrowRight className="w-5 h-5" />
                </button>
            </div>
        </div>
    );
}
