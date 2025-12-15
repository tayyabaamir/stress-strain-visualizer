import { useState, useCallback, useEffect } from 'react';
import toast from 'react-hot-toast';
import { ArrowLeft, Loader2, RotateCcw, CheckCircle } from 'lucide-react';
import {
    ColumnMapping,
    CleaningOptions,
    InterpolateResponse,
    CompareResponse,
    InterpolationMethod,
    SplineBoundary,
    LinearRegion,
    PropertiesResponse,
} from '../types';
import {
    extractProperties,
    autoDetectLinearRegion,
    generateReport,
    exportCSV,
} from '../services/api';
import StressStrainPlot from '../components/StressStrainPlot';
import PropertiesCard from '../components/PropertiesCard';
import ExportPanel from '../components/ExportPanel';
import LinearRegionSelector from '../components/LinearRegionSelector';

interface ResultsPageProps {
    datasetId: string;
    filename: string;
    columnMapping: ColumnMapping;
    cleaningOptions: CleaningOptions;
    interpolatedData: InterpolateResponse;
    interpolationMethod: InterpolationMethod;
    interpolationParams: {
        resolution: number;
        polynomialDegree: number;
        splineBoundary: SplineBoundary;
        allowExtrapolation: boolean;
    };
    compareData?: CompareResponse | null;
    linearRegion: LinearRegion;
    setLinearRegion: (region: LinearRegion) => void;
    propertiesData: PropertiesResponse | null;
    onPropertiesExtracted: (response: PropertiesResponse) => void;
    onBack: () => void;
    onReset: () => void;
}

export default function ResultsPage({
    datasetId,
    filename,
    columnMapping,
    cleaningOptions,
    interpolatedData,
    interpolationMethod,
    interpolationParams,
    linearRegion,
    setLinearRegion,
    propertiesData,
    onPropertiesExtracted,
    onBack,
    onReset,
}: ResultsPageProps) {
    const [isExtracting, setIsExtracting] = useState(false);
    const [isAutoDetecting, setIsAutoDetecting] = useState(false);
    const [isGeneratingReport, setIsGeneratingReport] = useState(false);
    const [localProperties, setLocalProperties] = useState<PropertiesResponse | null>(
        propertiesData
    );

    // Guard against null interpolatedData
    if (!interpolatedData) {
        return (
            <div className="glass-card h-[400px] flex items-center justify-center">
                <div className="text-center">
                    <Loader2 className="w-10 h-10 text-primary-400 animate-spin mx-auto mb-4" />
                    <p className="text-slate-400">Loading interpolation data...</p>
                    <button onClick={onBack} className="btn-secondary mt-4">
                        Go Back
                    </button>
                </div>
            </div>
        );
    }

    const strainRange = {
        min: interpolatedData.domain[0],
        max: interpolatedData.domain[1],
    };

    // Extract properties on mount if not already done
    useEffect(() => {
        if (!localProperties) {
            handleExtractProperties();
        }
    }, []);

    const handleExtractProperties = useCallback(async () => {
        setIsExtracting(true);
        try {
            const response = await extractProperties(
                datasetId,
                linearRegion,
                true,
                interpolationMethod
            );
            setLocalProperties(response);
            onPropertiesExtracted(response);

            if (response.warnings.length > 0) {
                response.warnings.forEach((w) => toast(w, { icon: 'ℹ️' }));
            }
        } catch (err) {
            const errorMessage = err instanceof Error ? err.message : 'Extraction failed';
            toast.error(errorMessage);
        } finally {
            setIsExtracting(false);
        }
    }, [datasetId, linearRegion, interpolationMethod, onPropertiesExtracted]);

    const handleAutoDetect = useCallback(async () => {
        setIsAutoDetecting(true);
        try {
            const result = await autoDetectLinearRegion(datasetId);
            setLinearRegion({
                ...linearRegion,
                strain_start: result.strain_start,
                strain_end: result.strain_end,
            });
            toast.success(
                `Detected linear region: [${result.strain_start.toFixed(4)}, ${result.strain_end.toFixed(4)}]`
            );

            // Re-extract properties with new region
            setTimeout(() => handleExtractProperties(), 100);
        } catch (err) {
            const errorMessage = err instanceof Error ? err.message : 'Auto-detection failed';
            toast.error(errorMessage);
        } finally {
            setIsAutoDetecting(false);
        }
    }, [datasetId, linearRegion, setLinearRegion, handleExtractProperties]);

    const handleExportCSV = useCallback(async () => {
        const blob = await exportCSV(datasetId, true, true);
        downloadBlob(blob, `strainlab_data_${datasetId.slice(0, 8)}.csv`);
    }, [datasetId]);

    const handleExportInterpolated = useCallback(async () => {
        // Create CSV from interpolated data
        const csvContent = [
            'strain,stress',
            ...interpolatedData.strain_values.map(
                (s, i) => `${s},${interpolatedData.stress_values[i]}`
            ),
        ].join('\n');
        const blob = new Blob([csvContent], { type: 'text/csv' });
        downloadBlob(blob, `strainlab_interpolated_${datasetId.slice(0, 8)}.csv`);
    }, [interpolatedData, datasetId]);

    const handleGenerateReport = useCallback(async () => {
        if (!localProperties) {
            toast.error('Please extract properties first');
            return;
        }

        setIsGeneratingReport(true);
        try {
            const blob = await generateReport(
                datasetId,
                filename,
                columnMapping,
                cleaningOptions,
                interpolationMethod,
                interpolationParams,
                localProperties.properties
            );
            downloadBlob(blob, `strainlab_report_${datasetId.slice(0, 8)}.pdf`);
        } catch (err) {
            const errorMessage = err instanceof Error ? err.message : 'Report generation failed';
            toast.error(errorMessage);
        } finally {
            setIsGeneratingReport(false);
        }
    }, [
        datasetId,
        filename,
        columnMapping,
        cleaningOptions,
        interpolationMethod,
        interpolationParams,
        localProperties,
    ]);

    const downloadBlob = (blob: Blob, filename: string) => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };

    // Build plot traces
    const plotTraces = [
        {
            strain: interpolatedData.original_strain,
            stress: interpolatedData.original_stress,
            name: 'Experimental Data',
            mode: 'markers' as const,
            color: '#94A3B8',
            size: 6,
        },
        {
            strain: interpolatedData.strain_values,
            stress: interpolatedData.stress_values,
            name: 'Interpolated Curve',
            mode: 'lines' as const,
            color: '#6366F1',
            size: undefined,
        },
    ];

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="glass-card p-6">
                <div className="flex items-center justify-between">
                    <div>
                        <h2 className="text-2xl font-bold text-white mb-2">
                            Analysis Results
                        </h2>
                        <p className="text-slate-400">
                            View extracted mechanical properties and export your results.
                        </p>
                    </div>
                    <div className="flex items-center gap-2">
                        {localProperties && (
                            <span className="badge-success flex items-center gap-1">
                                <CheckCircle className="w-3 h-3" />
                                Analysis Complete
                            </span>
                        )}
                    </div>
                </div>
            </div>

            {/* Main content */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Chart */}
                <div className="space-y-6">
                    <StressStrainPlot
                        traces={plotTraces}
                        title="Stress-Strain Curve with Properties"
                        height={450}
                        yieldPoint={
                            localProperties?.properties?.yield_strain !== null &&
                                localProperties?.properties?.yield_strength !== null
                                ? {
                                    strain: localProperties?.properties?.yield_strain ?? 0,
                                    stress: localProperties?.properties?.yield_strength ?? 0,
                                }
                                : null
                        }
                        offsetLine={localProperties?.offset_line || null}
                        linearFitLine={localProperties?.linear_fit_line || null}
                    />

                    {/* Linear Region Selector */}
                    <LinearRegionSelector
                        region={linearRegion}
                        onChange={setLinearRegion}
                        strainRange={strainRange}
                        onAutoDetect={handleAutoDetect}
                        isLoading={isAutoDetecting}
                    />

                    <div className="flex justify-center">
                        <button
                            onClick={handleExtractProperties}
                            disabled={isExtracting}
                            className="btn-accent flex items-center gap-2"
                        >
                            {isExtracting ? (
                                <>
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                    <span>Extracting...</span>
                                </>
                            ) : (
                                <>
                                    <RotateCcw className="w-4 h-4" />
                                    <span>Re-extract Properties</span>
                                </>
                            )}
                        </button>
                    </div>
                </div>

                {/* Properties & Export */}
                <div className="space-y-6">
                    {localProperties ? (
                        <>
                            <PropertiesCard properties={localProperties.properties} />
                            <ExportPanel
                                onExportCSV={handleExportCSV}
                                onExportInterpolated={handleExportInterpolated}
                                onGenerateReport={handleGenerateReport}
                                isGeneratingReport={isGeneratingReport}
                            />
                        </>
                    ) : (
                        <div className="glass-card h-[400px] flex items-center justify-center">
                            {isExtracting ? (
                                <div className="text-center">
                                    <Loader2 className="w-10 h-10 text-primary-400 animate-spin mx-auto mb-4" />
                                    <p className="text-slate-400">Extracting properties...</p>
                                </div>
                            ) : (
                                <p className="text-slate-500">
                                    Properties will appear here after extraction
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
                    <span>Back to Interpolation</span>
                </button>
                <button onClick={onReset} className="btn-primary flex items-center gap-2">
                    <RotateCcw className="w-5 h-5" />
                    <span>Start New Analysis</span>
                </button>
            </div>
        </div>
    );
}
