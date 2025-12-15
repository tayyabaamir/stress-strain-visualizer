import { Activity, RotateCcw } from 'lucide-react';

interface NavbarProps {
    onReset: () => void;
}

export default function Navbar({ onReset }: NavbarProps) {
    return (
        <nav className="sticky top-0 z-50 bg-slate-900/80 backdrop-blur-xl border-b border-slate-700/50">
            <div className="container mx-auto px-4">
                <div className="flex items-center justify-between h-16">
                    {/* Logo */}
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-gradient-to-br from-primary-500 to-accent-500 rounded-xl flex items-center justify-center">
                            <Activity className="w-6 h-6 text-white" />
                        </div>
                        <div>
                            <h1 className="text-xl font-bold text-white">StrainLab</h1>
                            <p className="text-xs text-slate-400">Stress-Strain Analysis</p>
                        </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-4">
                        <button
                            onClick={onReset}
                            className="btn-ghost flex items-center gap-2"
                        >
                            <RotateCcw className="w-4 h-4" />
                            <span>New Analysis</span>
                        </button>
                    </div>
                </div>
            </div>
        </nav>
    );
}
