import React, { useEffect, useState } from "react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area } from "recharts";
import { motion } from "motion/react";
import { db, handleFirestoreError, OperationType } from "../firebase";
import { collection, onSnapshot, query, orderBy, limit } from "firebase/firestore";
import { Loader2 } from "lucide-react";

const DEFAULT_DATA = [
  { name: "Mon", price: 400 },
  { name: "Tue", price: 420 },
  { name: "Wed", price: 380 },
  { name: "Thu", price: 450 },
  { name: "Fri", price: 470 },
  { name: "Sat", price: 460 },
  { name: "Sun", price: 480 },
];

export function MarketChart() {
  const [data, setData] = useState(DEFAULT_DATA);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // In a real app, we'd filter by cropId. For now, we take the last 7 entries.
    const q = query(
      collection(db, "market_prices"),
      orderBy("updatedAt", "desc"),
      limit(7)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const fetchedData = snapshot.docs.map(doc => {
        const d = doc.data();
        const date = new Date(d.updatedAt || Date.now());
        return {
          name: date.toLocaleDateString('en-US', { weekday: 'short' }),
          price: Number(d.price) || 0
        };
      }).reverse();

      if (fetchedData.length > 0) {
        setData(fetchedData);
      }
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, "market_prices");
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const minPrice = Math.min(...data.map(d => d.price));
  const maxPrice = Math.max(...data.map(d => d.price));

  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="bg-white rounded-3xl p-6 shadow-xl border border-emerald-50 relative min-h-[400px]"
    >
      {loading && (
        <div className="absolute inset-0 bg-white/50 backdrop-blur-sm z-10 flex items-center justify-center rounded-3xl">
          <Loader2 className="w-8 h-8 text-emerald-600 animate-spin" />
        </div>
      )}
      <div className="flex items-center justify-between mb-6">
        <h3 className="font-bold text-emerald-900">Ibiciro by'Ibigori (Kigali)</h3>
        <span className="text-xs font-medium text-emerald-600 bg-emerald-50 px-3 py-1 rounded-full">+12% Kuri uyu munsi</span>
      </div>
      
      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data}>
            <defs>
              <linearGradient id="colorPrice" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#059669" stopOpacity={0.3}/>
                <stop offset="95%" stopColor="#059669" stopOpacity={0}/>
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0fdf4" />
            <XAxis 
              dataKey="name" 
              axisLine={false} 
              tickLine={false} 
              tick={{ fill: '#065f46', fontSize: 12 }}
              dy={10}
            />
            <YAxis 
              hide 
              domain={['dataMin - 50', 'dataMax + 50']}
            />
            <Tooltip 
              contentStyle={{ 
                backgroundColor: '#fff', 
                borderRadius: '16px', 
                border: 'none', 
                boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' 
              }}
              labelStyle={{ fontWeight: 'bold', color: '#065f46' }}
            />
            <Area 
              type="monotone" 
              dataKey="price" 
              stroke="#059669" 
              strokeWidth={3}
              fillOpacity={1} 
              fill="url(#colorPrice)" 
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
      
      <div className="mt-4 grid grid-cols-2 gap-4">
        <div className="bg-emerald-50 p-3 rounded-2xl">
          <p className="text-[10px] text-emerald-600 uppercase font-bold tracking-wider mb-1">Igiciro Gito</p>
          <p className="text-lg font-bold text-emerald-900">{minPrice} RWF</p>
        </div>
        <div className="bg-emerald-50 p-3 rounded-2xl">
          <p className="text-[10px] text-emerald-600 uppercase font-bold tracking-wider mb-1">Igiciro Kinini</p>
          <p className="text-lg font-bold text-emerald-900">{maxPrice} RWF</p>
        </div>
      </div>
    </motion.div>
  );
}
