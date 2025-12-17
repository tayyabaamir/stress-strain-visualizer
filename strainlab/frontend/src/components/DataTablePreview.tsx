import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';

interface DataTablePreviewProps {
    data: Record<string, unknown>[];
    title?: string;
    maxRows?: number;
}

export default function DataTablePreview({
    data,
    title = 'Data Preview',
    maxRows = 10,
}: DataTablePreviewProps) {
    const [isExpanded, setIsExpanded] = useState(true);

    if (!data || data.length === 0) {
        return null;
    }

    const columns = Object.keys(data[0]);
    const displayData = data.slice(0, maxRows);

    const formatValue = (value: unknown): string => {
        if (value === null || value === undefined) return '—';
        if (typeof value === 'number') {
            return value.toFixed(6).replace(/\.?0+$/, '');
        }
        return String(value);
    };

    return (
        <div className="glass-card overflow-hidden">
            {/* Header */}
            <div
                className="flex items-center justify-between p-4 cursor-pointer hover:bg-slate-800/30"
                onClick={() => setIsExpanded(!isExpanded)}
            >
                <h3 className="text-sm font-medium text-slate-200">{title}</h3>
                <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-500">
                        Showing {displayData.length} of {data.length} rows
                    </span>
                    {isExpanded ? (
                        <ChevronUp className="w-4 h-4 text-slate-400" />
                    ) : (
                        <ChevronDown className="w-4 h-4 text-slate-400" />
                    )}
                </div>
            </div>

            {/* Table */}
            {isExpanded && (
                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead>
                            <tr className="border-t border-b border-slate-700 bg-slate-800/50">
                                {columns.map((col) => (
                                    <th
                                        key={col}
                                        className="px-4 py-2 text-left font-medium text-slate-400"
                                    >
                                        {col}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {displayData.map((row, idx) => (
                                <tr
                                    key={idx}
                                    className="border-b border-slate-800 hover:bg-slate-800/30"
                                >
                                    {columns.map((col) => (
                                        <td
                                            key={col}
                                            className="px-4 py-2 text-slate-300 font-mono text-xs"
                                        >
                                            {formatValue(row[col])}
                                        </td>
                                    ))}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
}
