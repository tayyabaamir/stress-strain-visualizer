import { CleaningOptions, SmoothingMethod } from '../types';
import { Info, AlertTriangle } from 'lucide-react';

interface PreprocessingControlsProps {
    options: CleaningOptions;
    onChange: (options: CleaningOptions) => void;
    strainRange: { min: number; max: number };
}

export default function PreprocessingControls({
    options,
    onChange,
    strainRange,
}: PreprocessingControlsProps) {
    const handleChange = <K extends keyof CleaningOptions>(
        key: K,
        value: CleaningOptions[K]
    ) => {
        onChange({ ...options, [key]: value });
    };

    return (
        <div className="space-y-6">
            {/* Toggle options */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Drop NaNs */}
                <div className="p-4 bg-slate-800/50 rounded-xl">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm font-medium text-slate-200">Drop Missing Values</p>
                            <p className="text-xs text-slate-500 mt-0.5">Remove rows with NaN values</p>
                        </div>
                        <button
                            onClick={() => handleChange('drop_nans', !options.drop_nans)}
                            className="toggle-switch"
                            data-checked={options.drop_nans}
                        >
                            <span className="toggle-switch-knob" />
                        </button>
                    </div>
                </div>

                {/* Remove duplicates */}
                <div className="p-4 bg-slate-800/50 rounded-xl">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm font-medium text-slate-200">Handle Duplicates</p>
                            <p className="text-xs text-slate-500 mt-0.5">Merge duplicate strain values</p>
                        </div>
                        <button
                            onClick={() => handleChange('remove_duplicates', !options.remove_duplicates)}
                            className="toggle-switch"
                            data-checked={options.remove_duplicates}
                        >
                            <span className="toggle-switch-knob" />
                        </button>
                    </div>

                    {options.remove_duplicates && (
                        <div className="mt-3 pt-3 border-t border-slate-700">
                            <label className="text-xs text-slate-400 mb-1 block">Strategy</label>
                            <select
                                value={options.duplicate_strategy}
                                onChange={(e) =>
                                    handleChange('duplicate_strategy', e.target.value as 'drop' | 'mean')
                                }
                                className="select-field text-sm py-2"
                            >
                                <option value="mean">Average stress values</option>
                                <option value="drop">Keep first occurrence</option>
                            </select>
                        </div>
                    )}
                </div>
            </div>

            {/* Smoothing */}
            <div className="p-4 bg-slate-800/50 rounded-xl">
                <h4 className="text-sm font-medium text-slate-200 mb-4">Smoothing Filter</h4>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                        <label className="label-text">Method</label>
                        <select
                            value={options.smoothing_method}
                            onChange={(e) =>
                                handleChange('smoothing_method', e.target.value as SmoothingMethod)
                            }
                            className="select-field"
                        >
                            <option value="none">None</option>
                            <option value="moving_average">Moving Average</option>
                            <option value="savitzky_golay">Savitzky-Golay</option>
                        </select>
                    </div>

                    {options.smoothing_method !== 'none' && (
                        <>
                            <div>
                                <label className="label-text">Window Size</label>
                                <input
                                    type="number"
                                    value={options.smoothing_window}
                                    onChange={(e) =>
                                        handleChange('smoothing_window', Math.max(3, Math.min(51, parseInt(e.target.value) || 5)))
                                    }
                                    min={3}
                                    max={51}
                                    step={2}
                                    className="input-field"
                                />
                            </div>

                            {options.smoothing_method === 'savitzky_golay' && (
                                <div>
                                    <label className="label-text">Polynomial Order</label>
                                    <input
                                        type="number"
                                        value={options.savgol_order}
                                        onChange={(e) =>
                                            handleChange('savgol_order', Math.max(1, Math.min(5, parseInt(e.target.value) || 3)))
                                        }
                                        min={1}
                                        max={5}
                                        className="input-field"
                                    />
                                </div>
                            )}
                        </>
                    )}
                </div>

                {options.smoothing_method !== 'none' && (
                    <div className="mt-3 flex items-start gap-2 text-xs text-amber-400">
                        <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                        <p>
                            Smoothing modifies the original data. Use with caution as it may affect
                            calculated properties.
                        </p>
                    </div>
                )}
            </div>

            {/* Strain Range Cropping */}
            <div className="p-4 bg-slate-800/50 rounded-xl">
                <div className="flex items-center justify-between mb-4">
                    <h4 className="text-sm font-medium text-slate-200">Strain Range</h4>
                    <button
                        onClick={() => {
                            handleChange('crop_strain_min', null);
                            handleChange('crop_strain_max', null);
                        }}
                        className="text-xs text-primary-400 hover:underline"
                    >
                        Reset to full range
                    </button>
                </div>

                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label className="label-text">Minimum Strain</label>
                        <input
                            type="number"
                            value={options.crop_strain_min ?? strainRange.min}
                            onChange={(e) => {
                                const val = parseFloat(e.target.value);
                                handleChange('crop_strain_min', isNaN(val) ? null : val);
                            }}
                            step="0.001"
                            className="input-field"
                            placeholder={`${strainRange.min.toFixed(6)}`}
                        />
                    </div>
                    <div>
                        <label className="label-text">Maximum Strain</label>
                        <input
                            type="number"
                            value={options.crop_strain_max ?? strainRange.max}
                            onChange={(e) => {
                                const val = parseFloat(e.target.value);
                                handleChange('crop_strain_max', isNaN(val) ? null : val);
                            }}
                            step="0.001"
                            className="input-field"
                            placeholder={`${strainRange.max.toFixed(6)}`}
                        />
                    </div>
                </div>

                <div className="mt-3 flex items-start gap-2 text-xs text-slate-500">
                    <Info className="w-4 h-4 flex-shrink-0" />
                    <p>
                        Data range: {strainRange.min.toFixed(6)} to {strainRange.max.toFixed(6)}
                    </p>
                </div>
            </div>
        </div>
    );
}
