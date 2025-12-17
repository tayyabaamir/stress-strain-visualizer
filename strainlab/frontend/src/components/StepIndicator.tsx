import { Check, Upload, Settings, LineChart, FileText } from 'lucide-react';
import { Step } from '../types';

interface StepIndicatorProps {
    currentStep: Step;
    completedSteps: Set<Step>;
    onStepClick: (step: Step) => void;
}

const steps: { id: Step; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'upload', label: 'Upload', icon: Upload },
    { id: 'preprocess', label: 'Preprocess', icon: Settings },
    { id: 'interpolate', label: 'Interpolate', icon: LineChart },
    { id: 'results', label: 'Results', icon: FileText },
];

export default function StepIndicator({
    currentStep,
    completedSteps,
    onStepClick,
}: StepIndicatorProps) {
    const currentIndex = steps.findIndex((s) => s.id === currentStep);

    return (
        <div className="glass-card p-4">
            <div className="flex items-center justify-between">
                {steps.map((step, index) => {
                    const isCompleted = completedSteps.has(step.id);
                    const isCurrent = step.id === currentStep;
                    const isClickable = isCompleted || index <= currentIndex;
                    const Icon = step.icon;

                    return (
                        <div key={step.id} className="flex items-center flex-1">
                            <button
                                onClick={() => isClickable && onStepClick(step.id)}
                                disabled={!isClickable}
                                className={`flex items-center gap-2 p-2 rounded-lg transition-all ${isCurrent
                                        ? 'bg-primary-500/20 text-primary-400'
                                        : isCompleted
                                            ? 'text-accent-400 hover:bg-slate-800'
                                            : 'text-slate-500'
                                    } ${isClickable ? 'cursor-pointer' : 'cursor-not-allowed'}`}
                            >
                                <div
                                    className={`w-8 h-8 rounded-full flex items-center justify-center ${isCompleted
                                            ? 'bg-accent-500'
                                            : isCurrent
                                                ? 'bg-primary-500'
                                                : 'bg-slate-700'
                                        }`}
                                >
                                    {isCompleted ? (
                                        <Check className="w-4 h-4 text-white" />
                                    ) : (
                                        <Icon className="w-4 h-4 text-white" />
                                    )}
                                </div>
                                <span className="hidden sm:block text-sm font-medium">
                                    {step.label}
                                </span>
                            </button>

                            {index < steps.length - 1 && (
                                <div
                                    className={`flex-1 h-0.5 mx-2 ${completedSteps.has(steps[index + 1].id) ||
                                            currentIndex > index
                                            ? 'bg-accent-500'
                                            : 'bg-slate-700'
                                        }`}
                                />
                            )}
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
