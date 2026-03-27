import React from "react";
import { motion } from "motion/react";
import { cn } from "../lib/utils";
import { Sprout, Leaf, Calendar as CalendarIcon, Info } from "lucide-react";

interface CropSeason {
  name: string;
  kinyarwandaName: string;
  planting: number[]; // Months (0-11)
  harvesting: number[]; // Months (0-11)
  color: string;
}

const CROPS: CropSeason[] = [
  { 
    name: "Maize", 
    kinyarwandaName: "Ibigori", 
    planting: [8, 9, 1], // Sept, Oct, Feb
    harvesting: [0, 1, 5, 6], // Jan, Feb, June, July
    color: "emerald" 
  },
  { 
    name: "Beans", 
    kinyarwandaName: "Ibishyimbo", 
    planting: [8, 9, 1, 2], // Sept, Oct, Feb, Mar
    harvesting: [11, 0, 4, 5], // Dec, Jan, May, June
    color: "amber" 
  },
  { 
    name: "Potatoes", 
    kinyarwandaName: "Ibirayi", 
    planting: [8, 9, 1, 2], // Sept, Oct, Feb, Mar
    harvesting: [11, 0, 4, 5], // Dec, Jan, May, June
    color: "blue" 
  },
  { 
    name: "Coffee", 
    kinyarwandaName: "Ikawa", 
    planting: [9, 10], // Oct, Nov
    harvesting: [2, 3, 4, 5], // Mar, Apr, May, June
    color: "rose" 
  },
  { 
    name: "Rice", 
    kinyarwandaName: "Umuceri", 
    planting: [7, 8, 1], // Aug, Sept, Feb
    harvesting: [11, 0, 5, 6], // Dec, Jan, June, July
    color: "sky" 
  },
  { 
    name: "Cassava", 
    kinyarwandaName: "Imyumbati", 
    planting: [8, 9, 1, 2], // Sept, Oct, Feb, Mar
    harvesting: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], // Year-round
    color: "orange" 
  },
];

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function CropCalendar() {
  const currentMonth = new Date().getMonth();

  return (
    <div className="bg-white rounded-[40px] p-8 md:p-12 shadow-xl border border-emerald-50">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-12">
        <div>
          <h3 className="text-3xl font-black text-slate-800 tracking-tight flex items-center gap-3">
            <CalendarIcon className="w-8 h-8 text-emerald-600" />
            Crop Calendar
          </h3>
          <p className="text-slate-500 font-medium">Igihe cyiza cyo guhinga no gusarura mu Rwanda</p>
        </div>
        
        <div className="flex gap-4">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-emerald-500"></div>
            <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Planting</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-amber-500"></div>
            <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Harvesting</span>
          </div>
        </div>
      </div>

      <div className="overflow-x-auto pb-4">
        <div className="min-w-[800px]">
          {/* Header Months */}
          <div className="grid grid-cols-[150px_repeat(12,1fr)] gap-2 mb-6">
            <div className="text-xs font-black text-slate-300 uppercase tracking-widest">Crop</div>
            {MONTHS.map((month, i) => (
              <div 
                key={month} 
                className={cn(
                  "text-center text-[10px] font-black uppercase tracking-tighter py-2 rounded-lg transition-colors",
                  currentMonth === i ? "bg-emerald-600 text-white shadow-md" : "text-slate-400"
                )}
              >
                {month}
              </div>
            ))}
          </div>

          {/* Crop Rows */}
          <div className="space-y-6">
            {CROPS.map((crop) => (
              <div key={crop.name} className="grid grid-cols-[150px_repeat(12,1fr)] gap-2 items-center group">
                <div className="pr-4">
                  <h4 className="font-bold text-slate-800 group-hover:text-emerald-600 transition-colors">{crop.name}</h4>
                  <p className="text-[10px] text-slate-400 font-medium italic">{crop.kinyarwandaName}</p>
                </div>
                
                {MONTHS.map((_, i) => {
                  const isPlanting = crop.planting.includes(i);
                  const isHarvesting = crop.harvesting.includes(i);
                  
                  return (
                    <div key={i} className="h-10 relative flex items-center justify-center">
                      <div className="absolute inset-0 bg-slate-50 rounded-lg opacity-50"></div>
                      {isPlanting && (
                        <motion.div 
                          initial={{ scale: 0 }}
                          animate={{ scale: 1 }}
                          className="absolute inset-1 bg-emerald-500 rounded-md shadow-sm z-10 flex items-center justify-center"
                          title="Planting Season"
                        >
                          <Sprout className="w-3 h-3 text-white" />
                        </motion.div>
                      )}
                      {isHarvesting && (
                        <motion.div 
                          initial={{ scale: 0 }}
                          animate={{ scale: 1 }}
                          className="absolute inset-1 bg-amber-500 rounded-md shadow-sm z-10 flex items-center justify-center"
                          title="Harvesting Season"
                        >
                          <Leaf className="w-3 h-3 text-white" />
                        </motion.div>
                      )}
                      {currentMonth === i && (
                        <div className="absolute -inset-x-0.5 inset-y-0 border-x-2 border-emerald-600/20 pointer-events-none"></div>
                      )}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-12 p-6 bg-emerald-50 rounded-3xl border border-emerald-100 flex items-start gap-4">
        <div className="w-10 h-10 bg-white rounded-2xl flex items-center justify-center shadow-sm flex-shrink-0">
          <Info className="w-5 h-5 text-emerald-600" />
        </div>
        <div>
          <h4 className="text-sm font-bold text-emerald-900 mb-1">Seasonal Advice</h4>
          <p className="text-xs text-emerald-700 leading-relaxed">
            Ibihe by'ihinga bishobora guhinduka bitewe n'imvura. Koresha Smart Advisor kugira ngo umenye igihe nyacyo cyo gutera imbuto bitewe n'aho uherereye.
            (Planting seasons can vary based on rainfall. Use the Smart Advisor to know the exact time to plant based on your location.)
          </p>
        </div>
      </div>
    </div>
  );
}
