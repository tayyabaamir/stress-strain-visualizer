import { LinearRegion } from '../types';
import { Crosshair, Wand2 } from 'lucide-react';

interface LinearRegionSelectorProps {
    region: LinearRegion;
    onChange: (region: LinearRegion) => void;
    strainRange: { min: number; max: number };
    onAutoDetect: () => void;
    isLoading?: boolean;
}

export default function LinearRegionSelector({
    region,
    onChange,
    strainRange,
    onAutoDetect,
    isLoading = false,
}: LinearRegionSelectorProps) {
    const handleChange = <K extends keyof LinearRegion>(key: K, value: LinearRegion[K]) => {
        onChange({ ...region, [key]: value });
    };

    return (
        <div className="glass-card p-6">
            <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                    <div className="p-2 bg-amber-500/10 rounded-lg text-amber-400">
                        <Crosshair className="w-5 h-5" />
                    </div>
                    <div>
                        <h3 className="text-sm font-medium text-white">Linear Region Selection</h3>
                        <p className="text-xs text-slate-500">
                            Define the elastic region for Young's Modulus calculation
                        </p>
                    </div>
                </div>
                <button
                    onClick={onAutoDetect}
                    disabled={isLoading}
                    className="btn-secondary flex items-center gap-2 text-sm py-2"
                >
                    <Wand2 className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
                    <span>Auto-detect</span>
                </button>
            </div>

            <div className="grid grid-cols-2 gap-4">
                <div>
                    <label className="label-text">Start Strain</label>
                    <input
                        type="number"
                        value={region.strain_start}
                        onChange={(e) => handleChange('strain_start', parseFloat(e.target.value) || 0)}
                        step="0.0001"
                        min={strainRange.min}
                        max={region.strain_end}
                        className="input-field"
                    />
                </div>
                <div>
                    <label className="label-text">End Strain</label>
                    <input
                        type="number"
                        value={region.strain_end}
                        onChange={(e) => handleChange('strain_end', parseFloat(e.target.value) || 0.01)}
                        step="0.0001"
                        min={region.strain_start}
                        max={strainRange.max}
                        className="input-field"
                    />
                </div>
            </div>

            {/* Visual indicator */}
            <div className="mt-4 pt-4 border-t border-slate-700">
                <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
                    <span>{strainRange.min.toFixed(6)}</span>
                    <span>Strain Range</span>
                    <span>{strainRange.max.toFixed(6)}</span>
                </div>
                <div className="relative h-3 bg-slate-700 rounded-full overflow-hidden">
                    {/* Selected region highlight */}
                    <div
                        className="absolute h-full bg-amber-500/40"
                        style={{
                            left: `${((region.strain_start - strainRange.min) / (strainRange.max - strainRange.min)) * 100}%`,
                            width: `${((region.strain_end - region.strain_start) / (strainRange.max - strainRange.min)) * 100}%`,
                        }}
                    />
                    {/* Start marker */}
                    <div
                        className="absolute w-1 h-full bg-amber-400"
                        style={{
                            left: `${((region.strain_start - strainRange.min) / (strainRange.max - strainRange.min)) * 100}%`,
                        }}
                    />
                    {/* End marker */}
                    <div
                        className="absolute w-1 h-full bg-amber-400"
                        style={{
                            left: `${((region.strain_end - strainRange.min) / (strainRange.max - strainRange.min)) * 100}%`,
                        }}
                    />
                </div>
                <div className="flex justify-between mt-2 text-xs">
                    <span className="text-amber-400">{region.strain_start.toFixed(6)}</span>
                    <span className="text-amber-400">{region.strain_end.toFixed(6)}</span>
                </div>
            </div>
        </div>
    );
}
