import { Zap, RotateCcw, Home } from 'lucide-react';

interface NavbarProps {
    onReset: () => void;
    onHome?: () => void;
}

export default function Navbar({ onReset, onHome }: NavbarProps) {
    return (
        <nav className="border-b border-slate-800 bg-slate-900/80 backdrop-blur-sm sticky top-0 z-50">
            <div className="container mx-auto px-4 py-3">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-gradient-to-br from-primary-500 to-accent-500 rounded-xl">
                            <Zap className="w-6 h-6 text-white" />
                        </div>
                        <div>
                            <h1 className="text-xl font-bold text-white">StrainLab</h1>
                            <p className="text-xs text-slate-500">Stress-Strain Curve Builder</p>
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        {onHome && (
                            <button
                                onClick={onHome}
                                className="btn-ghost flex items-center gap-2 text-sm"
                            >
                                <Home className="w-4 h-4" />
                                Home
                            </button>
                        )}
                        <button
                            onClick={onReset}
                            className="btn-ghost flex items-center gap-2 text-sm"
                        >
                            <RotateCcw className="w-4 h-4" />
                            Start Over
                        </button>
                    </div>
                </div>
            </div>
        </nav>
    );
}

