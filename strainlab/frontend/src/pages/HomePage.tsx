import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Sparkles } from 'lucide-react';

// Declare VANTA global
declare global {
    interface Window {
        VANTA: {
            GLOBE: (options: Record<string, unknown>) => { destroy: () => void };
        };
        THREE: unknown;
    }
}

interface HomePageProps {
    onEnter: () => void;
}

export default function HomePage({ onEnter }: HomePageProps) {
    const vantaRef = useRef<HTMLDivElement>(null);
    const [vantaEffect, setVantaEffect] = useState<{ destroy: () => void } | null>(null);
    const [showContent, setShowContent] = useState(false);

    useEffect(() => {
        // Load THREE.js and Vanta.js scripts
        const loadScripts = async () => {
            // Load THREE.js first
            if (!window.THREE) {
                const threeScript = document.createElement('script');
                threeScript.src = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r134/three.min.js';
                threeScript.async = true;
                document.head.appendChild(threeScript);
                await new Promise((resolve) => {
                    threeScript.onload = resolve;
                });
            }

            // Load Vanta Globe
            if (!window.VANTA?.GLOBE) {
                const vantaScript = document.createElement('script');
                vantaScript.src = 'https://cdn.jsdelivr.net/npm/vanta@latest/dist/vanta.globe.min.js';
                vantaScript.async = true;
                document.head.appendChild(vantaScript);
                await new Promise((resolve) => {
                    vantaScript.onload = resolve;
                });
            }

            // Initialize Vanta effect
            if (vantaRef.current && window.VANTA?.GLOBE) {
                const effect = window.VANTA.GLOBE({
                    el: vantaRef.current,
                    mouseControls: true,
                    touchControls: true,
                    gyroControls: false,
                    minHeight: 200.0,
                    minWidth: 200.0,
                    scale: 1.0,
                    scaleMobile: 1.0,
                    color: 0x6366f1,
                    color2: 0x10b981,
                    size: 0.8,
                    backgroundColor: 0x0f172a,
                });
                setVantaEffect(effect);
            }


            setTimeout(() => setShowContent(true), 300);
        };

        loadScripts();

        return () => {
            if (vantaEffect) vantaEffect.destroy();
        };
    }, []);

    const teamMembers = [
        { name: 'Muhammad Moosa Khalil', id: '01-131222-035' },
        { name: 'Tayyab Aamir Ali', id: '01-131222-048' },
        { name: 'Zeeshan Ahmed Abbasi', id: '01-131222-051' },
    ];

    return (
        <div ref={vantaRef} className="fixed inset-0 overflow-hidden">
            {/* Overlay gradient */}
            <div className="absolute inset-0 bg-gradient-to-b from-transparent via-slate-900/30 to-slate-900/80" />

            {/* Content */}
            <div className="relative z-10 h-full flex flex-col items-center justify-center px-4">
                {/* Logo and Title */}
                <div
                    className={`text-center transition-all duration-1000 ${showContent ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'
                        }`}
                >
                    {/* Logo */}
                    <div className="relative mb-6 inline-block">
                        <div className="absolute inset-0 bg-gradient-to-r from-primary-500 to-accent-500 blur-3xl opacity-30 animate-pulse" />
                        <img
                            src="/src/logo.png"
                            alt="StrainLab Logo"
                            className="relative w-32 h-32 md:w-40 md:h-40 mx-auto drop-shadow-2xl animate-float"
                        />
                    </div>

                    {/* Title */}
                    <h1 className="text-5xl md:text-7xl font-bold mb-4 tracking-tight">
                        <span className="bg-gradient-to-r from-white via-primary-200 to-accent-300 bg-clip-text text-transparent">
                            Strain Lab
                        </span>
                    </h1>

                    {/* Subtitle */}
                    <p className="text-xl md:text-2xl text-slate-300 mb-2 font-light tracking-wide">
                        Stress-Strain Curve Construction
                    </p>
                    <p className="text-lg md:text-xl text-slate-400 mb-12 font-light">
                        & Interpolation Model
                    </p>

                    {/* Decorative line */}
                    <div className="flex items-center justify-center gap-4 mb-12">
                        <div className="h-px w-16 bg-gradient-to-r from-transparent to-primary-500" />
                        <Sparkles className="w-5 h-5 text-primary-400" />
                        <div className="h-px w-16 bg-gradient-to-l from-transparent to-accent-500" />
                    </div>
                </div>

                {/* Enter Button */}
                <div
                    className={`mb-16 transition-all duration-1000 delay-300 ${showContent ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'
                        }`}
                >
                    <button
                        onClick={onEnter}
                        className="group relative px-10 py-5 bg-gradient-to-r from-primary-500 to-accent-500 
                                   rounded-2xl font-semibold text-lg text-white shadow-2xl 
                                   shadow-primary-500/30 hover:shadow-primary-500/50
                                   transition-all duration-300 hover:scale-105 active:scale-95
                                   overflow-hidden"
                    >
                        {/* Button glow effect */}
                        <div className="absolute inset-0 bg-gradient-to-r from-primary-400 to-accent-400 
                                        opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

                        {/* Button content */}
                        <span className="relative flex items-center gap-3">
                            Get Started
                            <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                        </span>

                        {/* Ripple effect */}
                        <div className="absolute inset-0 -translate-x-full group-hover:translate-x-full 
                                        transition-transform duration-700 bg-gradient-to-r from-transparent 
                                        via-white/20 to-transparent skew-x-12" />
                    </button>
                </div>

                {/* Team Credits */}
                <div
                    className={`text-center transition-all duration-1000 delay-500 ${showContent ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'
                        }`}
                >
                    <p className="text-sm text-slate-500 mb-4 uppercase tracking-widest">
                        Project Developed By
                    </p>

                    <div className="flex flex-wrap justify-center gap-6 md:gap-10">
                        {teamMembers.map((member, index) => (
                            <div
                                key={member.id}
                                className="group text-center"
                                style={{ animationDelay: `${index * 150}ms` }}
                            >
                                <p className="text-slate-200 font-medium group-hover:text-primary-400 
                                             transition-colors duration-300">
                                    {member.name}
                                </p>
                                <p className="text-xs text-slate-500 font-mono mt-1">
                                    ({member.id})
                                </p>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Numerical Analysis Label */}
                <div
                    className={`absolute bottom-6 left-1/2 -translate-x-1/2 transition-all duration-1000 delay-700 ${showContent ? 'opacity-100' : 'opacity-0'
                        }`}
                >
                    <div className="flex items-center gap-2 px-4 py-2 bg-slate-800/50 backdrop-blur-sm 
                                    rounded-full border border-slate-700">
                        <div className="w-2 h-2 bg-accent-500 rounded-full animate-pulse" />
                        <span className="text-xs text-slate-400">
                            Numerical Analysis Project
                        </span>
                    </div>
                </div>
            </div>

            {/* CSS for float animation */}
            <style>{`
                @keyframes float {
                    0%, 100% { transform: translateY(0px); }
                    50% { transform: translateY(-10px); }
                }
                .animate-float {
                    animation: float 4s ease-in-out infinite;
                }
            `}</style>
        </div>
    );
}
