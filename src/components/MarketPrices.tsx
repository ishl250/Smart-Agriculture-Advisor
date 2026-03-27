import React, { useEffect, useState } from "react";
import { TrendingUp, TrendingDown, Minus, MapPin, Search, Loader2, RefreshCw } from "lucide-react";
import { MarketPrice } from "../types";
import { cn } from "../lib/utils";
import { motion, AnimatePresence } from "motion/react";
import { db, handleFirestoreError, OperationType } from "../firebase";
import { collection, onSnapshot, query, orderBy } from "firebase/firestore";

const SAMPLE_PRICES: MarketPrice[] = [
  { id: "1", crop: "Ibigori (Maize)", price: 450, unit: "kg", region: "Kigali", trend: "up", change: "+5%", updatedAt: Date.now() },
  { id: "2", crop: "Ibishyimbo (Beans)", price: 800, unit: "kg", region: "Kigali", trend: "down", change: "-2%", updatedAt: Date.now() },
  { id: "3", crop: "Ibirayi (Potatoes)", price: 350, unit: "kg", region: "Musanze", trend: "stable", change: "0%", updatedAt: Date.now() },
  { id: "4", crop: "Ibigori (Maize)", price: 420, unit: "kg", region: "Musanze", trend: "up", change: "+3%", updatedAt: Date.now() },
  { id: "5", crop: "Imineke (Bananas)", price: 250, unit: "bunch", region: "Eastern Province", trend: "stable", change: "0%", updatedAt: Date.now() },
];

export function MarketPrices() {
  const [prices, setPrices] = useState<MarketPrice[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedRegion, setSelectedRegion] = useState<string>("All");

  useEffect(() => {
    const q = query(collection(db, "market_prices"), orderBy("updatedAt", "desc"));
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const fetchedPrices = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as MarketPrice[];
      
      setPrices(fetchedPrices.length > 0 ? fetchedPrices : SAMPLE_PRICES);
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, "market_prices");
      setPrices(SAMPLE_PRICES);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const regions = ["All", ...Array.from(new Set(prices.map(p => p.region)))];

  const filteredPrices = prices.filter(p => {
    const matchesSearch = p.crop.toLowerCase().includes(search.toLowerCase()) || 
                          p.region.toLowerCase().includes(search.toLowerCase());
    const matchesRegion = selectedRegion === "All" || p.region === selectedRegion;
    return matchesSearch && matchesRegion;
  });

  const groupedByRegion = filteredPrices.reduce((acc, price) => {
    if (!acc[price.region]) acc[price.region] = [];
    acc[price.region].push(price);
    return acc;
  }, {} as Record<string, MarketPrice[]>);

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h2 className="text-3xl font-black text-slate-800 tracking-tight">Market Prices</h2>
          <p className="text-slate-500 font-medium">Ibiciro by'ibiribwa ku masoko atandukanye</p>
        </div>
        
        <div className="flex flex-wrap gap-3">
          <div className="relative w-full md:w-64">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search crops or markets..."
              className="w-full bg-white border border-emerald-50 focus:ring-2 focus:ring-emerald-500 rounded-2xl pl-10 pr-4 py-3 text-sm shadow-sm transition-all"
            />
          </div>
          <div className="flex bg-white p-1 rounded-2xl border border-emerald-50 shadow-sm overflow-x-auto max-w-full">
            {regions.map(region => (
              <button
                key={region}
                onClick={() => setSelectedRegion(region)}
                className={cn(
                  "px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap",
                  selectedRegion === region ? "bg-emerald-600 text-white shadow-md" : "text-slate-500 hover:bg-emerald-50"
                )}
              >
                {region}
              </button>
            ))}
          </div>
        </div>
      </div>

      {loading ? (
        <div className="py-20 flex flex-col items-center justify-center gap-4">
          <Loader2 className="w-10 h-10 text-emerald-600 animate-spin" />
          <p className="text-slate-500 font-medium italic">Kureba ibiciro bishya...</p>
        </div>
      ) : (
        <div className="space-y-12">
          {Object.entries(groupedByRegion).map(([region, regionPrices]) => (
            <motion.section 
              key={region}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-4"
            >
              <div className="flex items-center gap-2 px-2">
                <MapPin className="w-5 h-5 text-emerald-600" />
                <h3 className="text-xl font-bold text-slate-800">{region}</h3>
                <div className="h-px flex-1 bg-emerald-50 ml-4"></div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {regionPrices.map((item) => (
                  <motion.div 
                    key={item.id}
                    whileHover={{ scale: 1.02 }}
                    className="bg-white p-6 rounded-[32px] shadow-md border border-emerald-50 hover:shadow-xl transition-all group"
                  >
                    <div className="flex justify-between items-start mb-4">
                      <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center group-hover:bg-emerald-600 group-hover:text-white transition-colors">
                        <TrendingUp className="w-6 h-6" />
                      </div>
                      <div className={cn(
                        "flex items-center gap-1 px-3 py-1 rounded-full text-[10px] font-black uppercase",
                        item.trend === "up" ? "bg-emerald-100 text-emerald-600" :
                        item.trend === "down" ? "bg-red-100 text-red-600" :
                        "bg-slate-100 text-slate-600"
                      )}>
                        {item.trend === "up" ? <TrendingUp className="w-3 h-3" /> :
                         item.trend === "down" ? <TrendingDown className="w-3 h-3" /> :
                         <Minus className="w-3 h-3" />}
                        {item.change || "Stable"}
                      </div>
                    </div>

                    <h4 className="text-lg font-bold text-slate-800 mb-1">{item.crop}</h4>
                    <p className="text-2xl font-black text-emerald-900 mb-4">{item.price} RWF/{item.unit}</p>
                    
                    <div className="flex items-center justify-between pt-4 border-t border-slate-50">
                      <div className="flex items-center gap-1.5 text-slate-400">
                        <RefreshCw className="w-3 h-3" />
                        <span className="text-[10px] font-medium">
                          Updated {new Date(item.updatedAt).toLocaleDateString()}
                        </span>
                      </div>
                      <button className="text-[10px] font-black text-emerald-600 uppercase tracking-widest hover:underline">
                        View History
                      </button>
                    </div>
                  </motion.div>
                ))}
              </div>
            </motion.section>
          ))}

          {filteredPrices.length === 0 && (
            <div className="py-20 text-center bg-white rounded-[40px] border border-dashed border-emerald-200">
              <div className="w-16 h-16 bg-slate-50 text-slate-300 rounded-full flex items-center justify-center mx-auto mb-4">
                <Search className="w-8 h-8" />
              </div>
              <h3 className="text-lg font-bold text-slate-800">No prices found</h3>
              <p className="text-sm text-slate-500">Try searching for a different crop or region.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
