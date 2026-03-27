import React, { useState } from "react";
import { LogIn, Leaf, Loader2 } from "lucide-react";
import { motion } from "motion/react";
import { auth, db, handleFirestoreError, OperationType } from "../firebase";
import { GoogleAuthProvider, signInWithPopup } from "firebase/auth";
import { doc, getDoc, setDoc, serverTimestamp } from "firebase/firestore";

interface AuthProps {
  onLogin: (user: { name: string; role: string; uid: string; email: string }) => void;
}

export function Auth({ onLogin }: AuthProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGoogleLogin = async () => {
    setLoading(true);
    setError(null);
    const provider = new GoogleAuthProvider();
    try {
      const result = await signInWithPopup(auth, provider);
      const user = result.user;

      if (user) {
        // Check if user document exists in Firestore
        const userDocRef = doc(db, "users", user.uid);
        let userDoc;
        try {
          userDoc = await getDoc(userDocRef);
        } catch (err) {
          handleFirestoreError(err, OperationType.GET, `users/${user.uid}`);
        }

        let userData;
        if (!userDoc?.exists()) {
          // Create new user profile
          userData = {
            uid: user.uid,
            name: user.displayName || "Farmer",
            email: user.email || "",
            role: "farmer", // Default role
            hasCompletedOnboarding: false,
            createdAt: serverTimestamp(),
          };
          try {
            await setDoc(userDocRef, userData);
          } catch (err) {
            handleFirestoreError(err, OperationType.CREATE, `users/${user.uid}`);
          }
        } else {
          userData = userDoc.data();
        }

        onLogin({
          uid: user.uid,
          name: userData?.name || user.displayName || "Farmer",
          role: userData?.role || "farmer",
          email: user.email || "",
        });
      }
    } catch (err: any) {
      console.error("Login Error:", err);
      if (err.code === "auth/popup-blocked") {
        setError("Login popup was blocked by your browser. Please allow popups for this site and try again.");
      } else {
        setError(err.message || "An error occurred during login.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-emerald-900 flex items-center justify-center p-6 relative overflow-hidden">
      {/* Background Decoration */}
      <motion.div 
        initial={{ opacity: 0, scale: 0.5 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 1.5, repeat: Infinity, repeatType: "reverse" }}
        className="absolute top-0 right-0 w-96 h-96 bg-emerald-500/20 blur-[120px] rounded-full -translate-y-1/2 translate-x-1/2"
      />
      <motion.div 
        initial={{ opacity: 0, scale: 0.5 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 2, repeat: Infinity, repeatType: "reverse" }}
        className="absolute bottom-0 left-0 w-96 h-96 bg-emerald-500/20 blur-[120px] rounded-full translate-y-1/2 -translate-x-1/2"
      />
      
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md bg-white rounded-[40px] p-8 md:p-12 shadow-2xl relative z-10"
      >
        <div className="flex flex-col items-center text-center mb-10">
          <div className="w-16 h-16 bg-emerald-600 rounded-2xl flex items-center justify-center shadow-xl shadow-emerald-200 mb-6">
            <Leaf className="w-8 h-8 text-white" />
          </div>
          <h2 className="text-3xl font-black text-emerald-900 mb-2 tracking-tight">Murakaza Neza</h2>
          <p className="text-emerald-600/60 font-medium">Smart Advisor</p>
        </div>

        <div className="space-y-6">
          {error && (
            <div className="p-4 bg-red-50 border border-red-100 text-red-600 text-sm rounded-2xl text-center">
              {error}
            </div>
          )}

          <button
            onClick={handleGoogleLogin}
            disabled={loading}
            className="w-full py-4 bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-400 text-white rounded-2xl font-bold transition-all flex items-center justify-center gap-3 shadow-lg shadow-emerald-200"
          >
            {loading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <>
                <LogIn className="w-5 h-5" /> Sign in with Google
              </>
            )}
          </button>

          <div className="relative py-4">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-slate-100"></div>
            </div>
            <div className="relative flex justify-center text-xs uppercase tracking-widest font-bold">
              <span className="bg-white px-4 text-slate-400">Secure Access</span>
            </div>
          </div>

          <p className="text-center text-xs text-slate-400 leading-relaxed px-4">
            By continuing, you agree to our <span className="text-emerald-600 hover:underline cursor-pointer">Terms of Service</span>
          </p>
        </div>
      </motion.div>
    </div>
  );
}
