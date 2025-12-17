import { useState, useCallback } from 'react';
import toast from 'react-hot-toast';
import { Plus, Trash2, Upload, Table, FileText, AlertTriangle, CheckCircle } from 'lucide-react';

interface DataRow {
    strain: string;
    stress: string;
}

interface ManualDataInputProps {
    onDataSubmit: (strain: number[], stress: number[]) => void;
    isLoading: boolean;
}

export default function ManualDataInput({ onDataSubmit, isLoading }: ManualDataInputProps) {
    const [inputMode, setInputMode] = useState<'table' | 'csv'>('table');
    const [tableRows, setTableRows] = useState<DataRow[]>([
        { strain: '', stress: '' },
        { strain: '', stress: '' },
        { strain: '', stress: '' },
        { strain: '', stress: '' },
        { strain: '', stress: '' },
    ]);
    const [csvText, setCsvText] = useState('');
    const [error, setError] = useState<string | null>(null);

    const addRow = useCallback(() => {
        setTableRows((prev) => [...prev, { strain: '', stress: '' }]);
    }, []);

    const removeRow = useCallback((index: number) => {
        setTableRows((prev) => prev.filter((_, i) => i !== index));
    }, []);

    const updateRow = useCallback((index: number, field: 'strain' | 'stress', value: string) => {
        setTableRows((prev) =>
            prev.map((row, i) => (i === index ? { ...row, [field]: value } : row))
        );
    }, []);

    const addMultipleRows = useCallback((count: number) => {
        const newRows = Array(count).fill(null).map(() => ({ strain: '', stress: '' }));
        setTableRows((prev) => [...prev, ...newRows]);
    }, []);

    const parseTableData = useCallback((): { strain: number[]; stress: number[] } | null => {
        const validRows = tableRows.filter(
            (row) => row.strain.trim() !== '' && row.stress.trim() !== ''
        );

        if (validRows.length < 3) {
            setError('At least 3 data points are required');
            return null;
        }

        const strain: number[] = [];
        const stress: number[] = [];

        for (let i = 0; i < validRows.length; i++) {
            const strainVal = parseFloat(validRows[i].strain);
            const stressVal = parseFloat(validRows[i].stress);

            if (isNaN(strainVal) || isNaN(stressVal)) {
                setError(`Invalid number in row ${i + 1}`);
                return null;
            }

            strain.push(strainVal);
            stress.push(stressVal);
        }

        setError(null);
        return { strain, stress };
    }, [tableRows]);

    const parseCsvData = useCallback((): { strain: number[]; stress: number[] } | null => {
        if (!csvText.trim()) {
            setError('Please paste CSV data');
            return null;
        }

        const lines = csvText.trim().split('\n');
        const strain: number[] = [];
        const stress: number[] = [];

        const firstLine = lines[0].toLowerCase();
        const hasHeader = firstLine.includes('strain') || firstLine.includes('stress');
        const startIndex = hasHeader ? 1 : 0;

        for (let i = startIndex; i < lines.length; i++) {
            const line = lines[i].trim();
            if (!line) continue;

            const separator = line.includes('\t') ? '\t' : ',';
            const parts = line.split(separator).map((s) => s.trim());

            if (parts.length < 2) {
                setError(`Line ${i + 1}: Expected at least 2 values`);
                return null;
            }

            const strainVal = parseFloat(parts[0]);
            const stressVal = parseFloat(parts[1]);

            if (isNaN(strainVal) || isNaN(stressVal)) {
                setError(`Line ${i + 1}: Invalid number values`);
                return null;
            }

            strain.push(strainVal);
            stress.push(stressVal);
        }

        if (strain.length < 3) {
            setError('At least 3 data points are required');
            return null;
        }

        setError(null);
        return { strain, stress };
    }, [csvText]);

    const handleSubmit = useCallback(() => {
        const data = inputMode === 'table' ? parseTableData() : parseCsvData();
        if (data) {
            onDataSubmit(data.strain, data.stress);
            toast.success(`Loaded ${data.strain.length} data points`);
        }
    }, [inputMode, parseTableData, parseCsvData, onDataSubmit]);

    const getPreviewCount = (): number => {
        if (inputMode === 'table') {
            return tableRows.filter((r) => r.strain.trim() && r.stress.trim()).length;
        } else {
            const lines = csvText.trim().split('\n').filter((l) => l.trim());
            const firstLine = lines[0]?.toLowerCase() || '';
            const hasHeader = firstLine.includes('strain') || firstLine.includes('stress');
            return Math.max(0, lines.length - (hasHeader ? 1 : 0));
        }
    };

    const loadSampleData = useCallback(() => {
        const sampleData: DataRow[] = [
            { strain: '0.000', stress: '0' },
            { strain: '0.002', stress: '80' },
            { strain: '0.004', stress: '160' },
            { strain: '0.006', stress: '240' },
            { strain: '0.008', stress: '320' },
            { strain: '0.010', stress: '390' },
            { strain: '0.012', stress: '430' },
            { strain: '0.014', stress: '460' },
            { strain: '0.016', stress: '480' },
            { strain: '0.018', stress: '495' },
        ];
        setTableRows(sampleData);
        toast.success('Sample data loaded');
    }, []);

    return (
        <div className="space-y-6">
            <div className="flex border-b border-slate-700">
                <button
                    onClick={() => setInputMode('table')}
                    className={`flex items-center gap-2 px-4 py-3 font-medium transition-all ${inputMode === 'table'
                            ? 'text-primary-400 border-b-2 border-primary-400'
                            : 'text-slate-400 hover:text-slate-300'
                        }`}
                >
                    <Table className="w-4 h-4" />
                    Table Input
                </button>
                <button
                    onClick={() => setInputMode('csv')}
                    className={`flex items-center gap-2 px-4 py-3 font-medium transition-all ${inputMode === 'csv'
                            ? 'text-accent-400 border-b-2 border-accent-400'
                            : 'text-slate-400 hover:text-slate-300'
                        }`}
                >
                    <FileText className="w-4 h-4" />
                    Paste CSV
                </button>
            </div>

            {inputMode === 'table' && (
                <div className="space-y-4">
                    <div className="flex items-center justify-between">
                        <p className="text-sm text-slate-400">Enter strain-stress pairs</p>
                        <button onClick={loadSampleData} className="text-xs text-primary-400 hover:text-primary-300">
                            Load sample data
                        </button>
                    </div>

                    <div className="grid grid-cols-[60px_1fr_1fr_40px] gap-2 text-sm font-medium text-slate-400">
                        <div>#</div>
                        <div>Strain (ε)</div>
                        <div>Stress (σ) MPa</div>
                        <div></div>
                    </div>

                    <div className="max-h-[300px] overflow-y-auto space-y-2 pr-2">
                        {tableRows.map((row, index) => (
                            <div key={index} className="grid grid-cols-[60px_1fr_1fr_40px] gap-2 items-center">
                                <span className="text-sm text-slate-500 font-mono">{index + 1}</span>
                                <input
                                    type="text"
                                    value={row.strain}
                                    onChange={(e) => updateRow(index, 'strain', e.target.value)}
                                    placeholder="0.001"
                                    className="input-field font-mono text-sm"
                                />
                                <input
                                    type="text"
                                    value={row.stress}
                                    onChange={(e) => updateRow(index, 'stress', e.target.value)}
                                    placeholder="200"
                                    className="input-field font-mono text-sm"
                                />
                                <button
                                    onClick={() => removeRow(index)}
                                    disabled={tableRows.length <= 3}
                                    className="p-2 text-slate-500 hover:text-red-400 disabled:opacity-30"
                                >
                                    <Trash2 className="w-4 h-4" />
                                </button>
                            </div>
                        ))}
                    </div>

                    <div className="flex gap-2">
                        <button onClick={addRow} className="btn-ghost text-sm flex items-center gap-1">
                            <Plus className="w-4 h-4" /> Add Row
                        </button>
                        <button onClick={() => addMultipleRows(5)} className="btn-ghost text-sm">+5</button>
                    </div>
                </div>
            )}

            {inputMode === 'csv' && (
                <div className="space-y-4">
                    <p className="text-sm text-slate-400">Paste CSV data (strain,stress)</p>
                    <textarea
                        value={csvText}
                        onChange={(e) => setCsvText(e.target.value)}
                        placeholder="strain,stress&#10;0.000,0&#10;0.002,80&#10;..."
                        className="w-full h-48 input-field font-mono text-sm resize-none"
                    />
                </div>
            )}

            {error && (
                <div className="flex items-start gap-2 p-3 bg-red-500/10 border border-red-500/30 rounded-lg">
                    <AlertTriangle className="w-5 h-5 text-red-400 flex-shrink-0" />
                    <p className="text-sm text-red-400">{error}</p>
                </div>
            )}

            <div className="flex items-center justify-between pt-4 border-t border-slate-700">
                <div className="flex items-center gap-2 text-sm">
                    {getPreviewCount() >= 3 ? (
                        <>
                            <CheckCircle className="w-4 h-4 text-accent-400" />
                            <span className="text-slate-300">{getPreviewCount()} points ready</span>
                        </>
                    ) : (
                        <span className="text-slate-500">Enter at least 3 points ({getPreviewCount()}/3)</span>
                    )}
                </div>
                <button
                    onClick={handleSubmit}
                    disabled={getPreviewCount() < 3 || isLoading}
                    className="btn-accent flex items-center gap-2"
                >
                    <Upload className="w-4 h-4" /> Use This Data
                </button>
            </div>
        </div>
    );
}
