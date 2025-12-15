import { ColumnInfo, ColumnMapping, StrainUnit, StressUnit } from '../types';
import { Info } from 'lucide-react';

interface ColumnMapperProps {
    columns: ColumnInfo[];
    mapping: ColumnMapping;
    onChange: (mapping: ColumnMapping) => void;
    detectedStrain?: string | null;
    detectedStress?: string | null;
}

export default function ColumnMapper({
    columns,
    mapping,
    onChange,
    detectedStrain,
    detectedStress,
}: ColumnMapperProps) {
    const numericColumns = columns.filter((col) => col.is_numeric);

    const handleChange = (field: keyof ColumnMapping, value: string) => {
        onChange({ ...mapping, [field]: value });
    };

    return (
        <div className="space-y-6">
            <div className="flex items-start gap-3 p-4 bg-primary-500/10 border border-primary-500/30 rounded-xl">
                <Info className="w-5 h-5 text-primary-400 flex-shrink-0 mt-0.5" />
                <div className="text-sm text-slate-300">
                    <p className="font-medium text-primary-400 mb-1">Column Detection</p>
                    <p>
                        {detectedStrain && detectedStress ? (
                            <>
                                Auto-detected: <strong>{detectedStrain}</strong> (strain) and{' '}
                                <strong>{detectedStress}</strong> (stress). Adjust if needed.
                            </>
                        ) : (
                            'Please select the columns containing strain and stress data.'
                        )}
                    </p>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Strain Column */}
                <div>
                    <label className="label-text">
                        Strain Column (ε)
                        <span className="text-red-400 ml-1">*</span>
                    </label>
                    <select
                        value={mapping.strain_column}
                        onChange={(e) => handleChange('strain_column', e.target.value)}
                        className="select-field"
                    >
                        <option value="">Select column...</option>
                        {numericColumns.map((col) => (
                            <option key={col.name} value={col.name}>
                                {col.name}
                                {col.name === detectedStrain && ' (auto-detected)'}
                            </option>
                        ))}
                    </select>
                    <p className="text-xs text-slate-500 mt-1">
                        The column containing strain/deformation values
                    </p>
                </div>

                {/* Stress Column */}
                <div>
                    <label className="label-text">
                        Stress Column (σ)
                        <span className="text-red-400 ml-1">*</span>
                    </label>
                    <select
                        value={mapping.stress_column}
                        onChange={(e) => handleChange('stress_column', e.target.value)}
                        className="select-field"
                    >
                        <option value="">Select column...</option>
                        {numericColumns.map((col) => (
                            <option key={col.name} value={col.name}>
                                {col.name}
                                {col.name === detectedStress && ' (auto-detected)'}
                            </option>
                        ))}
                    </select>
                    <p className="text-xs text-slate-500 mt-1">
                        The column containing stress/force values
                    </p>
                </div>

                {/* Strain Unit */}
                <div>
                    <label className="label-text">Strain Unit</label>
                    <select
                        value={mapping.strain_unit}
                        onChange={(e) => handleChange('strain_unit', e.target.value as StrainUnit)}
                        className="select-field"
                    >
                        <option value="mm/mm">mm/mm (dimensionless)</option>
                        <option value="%">Percentage (%)</option>
                    </select>
                </div>

                {/* Stress Unit */}
                <div>
                    <label className="label-text">Stress Unit</label>
                    <select
                        value={mapping.stress_unit}
                        onChange={(e) => handleChange('stress_unit', e.target.value as StressUnit)}
                        className="select-field"
                    >
                        <option value="MPa">MPa (Megapascals)</option>
                        <option value="GPa">GPa (Gigapascals)</option>
                        <option value="Pa">Pa (Pascals)</option>
                    </select>
                </div>
            </div>

            {/* Preview of selected columns */}
            {mapping.strain_column && mapping.stress_column && (
                <div className="p-4 bg-slate-800/50 rounded-xl">
                    <h4 className="text-sm font-medium text-slate-300 mb-3">Selected Columns Preview</h4>
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <p className="text-xs text-slate-500 mb-1">Strain ({mapping.strain_column})</p>
                            <div className="flex flex-wrap gap-2">
                                {columns
                                    .find((c) => c.name === mapping.strain_column)
                                    ?.sample_values.slice(0, 5)
                                    .map((val, i) => (
                                        <span key={i} className="text-sm font-mono text-slate-300 bg-slate-700 px-2 py-0.5 rounded">
                                            {String(val)}
                                        </span>
                                    ))}
                            </div>
                        </div>
                        <div>
                            <p className="text-xs text-slate-500 mb-1">Stress ({mapping.stress_column})</p>
                            <div className="flex flex-wrap gap-2">
                                {columns
                                    .find((c) => c.name === mapping.stress_column)
                                    ?.sample_values.slice(0, 5)
                                    .map((val, i) => (
                                        <span key={i} className="text-sm font-mono text-slate-300 bg-slate-700 px-2 py-0.5 rounded">
                                            {String(val)}
                                        </span>
                                    ))}
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
