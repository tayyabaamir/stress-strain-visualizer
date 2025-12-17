import { useState } from 'react';
import { InterpolationMethod, SplineBoundary } from '../types';
import { AlertTriangle, Calculator, BookOpen } from 'lucide-react';

interface InterpolationControlsProps {
    method: InterpolationMethod;
    resolution: number;
    polynomialDegree: number;
    splineBoundary: SplineBoundary;
    allowExtrapolation: boolean;
    compareModeEnabled: boolean;
    selectedCompareeMethods: InterpolationMethod[];
    onMethodChange: (method: InterpolationMethod) => void;
    onResolutionChange: (resolution: number) => void;
    onPolynomialDegreeChange: (degree: number) => void;
    onSplineBoundaryChange: (boundary: SplineBoundary) => void;
    onExtrapolationChange: (allow: boolean) => void;
    onCompareModeChange: (enabled: boolean) => void;
    onCompareMethodsChange: (methods: InterpolationMethod[]) => void;
}

// Modern interpolation methods
const modernMethodInfo: Record<string, { name: string; description: string }> = {
    linear: {
        name: 'Linear Interpolation',
        description: 'Simple linear interpolation between data points. Fast and stable.',
    },
    polynomial: {
        name: 'Polynomial Interpolation',
        description: 'Fits a polynomial of specified degree. Be aware of Runge phenomenon with high degrees.',
    },
    cubic_spline: {
        name: 'Cubic Spline',
        description: 'Piecewise cubic spline with configurable boundary conditions. Smooth and accurate.',
    },
    pchip: {
        name: 'PCHIP',
        description: 'Piecewise Cubic Hermite Interpolating Polynomial. Preserves monotonicity.',
    },
};

// Classical finite-difference interpolation methods
const classicalMethodInfo: Record<string, { name: string; description: string }> = {
    newton_forward: {
        name: "Newton's Forward",
        description: 'Uses forward difference table. Best for interpolation near the beginning of data.',
    },
    newton_backward: {
        name: "Newton's Backward",
        description: 'Uses backward difference table. Best for interpolation near the end of data.',
    },
    central_difference: {
        name: 'Central Difference',
        description: "Uses central differences (Stirling's formula). Best for middle of data range.",
    },
    gauss_forward: {
        name: 'Gauss Forward',
        description: 'Central formula biased forward. Suitable for points just after center.',
    },
    gauss_backward: {
        name: 'Gauss Backward',
        description: 'Central formula biased backward. Suitable for points just before center.',
    },
    everett: {
        name: "Everett's Formula",
        description: 'Uses only even-order differences. Symmetric formula for central interpolation.',
    },
};

type MethodCategory = 'modern' | 'classical';

export default function InterpolationControls({
    method,
    resolution,
    polynomialDegree,
    splineBoundary,
    allowExtrapolation,
    compareModeEnabled,
    selectedCompareeMethods,
    onMethodChange,
    onResolutionChange,
    onPolynomialDegreeChange,
    onSplineBoundaryChange,
    onExtrapolationChange,
    onCompareModeChange,
    onCompareMethodsChange,
}: InterpolationControlsProps) {
    const [activeTab, setActiveTab] = useState<MethodCategory>('modern');

    const toggleCompareMethod = (m: InterpolationMethod) => {
        if (selectedCompareeMethods.includes(m)) {
            onCompareMethodsChange(selectedCompareeMethods.filter((x) => x !== m));
        } else if (selectedCompareeMethods.length < 6) {
            onCompareMethodsChange([...selectedCompareeMethods, m]);
        }
    };

    const isClassicalMethod = (m: InterpolationMethod): boolean => {
        return Object.keys(classicalMethodInfo).includes(m);
    };

    const getCurrentMethodInfo = () => {
        if (isClassicalMethod(method)) {
            return classicalMethodInfo[method];
        }
        return modernMethodInfo[method];
    };

    return (
        <div className="space-y-6">
            {/* Tab Selection */}
            <div className="flex border-b border-slate-700">
                <button
                    onClick={() => setActiveTab('modern')}
                    className={`flex items-center gap-2 px-4 py-3 font-medium transition-all ${activeTab === 'modern'
                            ? 'text-primary-400 border-b-2 border-primary-400'
                            : 'text-slate-400 hover:text-slate-300'
                        }`}
                >
                    <Calculator className="w-4 h-4" />
                    Modern Methods
                </button>
                <button
                    onClick={() => setActiveTab('classical')}
                    className={`flex items-center gap-2 px-4 py-3 font-medium transition-all ${activeTab === 'classical'
                            ? 'text-accent-400 border-b-2 border-accent-400'
                            : 'text-slate-400 hover:text-slate-300'
                        }`}
                >
                    <BookOpen className="w-4 h-4" />
                    Classical (Numerical Analysis)
                </button>
            </div>

            {/* Method Selection */}
            <div className="p-4 bg-slate-800/50 rounded-xl">
                <h4 className="text-sm font-medium text-slate-200 mb-4">
                    {activeTab === 'modern' ? 'Modern Interpolation Methods' : 'Classical Finite-Difference Methods'}
                </h4>

                {activeTab === 'classical' && (
                    <div className="mb-4 p-3 bg-amber-500/10 border border-amber-500/30 rounded-lg">
                        <div className="flex items-start gap-2">
                            <AlertTriangle className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
                            <p className="text-xs text-amber-400">
                                Classical methods require equally-spaced data. Non-uniform data will be automatically resampled.
                            </p>
                        </div>
                    </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {activeTab === 'modern' &&
                        (Object.keys(modernMethodInfo) as InterpolationMethod[]).map((m) => (
                            <button
                                key={m}
                                onClick={() => onMethodChange(m)}
                                className={`p-4 rounded-xl border-2 text-left transition-all duration-200 ${method === m
                                        ? 'border-primary-500 bg-primary-500/10'
                                        : 'border-slate-700 hover:border-slate-600 bg-slate-800/30'
                                    }`}
                            >
                                <p className={`font-medium ${method === m ? 'text-primary-400' : 'text-slate-300'}`}>
                                    {modernMethodInfo[m].name}
                                </p>
                                <p className="text-xs text-slate-500 mt-1">{modernMethodInfo[m].description}</p>
                            </button>
                        ))}

                    {activeTab === 'classical' &&
                        (Object.keys(classicalMethodInfo) as InterpolationMethod[]).map((m) => (
                            <button
                                key={m}
                                onClick={() => onMethodChange(m)}
                                className={`p-4 rounded-xl border-2 text-left transition-all duration-200 ${method === m
                                        ? 'border-accent-500 bg-accent-500/10'
                                        : 'border-slate-700 hover:border-slate-600 bg-slate-800/30'
                                    }`}
                            >
                                <p className={`font-medium ${method === m ? 'text-accent-400' : 'text-slate-300'}`}>
                                    {classicalMethodInfo[m].name}
                                </p>
                                <p className="text-xs text-slate-500 mt-1">{classicalMethodInfo[m].description}</p>
                            </button>
                        ))}
                </div>
            </div>

            {/* Method-specific options */}
            {method === 'polynomial' && (
                <div className="p-4 bg-slate-800/50 rounded-xl">
                    <h4 className="text-sm font-medium text-slate-200 mb-4">Polynomial Options</h4>

                    <div>
                        <label className="label-text">Polynomial Degree</label>
                        <div className="flex items-center gap-4">
                            <input
                                type="range"
                                value={polynomialDegree}
                                onChange={(e) => onPolynomialDegreeChange(parseInt(e.target.value))}
                                min={1}
                                max={15}
                                className="flex-1"
                            />
                            <span className="w-12 text-center font-mono text-slate-300">
                                {polynomialDegree}
                            </span>
                        </div>
                    </div>

                    {polynomialDegree >= 7 && (
                        <div className="mt-3 flex items-start gap-2 p-3 bg-amber-500/10 border border-amber-500/30 rounded-lg">
                            <AlertTriangle className="w-5 h-5 text-amber-400 flex-shrink-0" />
                            <p className="text-sm text-amber-400">
                                High polynomial degree ({polynomialDegree}) may cause Runge phenomenon
                                (oscillations at boundaries).
                            </p>
                        </div>
                    )}
                </div>
            )}

            {method === 'cubic_spline' && (
                <div className="p-4 bg-slate-800/50 rounded-xl">
                    <h4 className="text-sm font-medium text-slate-200 mb-4">Spline Options</h4>

                    <div>
                        <label className="label-text">Boundary Condition</label>
                        <select
                            value={splineBoundary}
                            onChange={(e) => onSplineBoundaryChange(e.target.value as SplineBoundary)}
                            className="select-field"
                        >
                            <option value="natural">Natural (second derivative = 0)</option>
                            <option value="not-a-knot">Not-a-knot</option>
                            <option value="clamped">Clamped (estimated endpoint slopes)</option>
                        </select>
                    </div>
                </div>
            )}

            {/* Resolution */}
            <div className="p-4 bg-slate-800/50 rounded-xl">
                <h4 className="text-sm font-medium text-slate-200 mb-4">Output Resolution</h4>

                <div>
                    <label className="label-text">Number of interpolated points</label>
                    <div className="flex items-center gap-4">
                        <input
                            type="range"
                            value={resolution}
                            onChange={(e) => onResolutionChange(parseInt(e.target.value))}
                            min={50}
                            max={5000}
                            step={50}
                            className="flex-1"
                        />
                        <input
                            type="number"
                            value={resolution}
                            onChange={(e) => onResolutionChange(Math.max(50, Math.min(5000, parseInt(e.target.value) || 500)))}
                            min={50}
                            max={5000}
                            className="input-field w-24 text-center"
                        />
                    </div>
                    <p className="text-xs text-slate-500 mt-2">
                        Higher resolution = smoother curve but larger output
                    </p>
                </div>
            </div>

            {/* Extrapolation - only for modern methods */}
            {!isClassicalMethod(method) && (
                <div className="p-4 bg-slate-800/50 rounded-xl">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm font-medium text-slate-200">Allow Extrapolation</p>
                            <p className="text-xs text-slate-500 mt-0.5">
                                Predict values outside the data range (use with caution)
                            </p>
                        </div>
                        <button
                            onClick={() => onExtrapolationChange(!allowExtrapolation)}
                            className="toggle-switch"
                            data-checked={allowExtrapolation}
                        >
                            <span className="toggle-switch-knob" />
                        </button>
                    </div>

                    {allowExtrapolation && (
                        <div className="mt-3 flex items-start gap-2 text-xs text-amber-400">
                            <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                            <p>Extrapolated values may be unreliable outside the measured data range.</p>
                        </div>
                    )}
                </div>
            )}

            {/* Compare Mode */}
            <div className="p-4 bg-slate-800/50 rounded-xl">
                <div className="flex items-center justify-between mb-4">
                    <div>
                        <p className="text-sm font-medium text-slate-200">Compare Methods</p>
                        <p className="text-xs text-slate-500 mt-0.5">
                            Overlay multiple interpolation methods on the same chart
                        </p>
                    </div>
                    <button
                        onClick={() => onCompareModeChange(!compareModeEnabled)}
                        className="toggle-switch"
                        data-checked={compareModeEnabled}
                    >
                        <span className="toggle-switch-knob" />
                    </button>
                </div>

                {compareModeEnabled && (
                    <div className="pt-4 border-t border-slate-700">
                        <p className="text-xs text-slate-400 mb-3">Select up to 6 methods to compare:</p>

                        {/* Modern methods */}
                        <p className="text-xs text-slate-500 mb-2">Modern:</p>
                        <div className="flex flex-wrap gap-2 mb-3">
                            {(Object.keys(modernMethodInfo) as InterpolationMethod[]).map((m) => (
                                <button
                                    key={m}
                                    onClick={() => toggleCompareMethod(m)}
                                    className={`px-3 py-1.5 rounded-lg text-sm transition-all ${selectedCompareeMethods.includes(m)
                                            ? 'bg-primary-500 text-white'
                                            : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                                        }`}
                                >
                                    {modernMethodInfo[m].name}
                                </button>
                            ))}
                        </div>

                        {/* Classical methods */}
                        <p className="text-xs text-slate-500 mb-2">Classical:</p>
                        <div className="flex flex-wrap gap-2">
                            {(Object.keys(classicalMethodInfo) as InterpolationMethod[]).map((m) => (
                                <button
                                    key={m}
                                    onClick={() => toggleCompareMethod(m)}
                                    className={`px-3 py-1.5 rounded-lg text-sm transition-all ${selectedCompareeMethods.includes(m)
                                            ? 'bg-accent-500 text-white'
                                            : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                                        }`}
                                >
                                    {classicalMethodInfo[m].name}
                                </button>
                            ))}
                        </div>
                    </div>
                )}
            </div>

            {/* Current method info display */}
            {getCurrentMethodInfo() && (
                <div className="p-3 bg-slate-800/30 rounded-lg border border-slate-700">
                    <p className="text-xs text-slate-400">
                        <span className="font-medium text-slate-300">Selected: </span>
                        {getCurrentMethodInfo()?.name}
                        {isClassicalMethod(method) && (
                            <span className="ml-2 px-2 py-0.5 bg-accent-500/20 text-accent-400 rounded text-xs">
                                Classical
                            </span>
                        )}
                    </p>
                </div>
            )}
        </div>
    );
}
