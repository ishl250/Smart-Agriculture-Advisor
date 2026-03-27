import React, { useState, useEffect } from "react";
import { Layout } from "./components/Layout";
import { ChatWindow } from "./components/ChatWindow";
import { WeatherCard } from "./components/WeatherCard";
import { KnowledgeBase } from "./components/KnowledgeBase";
import { MarketPrices } from "./components/MarketPrices";
import { MarketChart } from "./components/MarketChart";
import { CropCalendar } from "./components/CropCalendar";
import { Auth } from "./components/Auth";
import { OnboardingTour } from "./components/OnboardingTour";
import { Message, WeatherData } from "./types";
import { getGeminiResponse, getGeminiResponseStream, getDailyTip, getMarketSummary } from "./services/geminiService";
import { Sprout, CloudSun, BookOpen, MessageSquare, ArrowRight, Leaf, Info, Loader2, MapPin, ChevronDown, TrendingUp } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { cn } from "./lib/utils";
import { auth, db, handleFirestoreError, OperationType } from "./firebase";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { collection, query, orderBy, onSnapshot, addDoc, serverTimestamp, doc, getDoc, updateDoc } from "firebase/firestore";
import { RWANDA_REGIONS } from "./constants/regions";
import { useMediaQuery } from "./hooks/useMediaQuery";

const MARKET_PRICES = [
  { crop: "Ibigori (Maize)", price: "450 RWF/kg", change: "+5%", up: true },
  { crop: "Ibishyimbo (Beans)", price: "800 RWF/kg", change: "-2%", up: false },
  { crop: "Ibirayi (Potatoes)", price: "350 RWF/kg", change: "0%", up: null },
];

const CACHE_KEY = "smart_advisor_messages_cache";

export default function App() {
  const [user, setUser] = useState<{ name: string; role: string; uid: string; email: string; hasCompletedOnboarding?: boolean } | null>(null);
  const [activeTab, setActiveTab] = useState("home");
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
  const [abortController, setAbortController] = useState<AbortController | null>(null);
  const [streamingMessage, setStreamingMessage] = useState<string>("");
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [weatherError, setWeatherError] = useState<string | null>(null);
  const [selectedRegion, setSelectedRegion] = useState(RWANDA_REGIONS[0]);
  const [dailyTip, setDailyTip] = useState<string>("Loading daily tip...");
  const [marketSummary, setMarketSummary] = useState<string>("Analyzing market trends...");
  const [tipLoading, setTipLoading] = useState(false);
  const [language, setLanguage] = useState<"kinyarwanda" | "english">("kinyarwanda");

  const isMobile = useMediaQuery("(max-width: 640px)");
  const isTablet = useMediaQuery("(min-width: 641px) and (max-width: 1024px)");
  const isDesktop = useMediaQuery("(min-width: 1025px)");

  // Offline caching
  useEffect(() => {
    const cached = localStorage.getItem(CACHE_KEY);
    if (cached) {
      try {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && messages.length === 0) {
          setMessages(parsed);
        }
      } catch (e) {
        console.error("Failed to parse cache", e);
      }
    }
  }, []);

  useEffect(() => {
    if (messages.length > 0) {
      const toCache = messages.slice(-10);
      localStorage.setItem(CACHE_KEY, JSON.stringify(toCache));
    }
  }, [messages]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        try {
          const userDoc = await getDoc(doc(db, "users", firebaseUser.uid));
          if (userDoc.exists()) {
            const userData = userDoc.data();
            setUser({
              uid: firebaseUser.uid,
              name: userData.name,
              role: userData.role,
              email: firebaseUser.email || "",
              hasCompletedOnboarding: userData.hasCompletedOnboarding || false,
            });
          }
        } catch (error) {
          handleFirestoreError(error, OperationType.GET, `users/${firebaseUser.uid}`);
        }
      } else {
        setUser(null);
      }
      setIsAuthReady(true);
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!user) {
      setMessages([]);
      return;
    }

    const q = query(
      collection(db, "users", user.uid, "messages"),
      orderBy("timestamp", "asc")
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const msgs: Message[] = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as Message[];

      if (msgs.length === 0) {
        setMessages([
          {
            id: "welcome",
            uid: user.uid,
            role: "model",
            text: "Muraho! Ndi Smart Advisor, umuturanyi wawe witeguye kugufasha mu mirima yawe. (Hello! I am Smart Advisor, your neighbor ready to help with your fields.) Ni gute imyaka yawe ihagaze uyu munsi? (How are your crops doing today?)",
            timestamp: Date.now(),
          },
        ]);
      } else {
        setMessages(prev => {
          // Keep optimistic messages that aren't in Firestore yet
          const persistedTexts = new Set(msgs.map(m => m.text + m.timestamp));
          const optimistic = prev.filter(m => m.id.startsWith('temp-') && !persistedTexts.has(m.text + m.timestamp));
          return [...msgs, ...optimistic].sort((a, b) => a.timestamp - b.timestamp);
        });
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, `users/${user.uid}/messages`);
    });

    return () => unsubscribe();
  }, [user]);

  useEffect(() => {
    if (!user) return;
    const fetchWeather = async () => {
      setWeatherLoading(true);
      setWeatherError(null);
      try {
        const response = await fetch(`/api/weather?city=${selectedRegion.name}`);
        if (!response.ok) throw new Error("Failed to fetch weather");
        const data = await response.json();
        setWeather(data);
      } catch (err) {
        setWeatherError(err instanceof Error ? err.message : "Unknown error");
      } finally {
        setWeatherLoading(false);
      }
    };

    fetchWeather();
  }, [user, selectedRegion]);

  useEffect(() => {
    const fetchProactiveAdvice = async () => {
      setTipLoading(true);
      try {
        const [tip, summary] = await Promise.all([
          getDailyTip(weather, selectedRegion.name),
          getMarketSummary(MARKET_PRICES)
        ]);
        setDailyTip(tip);
        setMarketSummary(summary);
      } catch (error) {
        console.error("Error fetching proactive advice:", error);
      } finally {
        setTipLoading(false);
      }
    };

    if (isAuthReady && user) {
      fetchProactiveAdvice();
    }
  }, [weather, selectedRegion, isAuthReady, user]);

  const handleSendMessage = async (text: string, image?: { data: string; mimeType: string }) => {
    if (!user) return;

    const userMsg: Message = {
      id: `temp-${Date.now()}`,
      uid: user.uid,
      role: "user" as const,
      text,
      timestamp: Date.now(),
      image,
    };

    // Optimistic update
    setMessages(prev => [...prev, userMsg]);
    setLoading(true);
    setIsStreaming(true);
    setStreamingMessage("");

    const controller = new AbortController();
    setAbortController(controller);

    try {
      const { id, ...msgData } = userMsg;
      if (!msgData.image) delete msgData.image;
      await addDoc(collection(db, "users", user.uid, "messages"), msgData);
      
      let fullResponse = "";
      const stream = getGeminiResponseStream([...messages, userMsg], controller.signal);
      
      let currentMessages = [...messages, userMsg];

      for await (const chunk of stream) {
        if (controller.signal.aborted) break;
        
        const responseChunk = chunk as any;
        
        // Handle function calls
        if (responseChunk.functionCalls) {
          for (const call of responseChunk.functionCalls) {
            let functionResult;
            if (call.name === "get_market_prices") {
              const res = await fetch("/api/market-prices");
              functionResult = await res.json();
            } else if (call.name === "get_crop_info") {
              const res = await fetch(`/api/crop-info?crop=${call.args.crop}`);
              functionResult = await res.json();
            }

            if (functionResult) {
              // Add the function call and response to the conversation
              const previousContent = responseChunk.candidates?.[0]?.content;
              const functionResponsePart = {
                functionResponse: {
                  name: call.name,
                  response: { content: functionResult }
                }
              };

              // Start a new stream with the tool result
              const nextStream = getGeminiResponseStream([
                ...currentMessages,
                { role: "model", text: "", parts: previousContent.parts } as any,
                { role: "function", text: JSON.stringify(functionResult), parts: [functionResponsePart] } as any
              ], controller.signal);

              // Continue streaming from the new stream
              for await (const nextChunk of nextStream) {
                if (controller.signal.aborted) break;
                const nextResponseChunk = nextChunk as any;
                fullResponse += nextResponseChunk.text || "";
                setStreamingMessage(fullResponse);
              }
            }
          }
          break; // Exit the initial stream loop as we've started a new one
        }

        fullResponse += responseChunk.text || "";
        setStreamingMessage(fullResponse);
      }
      
      if (!controller.signal.aborted) {
        const modelMsg = {
          uid: user.uid,
          role: "model",
          text: fullResponse,
          timestamp: Date.now(),
        };

        await addDoc(collection(db, "users", user.uid, "messages"), modelMsg);
      }
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return;
      handleFirestoreError(error, OperationType.CREATE, `users/${user.uid}/messages`);
    } finally {
      setLoading(false);
      setIsStreaming(false);
      setStreamingMessage("");
      setAbortController(null);
    }
  };

  const handleStopGeneration = () => {
    if (abortController) {
      abortController.abort();
      setAbortController(null);
      setIsStreaming(false);
      setLoading(false);
      setStreamingMessage("");
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      setUser(null);
      setActiveTab("home");
    } catch (error) {
      console.error("Logout error:", error);
    }
  };

  const handleCompleteOnboarding = async () => {
    if (!user) return;
    try {
      await updateDoc(doc(db, "users", user.uid), {
        hasCompletedOnboarding: true,
      });
      setUser((prev) => prev ? { ...prev, hasCompletedOnboarding: true } : null);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}`);
    }
  };

  if (!isAuthReady) {
    return (
      <div className="min-h-screen bg-emerald-900 flex flex-col items-center justify-center p-6">
        <motion.div 
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          className="flex flex-col items-center"
        >
          <div className="w-24 h-24 bg-emerald-600 rounded-3xl flex items-center justify-center shadow-2xl mb-8 animate-bounce">
            <Leaf className="w-12 h-12 text-white" />
          </div>
          <h1 className="text-3xl font-black text-white mb-4 tracking-tight">Smart Advisor</h1>
          <div className="flex items-center gap-2 text-emerald-300">
            <div className="w-5 h-5 border-2 border-emerald-300 border-t-transparent rounded-full animate-spin"></div>
            <span className="text-sm font-bold uppercase tracking-widest">Umutekano w'ubuhinzi...</span>
          </div>
        </motion.div>
      </div>
    );
  }

  if (!user) {
    return <Auth onLogin={setUser} />;
  }

  const renderContent = () => {
    switch (activeTab) {
      case "chat":
        if (isDesktop) {
          return (
            <div className="grid grid-cols-12 gap-6 max-w-[1600px] mx-auto h-[calc(100vh-120px)]">
              {/* History Log */}
              <div className="col-span-3 bg-white rounded-3xl shadow-lg border border-emerald-50 overflow-hidden flex flex-col">
                <div className="p-4 border-b border-emerald-50 bg-emerald-50/30">
                  <h4 className="font-bold text-emerald-900 flex items-center gap-2">
                    <MessageSquare className="w-4 h-4" /> History Log
                  </h4>
                </div>
                <div className="flex-1 overflow-y-auto p-4 space-y-3">
                  {messages.filter(m => m.role === 'user').slice(-10).reverse().map((msg, i) => (
                    <button 
                      key={i}
                      onClick={() => {/* Scroll to or highlight message */}}
                      className="w-full text-left p-3 rounded-xl hover:bg-emerald-50 transition-colors border border-transparent hover:border-emerald-100 group"
                    >
                      <p className="text-xs font-medium text-slate-700 line-clamp-2 group-hover:text-emerald-700">{msg.text}</p>
                      <span className="text-[10px] text-slate-400 mt-1 block">
                        {new Date(msg.timestamp).toLocaleDateString()}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Main Chat */}
              <div className="col-span-6">
                <ChatWindow 
                  messages={messages} 
                  onSendMessage={handleSendMessage} 
                  loading={loading} 
                  isStreaming={isStreaming}
                  onStopGeneration={handleStopGeneration}
                  streamingMessage={streamingMessage} 
                  weather={weather} 
                  language={language}
                  setLanguage={setLanguage}
                />
              </div>

              {/* Analysis & Weather */}
              <div className="col-span-3 space-y-6">
                <WeatherCard data={weather} loading={weatherLoading} error={weatherError} />
                <div className="bg-white p-6 rounded-3xl shadow-lg border border-emerald-50">
                  <h4 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
                    <Info className="w-4 h-4 text-emerald-600" /> Image Analysis
                  </h4>
                  <div className="aspect-square bg-slate-50 rounded-2xl border-2 border-dashed border-emerald-100 flex flex-col items-center justify-center p-4 text-center">
                    <Leaf className="w-8 h-8 text-emerald-200 mb-2" />
                    <p className="text-xs text-slate-400">Upload a photo in the chat to see analysis here</p>
                  </div>
                </div>
              </div>
            </div>
          );
        }

        if (isTablet) {
          return (
            <div className="grid grid-cols-2 gap-6 max-w-6xl mx-auto">
              <ChatWindow 
                messages={messages} 
                onSendMessage={handleSendMessage} 
                loading={loading} 
                isStreaming={isStreaming}
                onStopGeneration={handleStopGeneration}
                streamingMessage={streamingMessage} 
                weather={weather} 
                language={language}
                setLanguage={setLanguage}
              />
              <div className="space-y-6">
                <WeatherCard data={weather} loading={weatherLoading} error={weatherError} />
                <div className="bg-white p-6 rounded-3xl shadow-lg border border-emerald-50">
                  <h4 className="font-bold text-slate-800 mb-4">Market Trends</h4>
                  <MarketChart />
                </div>
              </div>
            </div>
          );
        }

        // Mobile
        return (
          <div className="max-w-4xl mx-auto space-y-4">
            <div className="bg-white p-3 rounded-2xl shadow-sm border border-emerald-50">
              <details className="group">
                <summary className="flex items-center justify-between cursor-pointer list-none">
                  <h4 className="text-sm font-bold text-emerald-900 flex items-center gap-2">
                    <CloudSun className="w-4 h-4" /> Weather Forecast
                  </h4>
                  <ChevronDown className="w-4 h-4 text-emerald-600 group-open:rotate-180 transition-transform" />
                </summary>
                <div className="mt-3">
                  <WeatherCard data={weather} loading={weatherLoading} error={weatherError} compact />
                </div>
              </details>
            </div>
            <ChatWindow 
              messages={messages} 
              onSendMessage={handleSendMessage} 
              loading={loading} 
              isStreaming={isStreaming}
              onStopGeneration={handleStopGeneration}
              streamingMessage={streamingMessage} 
              weather={weather} 
              language={language}
              setLanguage={setLanguage}
            />
          </div>
        );
      case "weather":
        return (
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }} 
            animate={{ opacity: 1, scale: 1 }} 
            className="max-w-4xl mx-auto space-y-8"
          >
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              <div className="lg:col-span-2 space-y-6">
                <div className="bg-white p-6 rounded-3xl shadow-lg border border-emerald-50 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <h4 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                      <MapPin className="w-5 h-5 text-emerald-600" />
                      Select Region
                    </h4>
                    <p className="text-xs text-slate-500">Hitamo akarere uherereyemo</p>
                  </div>
                  <div className="flex flex-col md:flex-row gap-4">
                    <button 
                      onClick={() => {
                        if (navigator.geolocation) {
                          setWeatherLoading(true);
                          navigator.geolocation.getCurrentPosition(async (position) => {
                            try {
                              const response = await fetch(`/api/weather?lat=${position.coords.latitude}&lon=${position.coords.longitude}`);
                              if (!response.ok) throw new Error("Failed to fetch weather");
                              const data = await response.json();
                              setWeather(data);
                              // Find closest region if possible or just set to a custom state
                              // For now, we'll just update the weather data
                            } catch (err) {
                              setWeatherError(err instanceof Error ? err.message : "Unknown error");
                            } finally {
                              setWeatherLoading(false);
                            }
                          }, () => {
                            setWeatherError("Location access denied");
                            setWeatherLoading(false);
                          });
                        }
                      }}
                      className="px-4 py-2 bg-emerald-50 text-emerald-600 rounded-xl text-xs font-bold hover:bg-emerald-100 transition-colors flex items-center gap-2"
                    >
                      <MapPin className="w-4 h-4" /> Use My Location
                    </button>
                    <div className="relative group min-w-[200px]">
                      <select 
                        value={selectedRegion.id}
                        onChange={(e) => {
                          const region = RWANDA_REGIONS.find(r => r.id === e.target.value);
                          if (region) setSelectedRegion(region);
                        }}
                        className="w-full appearance-none bg-slate-50 border-2 border-emerald-100 rounded-2xl px-4 py-3 text-sm font-bold text-slate-700 focus:outline-none focus:border-emerald-500 transition-all cursor-pointer"
                      >
                        {RWANDA_REGIONS.map((region) => (
                          <option key={region.id} value={region.id}>
                            {region.kinyarwandaName} ({region.name})
                          </option>
                        ))}
                      </select>
                      <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-emerald-600 pointer-events-none group-hover:scale-110 transition-transform" />
                    </div>
                  </div>
                </div>
                <WeatherCard data={weather} loading={weatherLoading} error={weatherError} />
              </div>
              <div className="bg-white p-8 rounded-[32px] shadow-xl border border-emerald-50 flex flex-col justify-center">
                <h4 className="text-xl font-bold text-slate-800 mb-4">Location</h4>
                <div className="flex items-center gap-3 p-4 bg-slate-50 rounded-2xl">
                  <div className="w-10 h-10 bg-emerald-100 text-emerald-600 rounded-xl flex items-center justify-center">
                    <MapPin className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-800">{weather?.name || selectedRegion.name}</p>
                    <p className="text-xs text-slate-500">Rwanda, East Africa</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                { title: "Planting", status: "Good", desc: "Soil moisture is optimal for planting maize and beans.", icon: Sprout, color: "text-emerald-600 bg-emerald-50" },
                { title: "Harvesting", status: "Caution", desc: "High humidity might affect drying. Use PICS bags.", icon: CloudSun, color: "text-amber-600 bg-amber-50" },
                { title: "Pest Risk", status: "Low", desc: "Current temperature reduces risk of Fall Armyworm.", icon: Info, color: "text-blue-600 bg-blue-50" },
              ].map((item, i) => (
                <div key={i} className="bg-white p-6 rounded-3xl shadow-md border border-emerald-50">
                  <div className={cn("w-12 h-12 rounded-2xl flex items-center justify-center mb-4", item.color)}>
                    <item.icon className="w-6 h-6" />
                  </div>
                  <div className="flex justify-between items-center mb-2">
                    <h4 className="font-bold text-slate-800">{item.title}</h4>
                    <span className={cn("text-[10px] font-black uppercase px-2 py-1 rounded-full", item.color)}>{item.status}</span>
                  </div>
                  <p className="text-xs text-slate-500 leading-relaxed">{item.desc}</p>
                </div>
              ))}
            </div>
          </motion.div>
        );
      case "knowledge":
        return (
          <motion.div 
            initial={{ opacity: 0, y: 20 }} 
            animate={{ opacity: 1, y: 0 }}
          >
            <KnowledgeBase onIdentifyPest={() => setActiveTab("chat")} />
          </motion.div>
        );
      case "market":
        return (
          <motion.div 
            initial={{ opacity: 0, y: 20 }} 
            animate={{ opacity: 1, y: 0 }}
          >
            <MarketPrices />
          </motion.div>
        );
      default:
        return (
          <div className="space-y-12">
            {/* Hero Section */}
            <section className="relative rounded-[40px] bg-emerald-900 overflow-hidden p-8 md:p-16 text-white">
              <div className="absolute top-0 right-0 w-1/2 h-full opacity-10 pointer-events-none">
                <Leaf className="w-full h-full" />
              </div>
              <div className="relative z-10 max-w-2xl">
                <motion.div 
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.6 }}
                >
                  <span className="inline-block px-4 py-1.5 bg-emerald-500/20 backdrop-blur-md rounded-full text-emerald-300 text-xs font-bold uppercase tracking-widest mb-6">
                    Powered by AI & Real-time Data
                  </span>
                  <h2 className="text-4xl md:text-6xl font-black leading-[1.1] mb-6 tracking-tight">
                    Muraho, {user.name.split(' ')[0]}! <br />
                    Empowering Rwandan <span className="text-emerald-400">Farmers</span> with Smart Advice.
                  </h2>
                  <p className="text-lg text-emerald-100/80 mb-10 leading-relaxed">
                    Get localized farming tips, pest management strategies, and real-time weather updates in Kinyarwanda and English.
                  </p>
                  <div className="flex flex-wrap gap-4">
                    <button 
                      onClick={() => setActiveTab("chat")}
                      className="px-8 py-4 bg-emerald-500 hover:bg-emerald-400 text-white rounded-2xl font-bold transition-all shadow-xl shadow-emerald-900/40 flex items-center gap-2 group"
                    >
                      Start Chatting <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                    </button>
                    <button 
                      onClick={() => setActiveTab("knowledge")}
                      className="px-8 py-4 bg-white/10 hover:bg-white/20 backdrop-blur-md text-white rounded-2xl font-bold transition-all border border-white/10"
                    >
                      Browse Tips
                    </button>
                  </div>
                </motion.div>
              </div>
            </section>

            {/* Quick Actions */}
            <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { label: "Ask Advisor", icon: MessageSquare, tab: "chat", color: "bg-emerald-600 text-white" },
                { label: "Weather", icon: CloudSun, tab: "weather", color: "bg-white text-emerald-600" },
                { label: "Crop Tips", icon: Sprout, tab: "knowledge", color: "bg-white text-emerald-600" },
                { label: "Pest Guide", icon: Info, tab: "knowledge", color: "bg-white text-emerald-600" },
              ].map((action, i) => (
                <button
                  key={i}
                  onClick={() => setActiveTab(action.tab)}
                  className={cn(
                    "p-6 rounded-3xl flex flex-col items-center gap-3 transition-all hover:scale-105 shadow-md",
                    action.color
                  )}
                >
                  <action.icon className="w-6 h-6" />
                  <span className="text-xs font-bold">{action.label}</span>
                </button>
              ))}
            </section>

            {/* Quick Stats/Weather */}
            <section className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              <div className="lg:col-span-2 space-y-8">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
                    <CloudSun className="w-6 h-6 text-emerald-600" /> Weather in {weather?.name || selectedRegion.name}
                  </h3>
                  <button onClick={() => setActiveTab("weather")} className="text-sm font-bold text-emerald-600 hover:underline">Change Region</button>
                </div>
                <WeatherCard data={weather} loading={weatherLoading} error={weatherError} />
                <MarketChart />
              </div>
              
              <div className="bg-white rounded-[32px] p-8 shadow-xl border border-emerald-50 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-6">
                    <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-2xl flex items-center justify-center">
                      <Sprout className="w-6 h-6" />
                    </div>
                    {tipLoading && <Loader2 className="w-4 h-4 text-emerald-600 animate-spin" />}
                  </div>
                  <h3 className="text-xl font-bold text-slate-800 mb-2">Daily Tip</h3>
                  <p className="text-slate-600 text-sm leading-relaxed">
                    {dailyTip}
                  </p>
                </div>
                <button 
                  onClick={() => setActiveTab("knowledge")}
                  className="mt-8 text-emerald-600 font-bold text-sm flex items-center gap-2 group"
                >
                  More Tips <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </button>
              </div>
            </section>

            {/* Features Grid */}
            <section className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {[
                { icon: MessageSquare, title: "AI Chatbot", desc: "Ask questions in Kinyarwanda or English about any crop or pest.", color: "bg-blue-50 text-blue-600" },
                { icon: CloudSun, title: "Weather Alerts", desc: "Get real-time weather updates and farming advice based on the forecast.", color: "bg-amber-50 text-amber-600" },
                { icon: BookOpen, title: "Knowledge Base", desc: "Access a library of localized farming tips and best practices.", color: "bg-purple-50 text-purple-600" },
              ].map((feature, i) => (
                <div key={i} className="bg-white p-8 rounded-[32px] shadow-md border border-slate-50 hover:shadow-xl transition-all duration-300">
                  <div className={cn("w-14 h-14 rounded-2xl flex items-center justify-center mb-6", feature.color)}>
                    <feature.icon className="w-7 h-7" />
                  </div>
                  <h4 className="text-xl font-bold text-slate-800 mb-3">{feature.title}</h4>
                  <p className="text-slate-500 text-sm leading-relaxed">{feature.desc}</p>
                </div>
              ))}
            </section>
            {/* Crop Calendar */}
            <CropCalendar />
            {/* Market Prices */}
            <section className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <div className="bg-white rounded-[40px] p-8 shadow-xl border border-emerald-50">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
                    <TrendingUp className="w-6 h-6 text-emerald-600" /> Market Insights
                  </h3>
                  <button onClick={() => setActiveTab("market")} className="text-sm font-bold text-emerald-600 hover:underline">View All</button>
                </div>
                <p className="text-slate-600 text-sm leading-relaxed mb-6 italic">
                  {marketSummary}
                </p>
                <div className="space-y-4">
                  {MARKET_PRICES.map((item, i) => (
                    <div key={i} className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl">
                      <span className="font-bold text-slate-700">{item.crop}</span>
                      <div className="text-right">
                        <p className="font-black text-emerald-900">{item.price}</p>
                        <p className={cn(
                          "text-[10px] font-bold",
                          item.up === true ? "text-emerald-600" : item.up === false ? "text-red-500" : "text-slate-400"
                        )}>{item.change}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-emerald-600 rounded-[40px] p-8 text-white shadow-xl flex flex-col justify-between">
                <div>
                  <h3 className="text-2xl font-bold mb-4">Need help?</h3>
                  <p className="text-emerald-100/80 text-sm leading-relaxed mb-8">
                    Our AI advisor is available 24/7 to answer your questions about farming in Rwanda.
                  </p>
                </div>
                <button 
                  onClick={() => setActiveTab("chat")}
                  className="w-full py-4 bg-white text-emerald-600 rounded-2xl font-bold hover:bg-emerald-50 transition-all flex items-center justify-center gap-2"
                >
                  <MessageSquare className="w-5 h-5" /> Start Chatting Now
                </button>
              </div>
            </section>
          </div>
        );
    }
  };

  return (
    <Layout 
      activeTab={activeTab} 
      setActiveTab={setActiveTab} 
      userName={user.name} 
      onLogout={handleLogout}
      language={language}
      setLanguage={setLanguage}
    >
      <AnimatePresence mode="wait">
        {renderContent()}
      </AnimatePresence>
      {user && !user.hasCompletedOnboarding && (
        <OnboardingTour 
          onComplete={handleCompleteOnboarding} 
          onTabChange={setActiveTab} 
        />
      )}
    </Layout>
  );
}
