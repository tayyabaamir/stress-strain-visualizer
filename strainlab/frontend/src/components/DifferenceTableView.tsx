import { useState } from 'react';
import { ChevronDown, ChevronUp, Table } from 'lucide-react';

interface DifferenceTableViewProps {
    forwardTable: (number | null)[][];
    backwardTable: (number | null)[][];
    centralTable: (number | null)[][];
    strainValues: number[];
    stressValues: number[];
    spacingH: number;
}

type TableType = 'forward' | 'backward' | 'central';

export default function DifferenceTableView({
    forwardTable,
    backwardTable,
    centralTable,
    strainValues,
    stressValues,
    spacingH,
}: DifferenceTableViewProps) {
    const [activeTable, setActiveTable] = useState<TableType>('forward');
    const [isExpanded, setIsExpanded] = useState(true);

    const getActiveTable = (): (number | null)[][] => {
        switch (activeTable) {
            case 'forward':
                return forwardTable;
            case 'backward':
                return backwardTable;
            case 'central':
                return centralTable;
            default:
                return forwardTable;
        }
    };

    const getTableTitle = (): string => {
        switch (activeTable) {
            case 'forward':
                return 'Forward Difference Table (Δ)';
            case 'backward':
                return 'Backward Difference Table (∇)';
            case 'central':
                return 'Central Difference Table (δ)';
            default:
                return 'Difference Table';
        }
    };

    const formatNumber = (num: number | null, precision: number = 4): string => {
        if (num === null) return '—';
        if (Math.abs(num) < 0.0001 || Math.abs(num) > 9999) {
            return num.toExponential(precision);
        }
        return num.toFixed(precision);
    };

    const table = getActiveTable();
    const n = strainValues.length;

    return (
        <div className="glass-card p-4">
            {/* Header */}
            <div
                className="flex items-center justify-between cursor-pointer"
                onClick={() => setIsExpanded(!isExpanded)}
            >
                <div className="flex items-center gap-3">
                    <Table className="w-5 h-5 text-accent-400" />
                    <h3 className="text-lg font-semibold text-white">Difference Tables</h3>
                    <span className="text-xs text-slate-400 px-2 py-1 bg-slate-700 rounded">
                        h = {spacingH.toFixed(6)}
                    </span>
                </div>
                {isExpanded ? (
                    <ChevronUp className="w-5 h-5 text-slate-400" />
                ) : (
                    <ChevronDown className="w-5 h-5 text-slate-400" />
                )}
            </div>

            {isExpanded && (
                <div className="mt-4 space-y-4">
                    {/* Table Type Tabs */}
                    <div className="flex border-b border-slate-700">
                        <button
                            onClick={() => setActiveTable('forward')}
                            className={`px-4 py-2 text-sm font-medium transition-all ${activeTable === 'forward'
                                    ? 'text-primary-400 border-b-2 border-primary-400'
                                    : 'text-slate-400 hover:text-slate-300'
                                }`}
                        >
                            Forward (Δ)
                        </button>
                        <button
                            onClick={() => setActiveTable('backward')}
                            className={`px-4 py-2 text-sm font-medium transition-all ${activeTable === 'backward'
                                    ? 'text-accent-400 border-b-2 border-accent-400'
                                    : 'text-slate-400 hover:text-slate-300'
                                }`}
                        >
                            Backward (∇)
                        </button>
                        <button
                            onClick={() => setActiveTable('central')}
                            className={`px-4 py-2 text-sm font-medium transition-all ${activeTable === 'central'
                                    ? 'text-emerald-400 border-b-2 border-emerald-400'
                                    : 'text-slate-400 hover:text-slate-300'
                                }`}
                        >
                            Central (δ)
                        </button>
                    </div>

                    {/* Table Title */}
                    <h4 className="text-sm font-medium text-slate-300">{getTableTitle()}</h4>

                    {/* Difference Table */}
                    <div className="overflow-x-auto">
                        <table className="min-w-full text-sm">
                            <thead>
                                <tr className="border-b border-slate-700">
                                    <th className="px-3 py-2 text-left text-slate-400 font-medium">i</th>
                                    <th className="px-3 py-2 text-left text-slate-400 font-medium">xᵢ (strain)</th>
                                    <th className="px-3 py-2 text-left text-slate-400 font-medium">yᵢ (stress)</th>
                                    {Array.from({ length: Math.min(n - 1, 6) }, (_, j) => (
                                        <th key={j} className="px-3 py-2 text-left text-slate-400 font-medium">
                                            {activeTable === 'forward' && `Δ${j + 1 > 1 ? `^${j + 1}` : ''}y`}
                                            {activeTable === 'backward' && `∇${j + 1 > 1 ? `^${j + 1}` : ''}y`}
                                            {activeTable === 'central' && `δ${j + 1 > 1 ? `^${j + 1}` : ''}y`}
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {strainValues.map((strain, i) => (
                                    <tr
                                        key={i}
                                        className="border-b border-slate-800 hover:bg-slate-800/50"
                                    >
                                        <td className="px-3 py-2 text-slate-500 font-mono">{i}</td>
                                        <td className="px-3 py-2 text-slate-300 font-mono">
                                            {formatNumber(strain, 6)}
                                        </td>
                                        <td className="px-3 py-2 text-slate-300 font-mono">
                                            {formatNumber(stressValues[i], 4)}
                                        </td>
                                        {Array.from({ length: Math.min(n - 1, 6) }, (_, j) => (
                                            <td key={j} className="px-3 py-2 font-mono">
                                                {table[i] && table[i][j + 1] !== null ? (
                                                    <span className="text-accent-400">
                                                        {formatNumber(table[i][j + 1])}
                                                    </span>
                                                ) : (
                                                    <span className="text-slate-600">—</span>
                                                )}
                                            </td>
                                        ))}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    {/* Formula Reference */}
                    <div className="mt-4 p-3 bg-slate-800/50 rounded-lg text-xs text-slate-400">
                        <p className="font-medium text-slate-300 mb-2">Formula Reference:</p>
                        {activeTable === 'forward' && (
                            <div className="space-y-1">
                                <p>Δyᵢ = yᵢ₊₁ - yᵢ</p>
                                <p>Δ²yᵢ = Δyᵢ₊₁ - Δyᵢ = yᵢ₊₂ - 2yᵢ₊₁ + yᵢ</p>
                                <p>Δⁿyᵢ = Δⁿ⁻¹yᵢ₊₁ - Δⁿ⁻¹yᵢ</p>
                            </div>
                        )}
                        {activeTable === 'backward' && (
                            <div className="space-y-1">
                                <p>∇yᵢ = yᵢ - yᵢ₋₁</p>
                                <p>∇²yᵢ = ∇yᵢ - ∇yᵢ₋₁ = yᵢ - 2yᵢ₋₁ + yᵢ₋₂</p>
                                <p>∇ⁿyᵢ = ∇ⁿ⁻¹yᵢ - ∇ⁿ⁻¹yᵢ₋₁</p>
                            </div>
                        )}
                        {activeTable === 'central' && (
                            <div className="space-y-1">
                                <p>δyᵢ₊½ = yᵢ₊₁ - yᵢ</p>
                                <p>δ²yᵢ = δyᵢ₊½ - δyᵢ₋½</p>
                                <p>Used in Stirling's and Bessel's formulas</p>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
