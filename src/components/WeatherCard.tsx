import React from "react";
import { Cloud, CloudRain, Sun, Wind, Droplets, Thermometer } from "lucide-react";
import { WeatherData } from "../types";
import { cn } from "../lib/utils";

import { motion } from "motion/react";

interface WeatherCardProps {
  data: WeatherData | null;
  loading: boolean;
  error: string | null;
  compact?: boolean;
}

export function WeatherCard({ data, loading, error, compact }: WeatherCardProps) {
  if (loading) {
    return (
      <div className={cn(
        "bg-white/80 backdrop-blur-sm rounded-3xl p-6 shadow-xl animate-pulse flex items-center justify-center",
        compact ? "h-32" : "h-48"
      )}>
        <div className="text-emerald-600 font-medium">Umutekano w'ikirere...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className={cn(
        "bg-red-50 rounded-3xl p-6 shadow-md border border-red-100 flex items-center justify-center",
        compact ? "h-32" : "h-48"
      )}>
        <div className="text-red-600 text-center">
          <p className="font-medium">Ntabwo twabonye ikirere</p>
          <p className="text-sm opacity-80">{error}</p>
        </div>
      </div>
    );
  }

  if (!data) return null;

  const getIcon = (main: string, size: string = "w-12 h-12") => {
    switch (main.toLowerCase()) {
      case "clear": return <Sun className={cn(size, "text-amber-400")} />;
      case "rain": return <CloudRain className={cn(size, "text-blue-400")} />;
      case "clouds": return <Cloud className={cn(size, "text-slate-400")} />;
      default: return <Cloud className={cn(size, "text-emerald-400")} />;
    }
  };

  if (compact) {
    return (
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-gradient-to-br from-emerald-500 to-teal-600 rounded-2xl p-4 shadow-lg text-white flex items-center justify-between"
      >
        <div className="flex items-center gap-3">
          <div className="p-2 bg-white/20 rounded-xl">
            {getIcon(data.weather?.[0]?.main || "", "w-8 h-8")}
          </div>
          <div>
            <h3 className="font-bold text-sm">{data.name}</h3>
            <p className="text-[10px] text-emerald-100 capitalize">{data.weather?.[0]?.description}</p>
          </div>
        </div>
        <div className="text-right">
          <div className="text-2xl font-black">{Math.round(data.main?.temp || 0)}°C</div>
          <div className="text-[10px] text-emerald-100">Humidity: {data.main?.humidity}%</div>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-gradient-to-br from-emerald-500 to-teal-600 rounded-3xl p-6 shadow-2xl text-white relative overflow-hidden group"
    >
      <motion.div 
        animate={{ 
          scale: [1, 1.2, 1],
          rotate: [0, 5, 0]
        }}
        transition={{ duration: 10, repeat: Infinity }}
        className="absolute -right-4 -top-4 opacity-10 group-hover:scale-110 transition-transform duration-500"
      >
        {getIcon(data.weather?.[0]?.main || "")}
      </motion.div>
      
      <div className="flex justify-between items-start mb-6">
        <div>
          <h3 className="text-3xl font-bold tracking-tight">{data.name}</h3>
          <p className="text-emerald-100 font-medium capitalize">{data.weather?.[0]?.description || "No description"}</p>
        </div>
        <div className="text-right">
          <div className="text-5xl font-black tracking-tighter">{Math.round(data.main?.temp || 0)}°C</div>
          <div className="text-sm text-emerald-100">Feels like {Math.round(data.main?.feels_like || 0)}°C</div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4 border-t border-white/20 pt-4">
        <div className="flex flex-col items-center">
          <Droplets className="w-5 h-5 mb-1 text-emerald-200" />
          <span className="text-xs font-bold uppercase tracking-widest opacity-70">Humidity</span>
          <span className="text-sm font-semibold">{data.main?.humidity || 0}%</span>
        </div>
        <div className="flex flex-col items-center border-x border-white/10">
          <Wind className="w-5 h-5 mb-1 text-emerald-200" />
          <span className="text-xs font-bold uppercase tracking-widest opacity-70">Wind</span>
          <span className="text-sm font-semibold">{data.wind?.speed || 0} m/s</span>
        </div>
        <div className="flex flex-col items-center">
          <Thermometer className="w-5 h-5 mb-1 text-emerald-200" />
          <span className="text-xs font-bold uppercase tracking-widest opacity-70">Temp</span>
          <span className="text-sm font-semibold">{Math.round(data.main?.temp || 0)}°C</span>
        </div>
      </div>
    </motion.div>
  );
}
