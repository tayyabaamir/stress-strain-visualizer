import { Upload, Settings, TrendingUp, BarChart3, Check } from 'lucide-react';
import { Step } from '../types';
import { clsx } from 'clsx';

interface StepIndicatorProps {
    currentStep: Step;
    completedSteps: Set<Step>;
    onStepClick: (step: Step) => void;
}

const steps: { id: Step; title: string; icon: React.ElementType }[] = [
    { id: 'upload', title: 'Upload Data', icon: Upload },
    { id: 'preprocess', title: 'Preprocess', icon: Settings },
    { id: 'interpolate', title: 'Interpolation', icon: TrendingUp },
    { id: 'results', title: 'Results', icon: BarChart3 },
];

export default function StepIndicator({
    currentStep,
    completedSteps,
    onStepClick,
}: StepIndicatorProps) {
    const currentIndex = steps.findIndex((s) => s.id === currentStep);

    const canNavigate = (stepId: Step): boolean => {
        const stepIndex = steps.findIndex((s) => s.id === stepId);
        // Can navigate to completed steps or current step
        return completedSteps.has(stepId) || stepIndex <= currentIndex;
    };

    return (
        <div className="glass-card p-6">
            <div className="flex items-center justify-between">
                {steps.map((step, index) => {
                    const isCompleted = completedSteps.has(step.id);
                    const isActive = currentStep === step.id;
                    const canClick = canNavigate(step.id);
                    const Icon = step.icon;

                    return (
                        <div key={step.id} className="flex items-center flex-1">
                            {/* Step circle and content */}
                            <button
                                onClick={() => canClick && onStepClick(step.id)}
                                disabled={!canClick}
                                className={clsx(
                                    'flex items-center gap-3 transition-all duration-300',
                                    canClick ? 'cursor-pointer' : 'cursor-not-allowed opacity-50'
                                )}
                            >
                                <div
                                    className={clsx(
                                        'step-indicator',
                                        isCompleted && 'step-indicator-completed',
                                        isActive && !isCompleted && 'step-indicator-active',
                                        !isActive && !isCompleted && 'step-indicator-inactive'
                                    )}
                                >
                                    {isCompleted ? (
                                        <Check className="w-5 h-5" />
                                    ) : (
                                        <Icon className="w-5 h-5" />
                                    )}
                                </div>
                                <div className="hidden md:block text-left">
                                    <p
                                        className={clsx(
                                            'text-sm font-medium',
                                            isActive ? 'text-white' : 'text-slate-400'
                                        )}
                                    >
                                        Step {index + 1}
                                    </p>
                                    <p
                                        className={clsx(
                                            'text-xs',
                                            isActive ? 'text-primary-400' : 'text-slate-500'
                                        )}
                                    >
                                        {step.title}
                                    </p>
                                </div>
                            </button>

                            {/* Connector line */}
                            {index < steps.length - 1 && (
                                <div className="flex-1 mx-4 hidden sm:block">
                                    <div
                                        className={clsx(
                                            'h-0.5 rounded-full transition-all duration-500',
                                            completedSteps.has(step.id)
                                                ? 'bg-gradient-to-r from-accent-500 to-accent-400'
                                                : 'bg-slate-700'
                                        )}
                                    />
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
