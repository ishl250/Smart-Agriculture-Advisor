import React from "react";
import { Leaf, Menu, Bell, User, Search, Home, BookOpen, MessageSquare, CloudSun, LogOut, TrendingUp } from "lucide-react";
import { cn } from "../lib/utils";

interface LayoutProps {
  children: React.ReactNode;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  userName?: string;
  onLogout?: () => void;
  language: "kinyarwanda" | "english";
  setLanguage: (lang: "kinyarwanda" | "english") => void;
}

export function Layout({ children, activeTab, setActiveTab, userName, onLogout, language, setLanguage }: LayoutProps) {
  const navItems = [
    { id: "home", icon: Home, label: "Home" },
    { id: "chat", icon: MessageSquare, label: "Advisor" },
    { id: "weather", icon: CloudSun, label: "Weather" },
    { id: "market", icon: TrendingUp, label: "Market" },
    { id: "knowledge", icon: BookOpen, label: "Knowledge" },
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col md:flex-row">
      {/* Sidebar (Desktop) */}
      <aside className="hidden md:flex flex-col w-64 bg-white border-r border-emerald-100 p-6 shadow-sm">
        <div className="flex items-center gap-3 mb-12">
          <div className="w-10 h-10 bg-emerald-600 rounded-xl flex items-center justify-center shadow-lg shadow-emerald-200">
            <Leaf className="w-6 h-6 text-white" />
          </div>
          <h1 className="text-xl font-black text-emerald-900 tracking-tight">Smart Advisor</h1>
        </div>

        <nav className="flex-1 space-y-2">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={cn(
                "w-full flex items-center gap-3 px-4 py-3 rounded-2xl transition-all duration-300 group",
                activeTab === item.id 
                  ? "bg-emerald-600 text-white shadow-lg shadow-emerald-200" 
                  : "text-slate-500 hover:bg-emerald-50 hover:text-emerald-600"
              )}
            >
              <item.icon className={cn("w-5 h-5", activeTab === item.id ? "text-white" : "text-slate-400 group-hover:text-emerald-600")} />
              <span className="font-bold text-sm">{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="mt-auto pt-6 border-t border-emerald-50">
          <div className="flex items-center gap-3 p-3 bg-emerald-50 rounded-2xl">
            <div className="w-10 h-10 bg-emerald-200 rounded-full flex items-center justify-center">
              <User className="w-5 h-5 text-emerald-700" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-bold text-emerald-900 truncate">{userName || "Jean Claude"}</p>
              <p className="text-[10px] text-emerald-600 font-medium">Farmer Profile</p>
            </div>
            <button 
              onClick={onLogout}
              className="p-2 text-emerald-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-h-screen overflow-hidden">
        {/* Header */}
        <header className="bg-white/80 backdrop-blur-md border-b border-emerald-50 p-4 sticky top-0 z-10 flex items-center justify-between">
          <div className="flex items-center gap-3 md:hidden">
            <div className="w-8 h-8 bg-emerald-600 rounded-lg flex items-center justify-center">
              <Leaf className="w-5 h-5 text-white" />
            </div>
            <h1 className="text-lg font-black text-emerald-900">Smart Advisor</h1>
          </div>
          
          <div className="hidden md:flex items-center bg-slate-100 rounded-2xl px-4 py-2 w-96">
            <Search className="w-4 h-4 text-slate-400 mr-2" />
            <input 
              placeholder="Search for crops, pests, or weather..." 
              className="bg-transparent border-none focus:ring-0 text-sm w-full placeholder:text-slate-400"
            />
          </div>

          <div className="flex items-center gap-4">
            <div className="flex bg-slate-100 rounded-xl p-1">
              <button 
                onClick={() => setLanguage("kinyarwanda")}
                className={cn(
                  "px-3 py-1.5 text-xs font-bold rounded-lg transition-all",
                  language === "kinyarwanda" ? "bg-white text-emerald-600 shadow-sm" : "text-slate-500 hover:text-emerald-600"
                )}
              >
                RW
              </button>
              <button 
                onClick={() => setLanguage("english")}
                className={cn(
                  "px-3 py-1.5 text-xs font-bold rounded-lg transition-all",
                  language === "english" ? "bg-white text-emerald-600 shadow-sm" : "text-slate-500 hover:text-emerald-600"
                )}
              >
                EN
              </button>
            </div>
            <button className="p-2 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-xl transition-all relative">
              <Bell className="w-5 h-5" />
              <span className="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full border-2 border-white"></span>
            </button>
          </div>
        </header>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto p-4 md:p-8 max-w-7xl mx-auto w-full">
          {children}
          
          <footer className="mt-20 pt-8 border-t border-emerald-50 text-center pb-12">
            <div className="flex items-center justify-center gap-2 mb-4">
              <Leaf className="w-5 h-5 text-emerald-600" />
              <span className="font-black text-emerald-900">Smart Advisor</span>
            </div>
            <p className="text-xs text-slate-400 font-medium">
              © 2026 Smart Advisor Rwanda. All rights reserved. <br />
              Supporting the future of agriculture in Rwanda.
            </p>
          </footer>
        </div>

        {/* Mobile Nav */}
        <nav className="md:hidden bg-white border-t border-emerald-50 p-2 flex justify-around items-center sticky bottom-0 z-10">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={cn(
                "flex flex-col items-center gap-1 p-2 rounded-xl transition-all",
                activeTab === item.id ? "text-emerald-600 bg-emerald-50" : "text-slate-400"
              )}
            >
              <item.icon className="w-5 h-5" />
              <span className="text-[10px] font-bold">{item.label}</span>
            </button>
          ))}
        </nav>
      </main>
    </div>
  );
}
