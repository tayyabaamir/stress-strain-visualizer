import { useState } from 'react';
import { Download, FileText, FileSpreadsheet, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';

interface ExportPanelProps {
    onExportCSV: () => Promise<void>;
    onExportInterpolated: () => Promise<void>;
    onGenerateReport: () => Promise<void>;
    isGeneratingReport?: boolean;
}

export default function ExportPanel({
    onExportCSV,
    onExportInterpolated,
    onGenerateReport,
    isGeneratingReport = false,
}: ExportPanelProps) {
    const [isExporting, setIsExporting] = useState<string | null>(null);

    const handleExport = async (type: string, fn: () => Promise<void>) => {
        setIsExporting(type);
        try {
            await fn();
            toast.success(`${type} exported successfully`);
        } catch (error) {
            toast.error(`Failed to export ${type}`);
        } finally {
            setIsExporting(null);
        }
    };

    return (
        <div className="glass-card p-6">
            <h3 className="text-lg font-semibold text-white mb-4">Export & Report</h3>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* CSV Export */}
                <button
                    onClick={() => handleExport('CSV', onExportCSV)}
                    disabled={isExporting !== null}
                    className="p-4 bg-slate-800/50 rounded-xl border border-slate-700 hover:border-slate-600 transition-all duration-200 text-left group"
                >
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-emerald-500/10 rounded-lg text-emerald-400 group-hover:bg-emerald-500/20 transition-colors">
                            {isExporting === 'CSV' ? (
                                <Loader2 className="w-5 h-5 animate-spin" />
                            ) : (
                                <FileSpreadsheet className="w-5 h-5" />
                            )}
                        </div>
                        <div>
                            <p className="text-sm font-medium text-white">Export Data CSV</p>
                            <p className="text-xs text-slate-500">Cleaned data points</p>
                        </div>
                    </div>
                </button>

                {/* Interpolated CSV Export */}
                <button
                    onClick={() => handleExport('Interpolated CSV', onExportInterpolated)}
                    disabled={isExporting !== null}
                    className="p-4 bg-slate-800/50 rounded-xl border border-slate-700 hover:border-slate-600 transition-all duration-200 text-left group"
                >
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-blue-500/10 rounded-lg text-blue-400 group-hover:bg-blue-500/20 transition-colors">
                            {isExporting === 'Interpolated CSV' ? (
                                <Loader2 className="w-5 h-5 animate-spin" />
                            ) : (
                                <Download className="w-5 h-5" />
                            )}
                        </div>
                        <div>
                            <p className="text-sm font-medium text-white">Export Interpolated</p>
                            <p className="text-xs text-slate-500">Interpolated curve points</p>
                        </div>
                    </div>
                </button>

                {/* PDF Report */}
                <button
                    onClick={() => handleExport('PDF Report', onGenerateReport)}
                    disabled={isExporting !== null || isGeneratingReport}
                    className="p-4 bg-gradient-to-br from-primary-600/20 to-primary-500/10 rounded-xl border border-primary-500/30 hover:border-primary-500/50 transition-all duration-200 text-left group"
                >
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-primary-500/20 rounded-lg text-primary-400 group-hover:bg-primary-500/30 transition-colors">
                            {isExporting === 'PDF Report' || isGeneratingReport ? (
                                <Loader2 className="w-5 h-5 animate-spin" />
                            ) : (
                                <FileText className="w-5 h-5" />
                            )}
                        </div>
                        <div>
                            <p className="text-sm font-medium text-white">Generate PDF Report</p>
                            <p className="text-xs text-slate-400">Full analysis report</p>
                        </div>
                    </div>
                </button>
            </div>
        </div>
    );
}
