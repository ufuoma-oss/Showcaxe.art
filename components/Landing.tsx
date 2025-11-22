
import React from 'react';
import { ArrowRight, Camera, Sparkles, LayoutGrid, Shirt, Armchair, Languages, FileText, Layers, Palette } from 'lucide-react';
import Logo from './Logo';

interface LandingProps {
  onGetStarted: () => void;
}

const Landing: React.FC<LandingProps> = ({ onGetStarted }) => {
  return (
    <div className="min-h-screen bg-white text-black relative font-sans selection:bg-black selection:text-white">
      
      {/* Structural Grid Background */}
      <div className="fixed inset-0 bg-grid-pattern opacity-30 pointer-events-none" />

      {/* Nav */}
      <nav className="absolute top-0 w-full z-50 bg-white border-b-2 border-black">
        <div className="max-w-[1400px] mx-auto px-6 h-20 flex justify-between items-center">
          <Logo />
          <div className="flex items-center gap-4">
            <button 
                onClick={onGetStarted}
                className="px-4 py-2 md:px-6 md:py-3 text-xs md:text-sm font-black uppercase tracking-widest bg-white text-black border-2 border-black hover:bg-gray-50 hover:shadow-[4px_4px_0px_0px_#000000] transition-all rounded-none"
            >
                Sign In
            </button>
            <button 
                onClick={onGetStarted}
                className="hidden md:block px-8 py-3 text-sm font-black uppercase tracking-wider bg-black text-white hover:bg-gray-900 transition-all rounded-none border-2 border-black hover:shadow-[4px_4px_0px_0px_#000000]"
            >
                Start Photoshoot
            </button>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <main className="relative pt-28 md:pt-48 pb-32 px-6 max-w-[1400px] mx-auto">
        <div className="max-w-6xl mb-32">
          <div className="inline-flex items-center gap-3 px-4 py-2 mb-8 md:mb-10 border-2 border-black rounded-none bg-white shadow-[4px_4px_0px_0px_#FF5733]">
            <span className="text-xs font-black uppercase tracking-widest text-black">THE AI DESIGN STUDIO FOR YOUR BRAND</span>
          </div>
          
          <h1 className="text-5xl sm:text-6xl md:text-[8rem] font-black tracking-tighter mb-8 md:mb-10 leading-[0.9] text-black text-balance uppercase">
            Describe your design.<br/>
            See it transform.
          </h1>
          
          <p className="text-xl md:text-3xl text-black max-w-3xl mb-12 md:mb-16 leading-tight font-bold tracking-tight border-l-8 border-black pl-8">
            Upload your product or write what you want. The AI turns it into clear, beautiful studio photos in seconds.
          </p>
          
          <div className="flex flex-col md:flex-row items-start gap-6">
            <button 
              onClick={onGetStarted}
              className="w-full md:w-auto group flex items-center justify-center gap-4 px-10 md:px-12 py-5 md:py-6 bg-black text-white font-black text-lg md:text-xl hover:bg-gray-900 transition-all rounded-none shadow-[8px_8px_0px_0px_#000000] hover:translate-y-[-2px] hover:shadow-[12px_12px_0px_0px_#000000] border-2 border-black uppercase tracking-wide"
            >
              Start Photoshoot Now
              <ArrowRight className="w-6 h-6 group-hover:translate-x-1 transition-transform" strokeWidth={3} />
            </button>
          </div>
        </div>

        {/* Use Cases Grid - PURE TYPOGRAPHIC STYLE */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 mb-6">
          
          {/* Card 1: Fashion/Wigs */}
          <div className="md:col-span-6 border-2 border-black p-8 md:p-14 rounded-none relative overflow-hidden group bg-white hover:shadow-[12px_12px_0px_0px_#000000] transition-all duration-200 flex flex-col justify-between min-h-[400px]">
            <div>
                <div className="w-16 h-16 border-2 border-black flex items-center justify-center mb-10 rounded-none bg-black text-white">
                    <Shirt className="w-8 h-8" strokeWidth={2.5} />
                </div>
                <h3 className="text-4xl md:text-6xl font-black tracking-tighter mb-8 text-black uppercase leading-none">Fashion,<br/>Wigs & Jewelry</h3>
            </div>
            <p className="text-black text-xl md:text-2xl font-bold leading-tight border-l-4 border-black pl-6">
                Snap your dress, wig, or jewellery. The AI fits it on you, or on an African model perfectly. Ready to Showcaxe.
            </p>
          </div>

          {/* Card 2: Visual Translation (Updated) */}
          <div className="md:col-span-6 border-2 border-black p-8 md:p-14 rounded-none bg-black text-white relative overflow-hidden group hover:shadow-[12px_12px_0px_0px_#000000] transition-all duration-200 flex flex-col justify-between min-h-[400px]">
             <div>
                <div className="w-16 h-16 border-2 border-white flex items-center justify-center mb-10 rounded-none bg-white text-black">
                    <Languages className="w-8 h-8" strokeWidth={2.5} />
                </div>
                <h3 className="text-4xl md:text-6xl font-black tracking-tighter mb-8 uppercase leading-none">Visual<br/>Translate</h3>
             </div>
             <p className="text-white text-xl md:text-2xl font-bold leading-tight border-l-4 border-white pl-6">
                Upload any foreign product poster. The AI turns the text into English and rewrites it in your brand style, while keeping the product visual intact.
             </p>
          </div>

          {/* Card New: Product Photoshoot */}
          <div className="md:col-span-12 border-2 border-black p-8 md:p-14 rounded-none relative overflow-hidden group bg-white hover:shadow-[12px_12px_0px_0px_#000000] transition-all duration-200 flex flex-col justify-between min-h-[350px]">
             <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-8">
                 <div className="max-w-4xl">
                    <div className="w-16 h-16 border-2 border-black flex items-center justify-center mb-8 rounded-none bg-black text-white">
                        <Camera className="w-8 h-8" strokeWidth={2.5} />
                    </div>
                    <h3 className="text-4xl md:text-6xl font-black tracking-tighter mb-6 uppercase leading-none text-black">
                        Product<br/>Photoshoot
                    </h3>
                    <p className="text-black text-xl md:text-2xl font-bold leading-tight border-l-4 border-black pl-6">
                        Upload your product. The AI places it in a professional studio setting. Marble, wood, neon, or nature background.
                    </p>
                 </div>
             </div>
          </div>

          {/* Card 3: Real Estate */}
          <div className="md:col-span-8 border-2 border-black p-8 md:p-14 rounded-none relative overflow-hidden group bg-gray-50 hover:shadow-[12px_12px_0px_0px_#000000] transition-all duration-200 min-h-[400px] flex flex-col justify-between">
            {/* Subtle Grid */}
            <div className="absolute inset-0 bg-[linear-gradient(#00000005_1px,transparent_1px),linear-gradient(90deg,#00000005_1px,transparent_1px)] bg-[size:20px_20px] pointer-events-none" />
            
            <div className="relative z-10">
                <div className="w-16 h-16 border-2 border-black flex items-center justify-center mb-10 rounded-none bg-black text-white">
                    <Armchair className="w-8 h-8" strokeWidth={2.5} />
                </div>
                <h3 className="text-4xl md:text-6xl font-black tracking-tighter mb-8 text-black uppercase leading-none">Furnish Any<br/>Room</h3>
            </div>
            <p className="text-black font-bold text-xl md:text-2xl border-l-4 border-black pl-6 relative z-10 max-w-2xl">
                Snap an empty shop or apartment. Type "Add office chairs and desks." The AI fills the room instantly.
            </p>
          </div>

          {/* Card 4: Marketing */}
          <div className="md:col-span-4 border-2 border-black p-8 md:p-14 rounded-none relative overflow-hidden group bg-white hover:shadow-[12px_12px_0px_0px_#000000] transition-all duration-200 flex flex-col justify-between min-h-[400px]">
            <div>
                <div className="w-16 h-16 border-2 border-black flex items-center justify-center mb-10 rounded-none bg-black text-white">
                    <LayoutGrid className="w-8 h-8" strokeWidth={2.5} />
                </div>
                <h3 className="text-4xl md:text-6xl font-black tracking-tighter mb-8 text-black uppercase leading-none">Instant<br/>Flyers</h3>
            </div>
            <div className="space-y-4">
                 <p className="text-black font-bold text-xl border-l-4 border-black pl-6">
                    Type "Black Friday Sale" and boom. Ready to post.
                </p>
            </div>
          </div>

        </div>

        {/* Brand-Aware Section - Refined Layout */}
        <div className="mb-32 border-2 border-black bg-black text-white relative overflow-hidden rounded-none">
             {/* Abstract Background Pattern */}
             <div className="absolute inset-0 opacity-20" style={{ backgroundImage: 'radial-gradient(circle at 2px 2px, white 1px, transparent 0)' , backgroundSize: '40px 40px' }}></div>
             
             <div className="relative z-10 p-10 md:p-20 grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
                
                {/* Content Side */}
                <div className="flex flex-col items-start text-left">
                    <div className="w-16 h-16 border-2 border-white flex items-center justify-center mb-8 rounded-none bg-white text-black shadow-[4px_4px_0px_0px_#333]">
                        <Palette className="w-8 h-8" strokeWidth={2.5} />
                    </div>
                    
                    <h3 className="text-4xl md:text-6xl font-black tracking-tighter mb-6 uppercase leading-none text-white">
                        Brand-Aware AI
                    </h3>
                    
                    <p className="text-white/90 text-xl md:text-2xl font-bold leading-relaxed mb-8">
                        Upload your logo once. The AI learns your brand colors, fonts, and style. 
                        Every design stays consistent.
                    </p>
                    
                    <div className="flex items-center gap-4 mt-auto">
                        <div className="h-1 w-12 bg-white"></div>
                        <p className="text-white font-black text-sm uppercase tracking-widest">Your brand stays your brand.</p>
                    </div>
                </div>

                 {/* Visual Side - Clean Palette */}
                 <div className="flex items-center justify-center md:justify-end">
                     <div className="bg-white p-6 border-2 border-white/10 shadow-[16px_16px_0px_0px_#333] rotate-2 hover:rotate-0 transition-all duration-500 w-full max-w-sm">
                         <div className="flex justify-between items-center mb-6 border-b-2 border-black pb-4">
                             <span className="text-black font-black uppercase tracking-widest text-xs">Brand Palette</span>
                             <div className="w-3 h-3 bg-black rounded-full"></div>
                         </div>
                         <div className="grid grid-cols-3 gap-4">
                             <div className="space-y-2">
                                 <div className="w-full aspect-square bg-black border-2 border-black"></div>
                                 <p className="text-[10px] font-black text-black uppercase text-center">Dark</p>
                             </div>
                             <div className="space-y-2">
                                 <div className="w-full aspect-square bg-[#FF5733] border-2 border-black"></div>
                                 <p className="text-[10px] font-black text-black uppercase text-center">Accent</p>
                             </div>
                             <div className="space-y-2">
                                 <div className="w-full aspect-square bg-gray-200 border-2 border-black"></div>
                                 <p className="text-[10px] font-black text-black uppercase text-center">Light</p>
                             </div>
                         </div>
                     </div>
                 </div>
             </div>
        </div>

        {/* Footer with CTA */}
        <footer className="border-t-4 border-black pt-16 pb-12 flex flex-col md:flex-row justify-between items-center gap-10">
            <div className="text-center md:text-left">
                <Logo className="mb-3 justify-center md:justify-start" />
                <p className="text-black font-bold text-xs uppercase tracking-widest">Made for Africa</p>
            </div>
            
            <button 
                onClick={onGetStarted}
                className="group flex items-center gap-4 px-10 py-5 bg-black text-white font-black text-xl uppercase tracking-widest hover:bg-gray-900 transition-all border-2 border-black shadow-[8px_8px_0px_0px_#000000] hover:shadow-[12px_12px_0px_0px_#000000] hover:translate-y-[-2px]"
            >
                Try for Free
                <ArrowRight className="w-6 h-6 group-hover:translate-x-1 transition-transform" strokeWidth={3} />
            </button>
        </footer>

      </main>
    </div>
  );
};

export default Landing;
