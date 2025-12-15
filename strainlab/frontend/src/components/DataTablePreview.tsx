interface DataTablePreviewProps {
    data: Record<string, unknown>[];
    columns?: string[];
    maxRows?: number;
    title?: string;
}

export default function DataTablePreview({
    data,
    columns,
    maxRows = 10,
    title = 'Data Preview',
}: DataTablePreviewProps) {
    if (!data || data.length === 0) {
        return (
            <div className="p-8 text-center text-slate-500">
                No data to display
            </div>
        );
    }

    const displayColumns = columns || Object.keys(data[0]);
    const displayData = data.slice(0, maxRows);

    return (
        <div className="glass-card overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-700/50">
                <h3 className="text-sm font-medium text-slate-300">{title}</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                    Showing {displayData.length} of {data.length} rows
                </p>
            </div>

            <div className="overflow-x-auto">
                <table className="data-table">
                    <thead>
                        <tr>
                            <th className="w-12">#</th>
                            {displayColumns.map((col) => (
                                <th key={col}>{col}</th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {displayData.map((row, idx) => (
                            <tr key={idx}>
                                <td className="text-slate-500 font-mono text-xs">{idx + 1}</td>
                                {displayColumns.map((col) => (
                                    <td key={col} className="font-mono">
                                        {formatValue(row[col])}
                                    </td>
                                ))}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {data.length > maxRows && (
                <div className="px-4 py-2 border-t border-slate-700/50 text-center">
                    <p className="text-xs text-slate-500">
                        ... and {data.length - maxRows} more rows
                    </p>
                </div>
            )}
        </div>
    );
}

function formatValue(value: unknown): string {
    if (value === null || value === undefined) {
        return '—';
    }
    if (typeof value === 'number') {
        // Format numbers nicely
        if (Math.abs(value) < 0.001 || Math.abs(value) >= 10000) {
            return value.toExponential(4);
        }
        return value.toFixed(6).replace(/\.?0+$/, '');
    }
    return String(value);
}
