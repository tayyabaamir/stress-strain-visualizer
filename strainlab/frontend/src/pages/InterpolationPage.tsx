import { useState, useCallback } from 'react';
import toast from 'react-hot-toast';
import { ArrowRight, ArrowLeft, Loader2 } from 'lucide-react';
import {
    InterpolationMethod,
    SplineBoundary,
    InterpolateResponse,
    CompareResponse,
    CleanStats,
} from '../types';
import { interpolateData, compareMethods } from '../services/api';
import InterpolationControls from '../components/InterpolationControls';
import StressStrainPlot from '../components/StressStrainPlot';

interface InterpolationPageProps {
    datasetId: string;
    cleanStats: CleanStats | null;
    onComplete: (
        response: InterpolateResponse,
        method: InterpolationMethod,
        params: {
            resolution: number;
            polynomialDegree: number;
            splineBoundary: SplineBoundary;
            allowExtrapolation: boolean;
        },
        compare?: CompareResponse
    ) => void;
    onBack: () => void;
}

export default function InterpolationPage({
    datasetId,
    cleanStats,
    onComplete,
    onBack,
}: InterpolationPageProps) {
    const [method, setMethod] = useState<InterpolationMethod>('cubic_spline');
    const [resolution, setResolution] = useState(500);
    const [polynomialDegree, setPolynomialDegree] = useState(3);
    const [splineBoundary, setSplineBoundary] = useState<SplineBoundary>('natural');
    const [allowExtrapolation, setAllowExtrapolation] = useState(false);

    const [compareModeEnabled, setCompareModeEnabled] = useState(false);
    const [selectedCompareMethods, setSelectedCompareMethods] = useState<InterpolationMethod[]>([
        'linear',
        'cubic_spline',
    ]);

    const [isProcessing, setIsProcessing] = useState(false);
    const [interpolatedData, setInterpolatedData] = useState<InterpolateResponse | null>(null);
    const [compareData, setCompareData] = useState<CompareResponse | null>(null);

    const handleInterpolate = useCallback(async () => {
        setIsProcessing(true);
        try {
            // Single method interpolation
            const response = await interpolateData({
                dataset_id: datasetId,
                method,
                resolution,
                polynomial_degree: method === 'polynomial' ? polynomialDegree : undefined,
                spline_boundary: method === 'cubic_spline' ? splineBoundary : undefined,
                allow_extrapolation: allowExtrapolation,
            });

            setInterpolatedData(response);

            // Compare mode
            if (compareModeEnabled && selectedCompareMethods.length >= 2) {
                const comparison = await compareMethods(datasetId, selectedCompareMethods, resolution);
                setCompareData(comparison);
            } else {
                setCompareData(null);
            }

            // Show warnings
            if (response.warnings.length > 0) {
                response.warnings.forEach((w) => toast(w, { icon: '⚠️' }));
            }

            toast.success('Interpolation completed');
        } catch (err) {
            const errorMessage = err instanceof Error ? err.message : 'Interpolation failed';
            toast.error(errorMessage);
        } finally {
            setIsProcessing(false);
        }
    }, [
        datasetId,
        method,
        resolution,
        polynomialDegree,
        splineBoundary,
        allowExtrapolation,
        compareModeEnabled,
        selectedCompareMethods,
    ]);

    const handleContinue = useCallback(() => {
        if (!interpolatedData) {
            toast.error('Please run interpolation first');
            return;
        }

        onComplete(
            interpolatedData,
            method,
            { resolution, polynomialDegree, splineBoundary, allowExtrapolation },
            compareData || undefined
        );
    }, [
        interpolatedData,
        method,
        resolution,
        polynomialDegree,
        splineBoundary,
        allowExtrapolation,
        compareData,
        onComplete,
    ]);

    // Generate plot traces
    const getPlotTraces = () => {
        type PlotTrace = {
            strain: number[];
            stress: number[];
            name: string;
            mode: 'markers' | 'lines';
            color: string;
            size?: number;
        };

        if (compareModeEnabled && compareData) {
            const colors = ['#6366F1', '#10B981', '#F59E0B', '#EF4444'];
            const traces: PlotTrace[] = [
                {
                    strain: compareData.original_strain,
                    stress: compareData.original_stress,
                    name: 'Original Data',
                    mode: 'markers',
                    color: '#94A3B8',
                    size: 6,
                },
            ];

            Object.entries(compareData.results).forEach(([methodName, stressValues], idx) => {
                if (stressValues) {
                    traces.push({
                        strain: compareData.strain_values,
                        stress: stressValues,
                        name: methodName,
                        mode: 'lines',
                        color: colors[idx % colors.length],
                    });
                }
            });

            return traces;
        }

        if (interpolatedData) {
            return [
                {
                    strain: interpolatedData.original_strain,
                    stress: interpolatedData.original_stress,
                    name: 'Original Data',
                    mode: 'markers' as const,
                    color: '#94A3B8',
                    size: 6,
                },
                {
                    strain: interpolatedData.strain_values,
                    stress: interpolatedData.stress_values,
                    name: `Interpolated (${interpolatedData.method})`,
                    mode: 'lines' as const,
                    color: '#6366F1',
                    size: undefined,
                },
            ];
        }

        return [];
    };

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="glass-card p-6">
                <h2 className="text-2xl font-bold text-white mb-2">Interpolation</h2>
                <p className="text-slate-400">
                    Choose an interpolation method and configure parameters to construct a
                    smooth stress-strain curve.
                </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Controls */}
                <div className="space-y-6">
                    <div className="glass-card p-6">
                        <InterpolationControls
                            method={method}
                            resolution={resolution}
                            polynomialDegree={polynomialDegree}
                            splineBoundary={splineBoundary}
                            allowExtrapolation={allowExtrapolation}
                            compareModeEnabled={compareModeEnabled}
                            selectedCompareeMethods={selectedCompareMethods}
                            onMethodChange={setMethod}
                            onResolutionChange={setResolution}
                            onPolynomialDegreeChange={setPolynomialDegree}
                            onSplineBoundaryChange={setSplineBoundary}
                            onExtrapolationChange={setAllowExtrapolation}
                            onCompareModeChange={setCompareModeEnabled}
                            onCompareMethodsChange={setSelectedCompareMethods}
                        />

                        <div className="mt-6 flex justify-end">
                            <button
                                onClick={handleInterpolate}
                                disabled={isProcessing}
                                className="btn-accent flex items-center gap-2"
                            >
                                {isProcessing ? (
                                    <>
                                        <Loader2 className="w-4 h-4 animate-spin" />
                                        <span>Processing...</span>
                                    </>
                                ) : (
                                    <span>Run Interpolation</span>
                                )}
                            </button>
                        </div>
                    </div>

                    {/* Interpolation info */}
                    {interpolatedData && (
                        <div className="glass-card p-6">
                            <h3 className="text-lg font-semibold text-white mb-4">
                                Interpolation Results
                            </h3>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="stat-card">
                                    <p className="stat-value text-primary-400">
                                        {interpolatedData.strain_values.length}
                                    </p>
                                    <p className="stat-label">Output Points</p>
                                </div>
                                <div className="stat-card">
                                    <p className="stat-value text-accent-400">
                                        {interpolatedData.method}
                                    </p>
                                    <p className="stat-label">Method</p>
                                </div>
                            </div>

                            <div className="mt-4 p-3 bg-slate-800/50 rounded-lg">
                                <p className="text-sm text-slate-400">Domain</p>
                                <p className="font-mono text-slate-300">
                                    [{interpolatedData.domain[0].toFixed(6)},{' '}
                                    {interpolatedData.domain[1].toFixed(6)}]
                                </p>
                            </div>
                        </div>
                    )}
                </div>

                {/* Chart */}
                <div>
                    {getPlotTraces().length > 0 ? (
                        <StressStrainPlot
                            traces={getPlotTraces()}
                            title={
                                compareModeEnabled
                                    ? 'Method Comparison'
                                    : 'Interpolated Stress-Strain Curve'
                            }
                            height={550}
                        />
                    ) : (
                        <div className="glass-card h-[550px] flex items-center justify-center">
                            {isProcessing ? (
                                <div className="text-center">
                                    <Loader2 className="w-10 h-10 text-primary-400 animate-spin mx-auto mb-4" />
                                    <p className="text-slate-400">Running interpolation...</p>
                                </div>
                            ) : (
                                <div className="text-center">
                                    <p className="text-slate-500 mb-2">
                                        Select a method and click "Run Interpolation"
                                    </p>
                                    <p className="text-xs text-slate-600">
                                        {cleanStats
                                            ? `${cleanStats.cleaned_rows} data points available`
                                            : ''}
                                    </p>
                                </div>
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
                    disabled={!interpolatedData || isProcessing}
                    className="btn-primary flex items-center gap-2"
                >
                    <span>Continue to Results</span>
                    <ArrowRight className="w-5 h-5" />
                </button>
            </div>
        </div>
    );
}
