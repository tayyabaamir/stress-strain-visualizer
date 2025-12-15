import { MechanicalProperties } from '../types';
import {
    TrendingUp,
    Target,
    ArrowUpRight,
    Maximize2,
    Zap,
} from 'lucide-react';

interface PropertiesCardProps {
    properties: MechanicalProperties;
}

export default function PropertiesCard({ properties }: PropertiesCardProps) {
    const propertyItems = [
        {
            icon: TrendingUp,
            label: "Young's Modulus (E)",
            value: `${properties.youngs_modulus.toFixed(2)}`,
            unit: properties.youngs_modulus_unit,
            sub: `R² = ${properties.youngs_modulus_r2.toFixed(6)}`,
            color: 'text-blue-400',
            bgColor: 'bg-blue-500/10',
        },
        {
            icon: Target,
            label: '0.2% Yield Strength',
            value: properties.yield_strength !== null
                ? `${properties.yield_strength.toFixed(2)}`
                : 'N/A',
            unit: properties.yield_strength !== null ? 'MPa' : '',
            sub: properties.yield_strain !== null
                ? `at ε = ${properties.yield_strain.toFixed(6)}`
                : 'Not detected',
            color: 'text-red-400',
            bgColor: 'bg-red-500/10',
        },
        {
            icon: ArrowUpRight,
            label: 'Ultimate Tensile Strength (UTS)',
            value: `${properties.ultimate_tensile_strength.toFixed(2)}`,
            unit: 'MPa',
            sub: `at ε = ${properties.uts_strain.toFixed(6)}`,
            color: 'text-emerald-400',
            bgColor: 'bg-emerald-500/10',
        },
        {
            icon: Maximize2,
            label: 'Fracture Strain',
            value: `${(properties.fracture_strain * 100).toFixed(2)}`,
            unit: '%',
            sub: `σ = ${properties.fracture_stress.toFixed(2)} MPa`,
            color: 'text-purple-400',
            bgColor: 'bg-purple-500/10',
        },
    ];

    // Add toughness if available
    if (properties.toughness !== null) {
        propertyItems.push({
            icon: Zap,
            label: 'Toughness',
            value: `${properties.toughness.toFixed(4)}`,
            unit: properties.toughness_unit,
            sub: 'Area under curve',
            color: 'text-amber-400',
            bgColor: 'bg-amber-500/10',
        });
    }

    return (
        <div className="glass-card p-6">
            <h3 className="text-lg font-semibold text-white mb-6">Mechanical Properties</h3>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {propertyItems.map((item, idx) => {
                    const Icon = item.icon;
                    return (
                        <div
                            key={idx}
                            className={`p-4 rounded-xl ${item.bgColor} border border-slate-700/50`}
                        >
                            <div className="flex items-start gap-3">
                                <div className={`p-2 rounded-lg bg-slate-800/50 ${item.color}`}>
                                    <Icon className="w-5 h-5" />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <p className="text-xs text-slate-400 truncate">{item.label}</p>
                                    <div className="flex items-baseline gap-1 mt-1">
                                        <span className={`text-xl font-bold ${item.color}`}>
                                            {item.value}
                                        </span>
                                        <span className="text-sm text-slate-400">{item.unit}</span>
                                    </div>
                                    <p className="text-xs text-slate-500 mt-1">{item.sub}</p>
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Linear region info */}
            <div className="mt-4 p-3 bg-slate-800/30 rounded-lg">
                <p className="text-xs text-slate-400">
                    <span className="text-slate-500">Linear region:</span>{' '}
                    <span className="font-mono">
                        [{properties.linear_region_start.toFixed(6)}, {properties.linear_region_end.toFixed(6)}]
                    </span>
                </p>
            </div>
        </div>
    );
}
