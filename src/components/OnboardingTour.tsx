import React, { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Leaf, MessageSquare, CloudSun, BookOpen, TrendingUp, X, ArrowRight, CheckCircle2 } from "lucide-react";
import { cn } from "../lib/utils";

interface Step {
  title: string;
  description: string;
  icon: any;
  color: string;
  tab?: string;
}

const STEPS: Step[] = [
  {
    title: "Murakaza Neza!",
    description: "Welcome to SmartFarm Advisor. Let's take a quick tour to see how we can help you grow better crops.",
    icon: Leaf,
    color: "bg-emerald-600",
  },
  {
    title: "AI Advisor",
    description: "Ask any farming question in Kinyarwanda or English. Our AI is here to help with pest management and crop advice 24/7.",
    icon: MessageSquare,
    color: "bg-blue-600",
    tab: "chat",
  },
  {
    title: "Weather Forecast",
    description: "Get real-time weather updates and localized advice based on the forecast for your specific region in Rwanda.",
    icon: CloudSun,
    color: "bg-amber-600",
    tab: "weather",
  },
  {
    title: "Knowledge Base",
    description: "Browse a library of farming tips, from soil health to post-harvest management, all tailored for our local conditions.",
    icon: BookOpen,
    color: "bg-purple-600",
    tab: "knowledge",
  },
  {
    title: "Market Prices",
    description: "Track real-time market prices for crops like Maize and Beans to ensure you get the best value for your hard work.",
    icon: TrendingUp,
    color: "bg-rose-600",
    tab: "home",
  },
];

interface OnboardingTourProps {
  onComplete: () => void;
  onTabChange: (tab: string) => void;
}

export function OnboardingTour({ onComplete, onTabChange }: OnboardingTourProps) {
  const [currentStep, setCurrentStep] = useState(0);

  const handleNext = () => {
    if (currentStep < STEPS.length - 1) {
      const nextStep = currentStep + 1;
      setCurrentStep(nextStep);
      if (STEPS[nextStep].tab) {
        onTabChange(STEPS[nextStep].tab!);
      }
    } else {
      onComplete();
    }
  };

  const handleSkip = () => {
    onComplete();
  };

  const step = STEPS[currentStep];

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-emerald-900/40 backdrop-blur-md">
      <motion.div
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="relative w-full max-w-lg bg-white rounded-[40px] p-8 md:p-12 shadow-2xl overflow-hidden"
      >
        {/* Progress Bar */}
        <div className="absolute top-0 left-0 w-full h-1.5 bg-slate-100">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${((currentStep + 1) / STEPS.length) * 100}%` }}
            className="h-full bg-emerald-600"
          />
        </div>

        <button
          onClick={handleSkip}
          className="absolute top-6 right-6 p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-all"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex flex-col items-center text-center">
          <motion.div
            key={currentStep}
            initial={{ scale: 0.5, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className={cn(
              "w-20 h-20 rounded-3xl flex items-center justify-center mb-8 shadow-xl text-white",
              step.color
            )}
          >
            <step.icon className="w-10 h-10" />
          </motion.div>

          <AnimatePresence mode="wait">
            <motion.div
              key={currentStep}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-4"
            >
              <h2 className="text-3xl font-black text-slate-800 tracking-tight">
                {step.title}
              </h2>
              <p className="text-slate-500 leading-relaxed font-medium">
                {step.description}
              </p>
            </motion.div>
          </AnimatePresence>

          <div className="mt-12 flex items-center justify-between w-full">
            <div className="flex gap-1.5">
              {STEPS.map((_, i) => (
                <div
                  key={i}
                  className={cn(
                    "w-2 h-2 rounded-full transition-all",
                    i === currentStep ? "w-6 bg-emerald-600" : "bg-slate-200"
                  )}
                />
              ))}
            </div>

            <button
              onClick={handleNext}
              className="px-8 py-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl font-bold transition-all shadow-xl shadow-emerald-200 flex items-center gap-2 group"
            >
              {currentStep === STEPS.length - 1 ? (
                <>
                  Get Started <CheckCircle2 className="w-5 h-5" />
                </>
              ) : (
                <>
                  Next <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                </>
              )}
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
