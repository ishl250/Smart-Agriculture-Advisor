import React, { useState, useRef, useEffect } from "react";
import { Send, Mic, MicOff, Volume2, VolumeX, User, Bot, Loader2, Sprout, Info, X, Image as ImageIcon, Trash2 } from "lucide-react";
import ReactMarkdown from "react-markdown";
import { Message, WeatherData } from "../types";
import { cn } from "../lib/utils";
import { motion, AnimatePresence } from "motion/react";
import { detectCrop, CROP_TIPS } from "../lib/cropData";

interface ChatWindowProps {
  messages: Message[];
  onSendMessage: (text: string, image?: { data: string; mimeType: string }) => void;
  loading: boolean;
  isStreaming?: boolean;
  onStopGeneration?: () => void;
  streamingMessage?: string;
  weather?: WeatherData | null;
  language: "kinyarwanda" | "english";
  setLanguage: (lang: "kinyarwanda" | "english") => void;
}

export function ChatWindow({ 
  messages, 
  onSendMessage, 
  loading, 
  isStreaming, 
  onStopGeneration, 
  streamingMessage, 
  weather,
  language,
  setLanguage
}: ChatWindowProps) {
  const [input, setInput] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [showCropTips, setShowCropTips] = useState(true);
  const [selectedImage, setSelectedImage] = useState<{ data: string; mimeType: string } | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const isMobile = window.innerWidth <= 640;

  const lastMessage = messages[messages.length - 1]?.text || "";
  const detectedCropKey = detectCrop(input) || detectCrop(lastMessage);
  const cropTips = detectedCropKey ? CROP_TIPS[detectedCropKey] : null;

  useEffect(() => {
    if (detectedCropKey) {
      setShowCropTips(true);
    }
  }, [detectedCropKey]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, loading, streamingMessage]);

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    if ((input.trim() || selectedImage) && !loading) {
      onSendMessage(input, selectedImage || undefined);
      setInput("");
      setSelectedImage(null);
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = (reader.result as string).split(",")[1];
        setSelectedImage({
          data: base64String,
          mimeType: file.type,
        });
      };
      reader.readAsDataURL(file);
    }
  };

  const toggleSpeech = () => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
    } else {
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (SpeechRecognition) {
        recognitionRef.current = new SpeechRecognition();
        recognitionRef.current.continuous = false;
        recognitionRef.current.interimResults = false;
        recognitionRef.current.lang = "rw-RW"; // Kinyarwanda or "en-US"

        recognitionRef.current.onstart = () => setIsListening(true);
        recognitionRef.current.onresult = (event: any) => {
          const transcript = event.results[0][0].transcript;
          setInput(transcript);
          setIsListening(false);
        };
        recognitionRef.current.onerror = () => setIsListening(false);
        recognitionRef.current.onend = () => setIsListening(false);
        recognitionRef.current.start();
      } else {
        alert("Speech recognition is not supported in your browser.");
      }
    }
  };

  const speak = (text: string) => {
    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    } else {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);
      setIsSpeaking(true);
      window.speechSynthesis.speak(utterance);
    }
  };

  return (
    <div className="flex flex-col h-[600px] md:h-[700px] max-h-[85vh] bg-white rounded-3xl shadow-2xl border border-emerald-100 overflow-hidden">
      {/* Header */}
      <div className="bg-emerald-600 p-4 flex items-center justify-between text-white shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center backdrop-blur-md">
            <Bot className="w-6 h-6" />
          </div>
          <div>
            <h3 className="font-bold text-base md:text-lg">Smart Advisor</h3>
            <p className="text-[10px] md:text-xs text-emerald-100 opacity-80">
              {weather ? `${weather.name}: ${Math.round(weather.main?.temp || 0)}°C` : "Online | Rwanda Farming AI"}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex bg-emerald-700/50 rounded-lg p-1 mr-2">
            <button 
              onClick={() => setLanguage("kinyarwanda")}
              className={cn(
                "px-2 py-1 text-[10px] font-bold rounded transition-all",
                language === "kinyarwanda" ? "bg-white text-emerald-700 shadow-sm" : "text-emerald-100 hover:text-white"
              )}
            >
              RW
            </button>
            <button 
              onClick={() => setLanguage("english")}
              className={cn(
                "px-2 py-1 text-[10px] font-bold rounded transition-all",
                language === "english" ? "bg-white text-emerald-700 shadow-sm" : "text-emerald-100 hover:text-white"
              )}
            >
              EN
            </button>
          </div>
          <button 
            onClick={() => speak(messages[messages.length - 1]?.text || "")}
            className={cn("p-2 rounded-full hover:bg-white/10 transition-colors", isSpeaking && "bg-white/20 text-emerald-200")}
          >
            {isSpeaking ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50/50 relative">
        <AnimatePresence>
          {cropTips && showCropTips && (
            <motion.div 
              initial={{ opacity: 0, y: 20, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="sticky top-0 z-20 mb-4"
            >
              <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 shadow-lg backdrop-blur-md">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 bg-emerald-600 text-white rounded-xl flex items-center justify-center">
                      <Sprout className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-emerald-900">{cropTips.name} Quick Tips</h4>
                      <p className="text-[10px] text-emerald-600 font-medium italic">{cropTips.kinyarwandaName}</p>
                    </div>
                  </div>
                  <button 
                    onClick={() => setShowCropTips(false)}
                    className="p-1 hover:bg-emerald-100 rounded-lg transition-colors text-emerald-400"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                
                <div className="space-y-2">
                  {cropTips.tips.map((tip, i) => (
                    <div key={i} className="flex items-start gap-2 text-xs text-emerald-800">
                      <div className="w-1.5 h-1.5 bg-emerald-400 rounded-full mt-1.5 flex-shrink-0"></div>
                      <p>{tip}</p>
                    </div>
                  ))}
                </div>

                <div className="mt-3 pt-3 border-t border-emerald-100 flex items-center gap-2">
                  <Info className="w-3 h-3 text-emerald-600" />
                  <p className="text-[10px] font-bold text-emerald-700">
                    Common Pests: {cropTips.pests.join(", ")}
                  </p>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence initial={false}>
          {messages.map((msg) => (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, y: 10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              className={cn(
                "flex w-full max-w-[85%]",
                msg.role === "user" ? "ml-auto flex-row-reverse" : "mr-auto"
              )}
            >
              <div className={cn(
                "flex flex-col",
                msg.role === "user" ? "items-end" : "items-start"
              )}>
                <div className={cn(
                  "px-4 py-3 rounded-2xl text-sm shadow-sm",
                  msg.role === "user" 
                    ? "bg-emerald-600 text-white rounded-tr-none" 
                    : "bg-white text-slate-800 rounded-tl-none border border-emerald-50"
                )}>
                  {msg.image && (
                    <div className="mb-2 rounded-lg overflow-hidden border border-white/20">
                      <img 
                        src={`data:${msg.image.mimeType};base64,${msg.image.data}`} 
                        alt="Uploaded pest" 
                        className="max-w-full h-auto max-h-48 object-cover"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                  )}
                  <div className="prose prose-sm prose-emerald max-w-none">
                    <ReactMarkdown>{msg.text}</ReactMarkdown>
                  </div>
                </div>
                <span className="text-[10px] text-slate-400 mt-1 px-1">
                  {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            </motion.div>
          ))}
          {streamingMessage && (
            <motion.div
              initial={{ opacity: 0, y: 10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              className="flex w-full max-w-[85%] mr-auto"
            >
              <div className="flex flex-col items-start">
                <div className="px-4 py-3 rounded-2xl text-sm shadow-sm bg-white text-slate-800 rounded-tl-none border border-emerald-50">
                  <div className="prose prose-sm prose-emerald max-w-none">
                    <ReactMarkdown>{streamingMessage}</ReactMarkdown>
                  </div>
                </div>
                <span className="text-[10px] text-slate-400 mt-1 px-1 italic flex items-center gap-1">
                  <span className="w-1 h-1 bg-slate-400 rounded-full animate-pulse"></span>
                  <span className="w-1 h-1 bg-slate-400 rounded-full animate-pulse delay-75"></span>
                  <span className="w-1 h-1 bg-slate-400 rounded-full animate-pulse delay-150"></span>
                  Advisor is typing...
                </span>
              </div>
            </motion.div>
          )}
          {loading && !streamingMessage && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex mr-auto"
            >
              <div className="bg-white px-4 py-3 rounded-2xl rounded-tl-none border border-emerald-50 shadow-sm flex items-center gap-2">
                <div className="flex gap-1">
                  <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-bounce"></span>
                  <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-bounce delay-75"></span>
                  <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-bounce delay-150"></span>
                </div>
                <span className="text-xs text-slate-500 font-medium italic">Smart Advisor is thinking...</span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Input */}
      <div className="bg-white border-t border-emerald-50 p-4 space-y-4 relative">
        <AnimatePresence>
          {selectedImage && (
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="relative w-20 h-20 rounded-xl overflow-hidden border-2 border-emerald-500 shadow-lg"
            >
              <img 
                src={`data:${selectedImage.mimeType};base64,${selectedImage.data}`} 
                alt="Preview" 
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
              <button 
                onClick={() => setSelectedImage(null)}
                className="absolute top-1 right-1 p-1 bg-red-500 text-white rounded-full hover:bg-red-600 transition-colors"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {isMobile && !selectedImage && (
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="absolute -top-16 right-4 p-4 bg-emerald-600 text-white rounded-full shadow-xl hover:bg-emerald-700 transition-all active:scale-95 z-30"
            title="Upload pest image"
          >
            <ImageIcon className="w-6 h-6" />
          </button>
        )}

        <form onSubmit={handleSubmit} className="flex gap-2 items-center">
          <input 
            type="file" 
            ref={fileInputRef} 
            onChange={handleImageUpload} 
            accept="image/*" 
            className="hidden" 
          />
          {!isMobile && (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="p-3 bg-slate-50 text-slate-600 rounded-2xl hover:bg-slate-100 transition-all"
              title="Upload pest image"
            >
              <ImageIcon className="w-5 h-5" />
            </button>
          )}
          <button
            type="button"
            onClick={toggleSpeech}
            className={cn(
              "p-3 rounded-2xl transition-all duration-300",
              isListening ? "bg-red-500 text-white animate-pulse" : "bg-emerald-50 text-emerald-600 hover:bg-emerald-100"
            )}
          >
            {isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
          </button>
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={language === "kinyarwanda" ? "Andika hano..." : "Type here..."}
            className="flex-1 bg-slate-50 border-none focus:ring-2 focus:ring-emerald-500 rounded-2xl px-4 py-3 text-sm md:text-base placeholder:text-slate-400 transition-all"
            disabled={loading && !isStreaming}
          />
          {isStreaming ? (
            <button
              type="button"
              onClick={onStopGeneration}
              className="p-3 bg-red-500 text-white rounded-2xl hover:bg-red-600 transition-all shadow-lg shadow-red-200"
              title="Stop generation"
            >
              <X className="w-5 h-5" />
            </button>
          ) : (
            <button
              type="submit"
              disabled={(!input.trim() && !selectedImage) || loading}
              className="p-3 bg-emerald-600 text-white rounded-2xl hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg shadow-emerald-200"
            >
              <Send className="w-5 h-5" />
            </button>
          )}
        </form>
      </div>
    </div>
  );
}
