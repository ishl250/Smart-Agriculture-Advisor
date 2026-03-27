import React, { useEffect, useState } from "react";
import { BookOpen, Sprout, Bug, Droplets, Info, Search, Loader2 } from "lucide-react";
import { Tip } from "../types";
import { cn } from "../lib/utils";
import { motion, AnimatePresence } from "motion/react";
import { db, handleFirestoreError, OperationType } from "../firebase";
import { collection, onSnapshot, query, orderBy } from "firebase/firestore";

const SAMPLE_TIPS: Tip[] = [
  {
    id: "1",
    title: "Ibigori (Maize)",
    content: "Kugira ngo ubone umusaruro mwiza w'ibigori, koresha ifumbire y'imborera n'imvaruganda (DAP na Urea) ku gihe. Kurandura ibyatsi bibi inshuro ebyiri mbere y'uko bisarurwa.",
    category: "crops"
  },
  {
    id: "2",
    title: "Kurwanya Inzige",
    content: "Inzige n'izindi nyamanswa zangiza imyaka zishobora kurwanywa hakoreshejwe imiti yanditswe na RAB cyangwa gukoresha uburyo bwa gakondo nko gushyira umusenyi mu mutwe w'ikigori.",
    category: "pests"
  },
  {
    id: "3",
    title: "Kubika Umusaruro",
    content: "Umusaruro w'ibyimanyi ugomba kubikwa ahantu humutse neza, hafite umwuka uhagije, kandi hatari imbeba cyangwa udukoko. Koresha imifuka ya PICS.",
    category: "general"
  }
];

interface KnowledgeBaseProps {
  onIdentifyPest?: () => void;
}

export function KnowledgeBase({ onIdentifyPest }: KnowledgeBaseProps) {
  const [search, setSearch] = useState("");
  const [selectedTip, setSelectedTip] = useState<Tip | null>(null);
  const [tips, setTips] = useState<Tip[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(collection(db, "crop_tips"), orderBy("title", "asc"));
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const fetchedTips = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Tip[];
      
      setTips(fetchedTips.length > 0 ? fetchedTips : SAMPLE_TIPS);
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, "crop_tips");
      setTips(SAMPLE_TIPS);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);
  
  const filteredTips = tips.filter(tip => 
    tip.title.toLowerCase().includes(search.toLowerCase()) || 
    tip.content.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Modal */}
      <AnimatePresence>
        {selectedTip && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedTip(null)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-lg bg-white rounded-[40px] p-8 md:p-12 shadow-2xl overflow-hidden"
            >
              <div className="absolute top-0 right-0 p-8 opacity-5">
                {selectedTip.category === "crops" && <Sprout className="w-32 h-32" />}
                {selectedTip.category === "pests" && <Bug className="w-32 h-32" />}
                {selectedTip.category === "general" && <Info className="w-32 h-32" />}
              </div>

              <div className={cn(
                "w-16 h-16 rounded-3xl flex items-center justify-center mb-8 shadow-lg",
                selectedTip.category === "crops" ? "bg-emerald-100 text-emerald-600 shadow-emerald-100" :
                selectedTip.category === "pests" ? "bg-red-100 text-red-600 shadow-red-100" :
                "bg-blue-100 text-blue-600 shadow-blue-100"
              )}>
                {selectedTip.category === "crops" && <Sprout className="w-8 h-8" />}
                {selectedTip.category === "pests" && <Bug className="w-8 h-8" />}
                {selectedTip.category === "general" && <Info className="w-8 h-8" />}
              </div>

              <h3 className="text-3xl font-black text-slate-800 mb-4">{selectedTip.title}</h3>
              <div className="prose prose-emerald prose-lg">
                <p className="text-slate-600 leading-relaxed">{selectedTip.content}</p>
              </div>

              <button 
                onClick={() => setSelectedTip(null)}
                className="mt-12 w-full py-4 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-2xl font-bold transition-all"
              >
                Close
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-12">
        <div className="lg:col-span-2">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-8">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-emerald-100 text-emerald-600 rounded-2xl">
                <BookOpen className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-slate-800">Knowledge Base</h2>
                <p className="text-sm text-slate-500">Inama z'ingirakamaro ku buhinzi</p>
              </div>
            </div>
            
            <div className="relative w-full md:w-72">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input 
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search tips..."
                className="w-full bg-white border border-emerald-50 focus:ring-2 focus:ring-emerald-500 rounded-2xl pl-10 pr-4 py-3 text-sm shadow-sm transition-all"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filteredTips.length > 0 ? (
              filteredTips.map((tip) => (
                <div 
                  key={tip.id} 
                  onClick={() => setSelectedTip(tip)}
                  className="group bg-white rounded-3xl p-6 shadow-md border border-emerald-50 hover:shadow-xl hover:border-emerald-200 transition-all duration-300 cursor-pointer relative overflow-hidden"
                >
                  <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-20 transition-opacity">
                    {tip.category === "crops" && <Sprout className="w-16 h-16" />}
                    {tip.category === "pests" && <Bug className="w-16 h-16" />}
                    {tip.category === "general" && <Info className="w-16 h-16" />}
                  </div>
                  
                  <div className={cn(
                    "w-10 h-10 rounded-xl flex items-center justify-center mb-4",
                    tip.category === "crops" ? "bg-emerald-50 text-emerald-600" :
                    tip.category === "pests" ? "bg-red-50 text-red-600" :
                    "bg-blue-50 text-blue-600"
                  )}>
                    {tip.category === "crops" && <Sprout className="w-5 h-5" />}
                    {tip.category === "pests" && <Bug className="w-5 h-5" />}
                    {tip.category === "general" && <Info className="w-5 h-5" />}
                  </div>

                  <h3 className="text-lg font-bold text-slate-800 mb-2 group-hover:text-emerald-600 transition-colors">{tip.title}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed line-clamp-3">{tip.content}</p>
                  
                  <div className="mt-4 flex items-center text-xs font-bold text-emerald-600 uppercase tracking-wider opacity-0 group-hover:opacity-100 transition-opacity">
                    Read More →
                  </div>
                </div>
              ))
            ) : (
              <div className="col-span-full py-20 text-center bg-white rounded-3xl border border-dashed border-emerald-200">
                <div className="w-16 h-16 bg-slate-50 text-slate-300 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Search className="w-8 h-8" />
                </div>
                <h3 className="text-lg font-bold text-slate-800">No tips found</h3>
                <p className="text-sm text-slate-500">Try searching for something else like "ibigori" or "pests".</p>
              </div>
            )}
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-gradient-to-br from-red-500 to-rose-600 rounded-[32px] p-8 text-white shadow-xl relative overflow-hidden group">
            <div className="absolute -right-4 -top-4 opacity-10 group-hover:scale-110 transition-transform duration-500">
              <Bug className="w-32 h-32" />
            </div>
            <h3 className="text-2xl font-black mb-4">Pest Identification</h3>
            <p className="text-rose-100 text-sm leading-relaxed mb-8">
              Take a photo of a pest or disease in your field and upload it to the Smart Advisor chat. 
              Our AI will identify it and suggest the best control measures.
            </p>
            <div className="space-y-4 mb-8">
              <div className="flex items-center gap-3 bg-white/10 p-3 rounded-2xl backdrop-blur-md">
                <div className="w-8 h-8 bg-white/20 rounded-xl flex items-center justify-center">
                  <Bug className="w-4 h-4" />
                </div>
                <span className="text-xs font-bold">Identify Pests</span>
              </div>
              <div className="flex items-center gap-3 bg-white/10 p-3 rounded-2xl backdrop-blur-md">
                <div className="w-8 h-8 bg-white/20 rounded-xl flex items-center justify-center">
                  <Droplets className="w-4 h-4" />
                </div>
                <span className="text-xs font-bold">Control Measures</span>
              </div>
            </div>

            <button 
              onClick={onIdentifyPest}
              className="w-full py-4 bg-white text-rose-600 rounded-2xl font-black text-sm hover:bg-rose-50 transition-all shadow-lg active:scale-95"
            >
              Start Identification →
            </button>
          </div>

          <div className="bg-white rounded-[32px] p-8 shadow-xl border border-emerald-50">
            <h4 className="text-lg font-bold text-slate-800 mb-4">Common Pests in Rwanda</h4>
            <div className="space-y-4">
              {[
                { name: "Fall Armyworm", local: "Udukoko mu bigori", crop: "Maize" },
                { name: "Coffee Berry Borer", local: "Inzige z'ikawa", crop: "Coffee" },
                { name: "Late Blight", local: "Imvura y'ibirayi", crop: "Potatoes" },
              ].map((pest, i) => (
                <div key={i} className="flex items-center justify-between p-3 bg-slate-50 rounded-2xl">
                  <div>
                    <p className="text-sm font-bold text-slate-800">{pest.name}</p>
                    <p className="text-[10px] text-slate-400 italic">{pest.local}</p>
                  </div>
                  <span className="text-[10px] font-black uppercase px-2 py-1 bg-emerald-100 text-emerald-600 rounded-full">
                    {pest.crop}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
