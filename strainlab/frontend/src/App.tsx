import { useState, useCallback } from 'react';
import { Toaster } from 'react-hot-toast';
import {
    UploadResponse,
    ColumnMapping,
    CleaningOptions,
    CleanResponse,
    InterpolateResponse,
    CompareResponse,
    PropertiesResponse,
    InterpolationMethod,
    SplineBoundary,
    LinearRegion,
    Step,
} from './types';

// Pages
import HomePage from './pages/HomePage';
import UploadPage from './pages/UploadPage';
import PreprocessPage from './pages/PreprocessPage';
import InterpolationPage from './pages/InterpolationPage';
import ResultsPage from './pages/ResultsPage';

// Components
import Navbar from './components/Navbar';
import StepIndicator from './components/StepIndicator';

function App() {
    // Home page state
    const [showHomePage, setShowHomePage] = useState(true);

    // Navigation state
    const [currentStep, setCurrentStep] = useState<Step>('upload');
    const [completedSteps, setCompletedSteps] = useState<Set<Step>>(new Set());

    // Data state
    const [uploadData, setUploadData] = useState<UploadResponse | null>(null);
    const [columnMapping, setColumnMapping] = useState<ColumnMapping | null>(null);
    const [cleaningOptions, setCleaningOptions] = useState<CleaningOptions>({
        drop_nans: true,
        remove_duplicates: true,
        duplicate_strategy: 'mean',
        smoothing_method: 'none',
        smoothing_window: 5,
        savgol_order: 3,
        crop_strain_min: null,
        crop_strain_max: null,
    });
    const [cleanResponse, setCleanResponse] = useState<CleanResponse | null>(null);
    const [interpolatedData, setInterpolatedData] = useState<InterpolateResponse | null>(null);
    const [compareData, setCompareData] = useState<CompareResponse | null>(null);
    const [interpolationMethod, setInterpolationMethod] = useState<InterpolationMethod>('cubic_spline');
    const [interpolationParams, setInterpolationParams] = useState<{
        resolution: number;
        polynomialDegree: number;
        splineBoundary: SplineBoundary;
        allowExtrapolation: boolean;
    }>({
        resolution: 500,
        polynomialDegree: 3,
        splineBoundary: 'natural',
        allowExtrapolation: false,
    });
    const [linearRegion, setLinearRegion] = useState<LinearRegion>({
        strain_start: 0,
        strain_end: 0.01,
        auto_detect: true,
    });
    const [propertiesData, setPropertiesData] = useState<PropertiesResponse | null>(null);

    // Navigation handlers
    const goToStep = useCallback((step: Step) => {
        setCurrentStep(step);
    }, []);

    const completeStep = useCallback((step: Step) => {
        setCompletedSteps((prev) => new Set([...prev, step]));
    }, []);

    // Upload handlers
    const handleUploadComplete = useCallback(
        (data: UploadResponse, mapping: ColumnMapping) => {
            setUploadData(data);
            setColumnMapping(mapping);
            completeStep('upload');
            goToStep('preprocess');
        },
        [completeStep, goToStep]
    );

    // Preprocess handlers
    const handlePreprocessComplete = useCallback(
        (response: CleanResponse, options: CleaningOptions) => {
            setCleanResponse(response);
            setCleaningOptions(options);
            // Update linear region based on actual data range
            if (response.stats) {
                const strainMin = response.stats.strain_min;
                const strainMax = response.stats.strain_max;
                const strainRange = strainMax - strainMin;
                const defaultEnd = strainMin + strainRange * 0.3;
                setLinearRegion((prev) => ({
                    ...prev,
                    strain_start: strainMin,
                    strain_end: Math.max(defaultEnd, strainMin + 0.002),
                    auto_detect: true,
                }));
            }
            completeStep('preprocess');
            goToStep('interpolate');
        },
        [completeStep, goToStep]
    );

    // Interpolation handlers
    const handleInterpolationComplete = useCallback(
        (
            response: InterpolateResponse,
            method: InterpolationMethod,
            params: typeof interpolationParams,
            compare?: CompareResponse
        ) => {
            setInterpolatedData(response);
            setInterpolationMethod(method);
            setInterpolationParams(params);
            if (compare) {
                setCompareData(compare);
            }
            completeStep('interpolate');
            goToStep('results');
        },
        [completeStep, goToStep]
    );

    // Properties handlers
    const handlePropertiesExtracted = useCallback((response: PropertiesResponse) => {
        setPropertiesData(response);
        completeStep('results');
    }, [completeStep]);

    // Reset handler
    const handleReset = useCallback(() => {
        setCurrentStep('upload');
        setCompletedSteps(new Set());
        setUploadData(null);
        setColumnMapping(null);
        setCleanResponse(null);
        setInterpolatedData(null);
        setCompareData(null);
        setPropertiesData(null);
    }, []);

    // Render current step
    const renderStep = () => {
        switch (currentStep) {
            case 'upload':
                return (
                    <UploadPage
                        uploadData={uploadData}
                        columnMapping={columnMapping}
                        onComplete={handleUploadComplete}
                    />
                );
            case 'preprocess':
                return (
                    <PreprocessPage
                        datasetId={uploadData?.dataset_id || ''}
                        columnMapping={columnMapping!}
                        cleaningOptions={cleaningOptions}
                        onComplete={handlePreprocessComplete}
                        onBack={() => goToStep('upload')}
                    />
                );
            case 'interpolate':
                return (
                    <InterpolationPage
                        datasetId={uploadData?.dataset_id || ''}
                        cleanStats={cleanResponse?.stats || null}
                        onComplete={handleInterpolationComplete}
                        onBack={() => goToStep('preprocess')}
                    />
                );
            case 'results':
                return (
                    <ResultsPage
                        datasetId={uploadData?.dataset_id || ''}
                        filename={uploadData?.filename || ''}
                        columnMapping={columnMapping!}
                        cleaningOptions={cleaningOptions}
                        interpolatedData={interpolatedData!}
                        interpolationMethod={interpolationMethod}
                        interpolationParams={interpolationParams}
                        compareData={compareData}
                        linearRegion={linearRegion}
                        setLinearRegion={setLinearRegion}
                        propertiesData={propertiesData}
                        onPropertiesExtracted={handlePropertiesExtracted}
                        onBack={() => goToStep('interpolate')}
                        onReset={handleReset}
                    />
                );
            default:
                return null;
        }
    };

    // Show home page first
    if (showHomePage) {
        return (
            <>
                <Toaster
                    position="top-right"
                    toastOptions={{
                        duration: 4000,
                        style: {
                            background: '#1e293b',
                            color: '#f8fafc',
                            border: '1px solid #475569',
                        },
                    }}
                />
                <HomePage onEnter={() => setShowHomePage(false)} />
            </>
        );
    }

    return (
        <div className="min-h-screen bg-pattern">
            <Toaster
                position="top-right"
                toastOptions={{
                    duration: 4000,
                    style: {
                        background: '#1e293b',
                        color: '#f8fafc',
                        border: '1px solid #475569',
                    },
                    success: {
                        iconTheme: {
                            primary: '#10b981',
                            secondary: '#f8fafc',
                        },
                    },
                    error: {
                        iconTheme: {
                            primary: '#ef4444',
                            secondary: '#f8fafc',
                        },
                    },
                }}
            />

            <Navbar onReset={handleReset} onHome={() => setShowHomePage(true)} />

            <main className="container mx-auto px-4 py-8">
                <StepIndicator
                    currentStep={currentStep}
                    completedSteps={completedSteps}
                    onStepClick={goToStep}
                />

                <div className="mt-8 animate-fade-in">{renderStep()}</div>
            </main>

            <footer className="py-6 text-center text-slate-500 text-sm">
                <p>StrainLab v1.0 — Stress-Strain Curve Analysis Tool</p>
            </footer>
        </div>
    );
}

export default App;
