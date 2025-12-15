import { useMemo, useRef } from 'react';
import Plot from 'react-plotly.js';
import { Download } from 'lucide-react';

interface PlotTrace {
    strain: number[];
    stress: number[];
    name: string;
    mode: 'markers' | 'lines' | 'lines+markers';
    color?: string;
    size?: number;
    dash?: 'solid' | 'dash' | 'dot' | 'dashdot';
}

interface StressStrainPlotProps {
    traces: PlotTrace[];
    title?: string;
    showLegend?: boolean;
    height?: number;
    yieldPoint?: { strain: number; stress: number } | null;
    linearFitLine?: { strain: number[]; stress: number[] } | null;
    offsetLine?: { strain: number[]; stress: number[] } | null;
}

const defaultColors = [
    '#6366F1', // Primary (indigo)
    '#10B981', // Accent (emerald)
    '#F59E0B', // Amber
    '#EF4444', // Red
    '#8B5CF6', // Purple
    '#EC4899', // Pink
];

export default function StressStrainPlot({
    traces,
    title = 'Stress-Strain Curve',
    showLegend = true,
    height = 500,
    yieldPoint,
    linearFitLine,
    offsetLine,
}: StressStrainPlotProps) {
    const plotRef = useRef<any>(null);

    const plotData = useMemo(() => {
        const data: Plotly.Data[] = [];

        // Main traces
        traces.forEach((trace, idx) => {
            data.push({
                x: trace.strain,
                y: trace.stress,
                name: trace.name,
                mode: trace.mode,
                type: 'scatter',
                marker: {
                    color: trace.color || defaultColors[idx % defaultColors.length],
                    size: trace.size || (trace.mode === 'markers' ? 6 : undefined),
                },
                line: {
                    color: trace.color || defaultColors[idx % defaultColors.length],
                    width: 2,
                    dash: trace.dash || 'solid',
                },
                hovertemplate: 'ε: %{x:.6f}<br>σ: %{y:.2f} MPa<extra></extra>',
            });
        });

        // Add linear fit line if provided
        if (linearFitLine) {
            data.push({
                x: linearFitLine.strain,
                y: linearFitLine.stress,
                name: 'Linear Fit (E)',
                mode: 'lines',
                type: 'scatter',
                line: {
                    color: '#F59E0B',
                    width: 2,
                    dash: 'dash',
                },
                hoverinfo: 'skip',
            });
        }

        // Add offset line if provided
        if (offsetLine) {
            data.push({
                x: offsetLine.strain,
                y: offsetLine.stress,
                name: '0.2% Offset',
                mode: 'lines',
                type: 'scatter',
                line: {
                    color: '#EF4444',
                    width: 1.5,
                    dash: 'dot',
                },
                hoverinfo: 'skip',
            });
        }

        // Add yield point marker
        if (yieldPoint) {
            data.push({
                x: [yieldPoint.strain],
                y: [yieldPoint.stress],
                name: 'Yield Point',
                mode: 'markers',
                type: 'scatter',
                marker: {
                    color: '#EF4444',
                    size: 12,
                    symbol: 'x',
                    line: {
                        color: '#EF4444',
                        width: 2,
                    },
                },
                hovertemplate: 'Yield Point<br>ε: %{x:.6f}<br>σ: %{y:.2f} MPa<extra></extra>',
            });
        }

        return data;
    }, [traces, yieldPoint, linearFitLine, offsetLine]);

    const layout: Partial<Plotly.Layout> = useMemo(
        () => ({
            title: {
                text: title,
                font: {
                    size: 16,
                    color: '#f8fafc',
                },
            },
            xaxis: {
                title: {
                    text: 'Strain (mm/mm)',
                    font: {
                        size: 12,
                        color: '#94a3b8',
                    },
                },
                gridcolor: '#334155',
                zerolinecolor: '#475569',
                tickfont: {
                    color: '#94a3b8',
                },
                showgrid: true,
            },
            yaxis: {
                title: {
                    text: 'Stress (MPa)',
                    font: {
                        size: 12,
                        color: '#94a3b8',
                    },
                },
                gridcolor: '#334155',
                zerolinecolor: '#475569',
                tickfont: {
                    color: '#94a3b8',
                },
                showgrid: true,
            },
            plot_bgcolor: 'rgba(15, 23, 42, 0.5)',
            paper_bgcolor: 'transparent',
            font: {
                family: 'Inter, sans-serif',
                color: '#f8fafc',
            },
            legend: {
                x: 0.02,
                y: 0.98,
                bgcolor: 'rgba(30, 41, 59, 0.9)',
                bordercolor: '#475569',
                borderwidth: 1,
                font: {
                    size: 11,
                    color: '#f8fafc',
                },
            },
            showlegend: showLegend,
            margin: {
                l: 60,
                r: 30,
                t: 50,
                b: 60,
            },
            hovermode: 'closest',
            dragmode: 'zoom',
        }),
        [title, showLegend]
    );

    const config: Partial<Plotly.Config> = useMemo(
        () => ({
            displayModeBar: true,
            modeBarButtonsToRemove: ['autoScale2d', 'lasso2d', 'select2d'],
            displaylogo: false,
            responsive: true,
            toImageButtonOptions: {
                format: 'png',
                filename: 'stress_strain_curve',
                height: 800,
                width: 1200,
                scale: 2,
            },
        }),
        []
    );

    const downloadPlot = () => {
        if (plotRef.current) {
            const plotEl = document.querySelector('.js-plotly-plot') as HTMLElement;
            if (plotEl) {
                import('plotly.js').then((Plotly) => {
                    Plotly.downloadImage(plotEl, {
                        format: 'png',
                        filename: 'stress_strain_curve',
                        height: 800,
                        width: 1200,
                    });
                });
            }
        }
    };

    return (
        <div className="glass-card overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-700/50 flex items-center justify-between">
                <h3 className="text-sm font-medium text-slate-300">{title}</h3>
                <div className="flex items-center gap-2">
                    <button
                        onClick={downloadPlot}
                        className="btn-ghost p-2"
                        title="Download as PNG"
                    >
                        <Download className="w-4 h-4" />
                    </button>
                </div>
            </div>

            <div className="p-2">
                <Plot
                    ref={plotRef}
                    data={plotData}
                    layout={layout}
                    config={config}
                    style={{ width: '100%', height: `${height}px` }}
                    useResizeHandler={true}
                />
            </div>
        </div>
    );
}
