
import React, { useState } from 'react';
import { ArrowRight, LayoutGrid } from 'lucide-react';
import { BrandProfile } from '../types';
import Logo from './Logo';

interface OnboardingChatProps {
  onComplete: (profile: BrandProfile) => void;
}

const OnboardingChat: React.FC<OnboardingChatProps> = ({ onComplete }) => {
  const [isLoading, setIsLoading] = useState(false);

  const handleSignIn = () => {
    setIsLoading(true);
    // Simulate auth delay
    setTimeout(() => {
      onComplete({
        name: 'My Brand',
        industry: 'General',
        tone: 'Professional',
        description: 'Brand Store'
      });
    }, 800);
  };

  return (
    <div className="min-h-screen bg-white text-black font-sans selection:bg-black selection:text-white flex flex-col items-center justify-center p-6 relative">
      
      {/* Background Pattern */}
      <div className="absolute inset-0 bg-grid-pattern opacity-30 pointer-events-none" />

      <div className="w-full max-w-lg bg-white border-4 border-black p-8 md:p-12 shadow-[12px_12px_0px_0px_#000] animate-in fade-in zoom-in-95 duration-500">
        
        <div className="flex justify-center mb-10">
            <Logo size="xl" showText={false} />
        </div>

        <h1 className="text-4xl md:text-5xl font-black tracking-tighter uppercase mb-4 text-center leading-none">
            Welcome Back.
        </h1>
        
        <p className="text-xl font-bold text-center text-gray-500 mb-12">
            Sign in to your Studio.
        </p>
        
        <div className="space-y-4">
             <button 
                onClick={handleSignIn}
                disabled={isLoading}
                className="w-full py-5 bg-black text-white text-xl font-black uppercase tracking-widest border-4 border-black hover:bg-gray-900 hover:translate-y-[-2px] hover:shadow-[6px_6px_0px_0px_#000] transition-all flex items-center justify-center gap-3 disabled:opacity-70 disabled:cursor-not-allowed"
            >
                {isLoading ? 'Signing In...' : 'Sign In with Google'}
                {!isLoading && <ArrowRight className="w-6 h-6" strokeWidth={3} />}
            </button>
            
            <button 
                disabled
                className="w-full py-5 bg-white text-black text-xl font-black uppercase tracking-widest border-4 border-black opacity-50 cursor-not-allowed flex items-center justify-center gap-3"
            >
                Sign In with Email
            </button>
        </div>

        <div className="mt-10 text-center">
            <p className="text-xs font-bold uppercase tracking-widest text-gray-400">
                By clicking continue, you agree to our Terms of Service.
            </p>
        </div>

      </div>
    </div>
  );
};

export default OnboardingChat;
