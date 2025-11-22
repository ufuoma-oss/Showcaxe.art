
import React, { useState, useRef, useEffect } from 'react';
import { 
  ArrowUp, Plus, X, Loader2,
  Camera, LayoutGrid,
  Armchair, Languages, Wand2,
  History, MessageSquarePlus, User, Coins, CreditCard, LogOut,
  MoreVertical, Trash2, Check, AlertTriangle, Zap, Info, Shirt,
  Download, Share2, Paperclip
} from 'lucide-react';
import { BrandProfile, ChatMessage, MessageRole, ImageAspectRatio, ImageResolution, MediaType } from '../types';
import { fileToGenerativePart, generateProductImage, editProductImage, sendChatMessage } from '../services/geminiService';
import Logo from './Logo';

interface ChatInterfaceProps {
  brand: BrandProfile;
  onSignOut: () => void;
}

interface ChatSession {
    id: string;
    title: string;
    date: number;
    messages: ChatMessage[];
}

type PlanType = 'starter' | 'pro';

const COST_IMAGE_GEN = 20;
const COST_CHAT = 1;

const ChatInterface: React.FC<ChatInterfaceProps> = ({ brand, onSignOut }) => {
  // State
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<{ file: File; preview: string; type: 'image' }[]>([]);
  
  // Preview State
  const [previewImage, setPreviewImage] = useState<string | null>(null);

  // Economy State - Persisted
  const [credits, setCredits] = useState(() => {
      try {
          const saved = localStorage.getItem('showcaxe_credits');
          return saved ? parseInt(saved, 10) : 50;
      } catch { return 50; }
  });
  
  const [plan, setPlan] = useState<PlanType>(() => {
      try {
          const saved = localStorage.getItem('showcaxe_plan');
          return (saved === 'pro') ? 'pro' : 'starter';
      } catch { return 'starter'; }
  });
  
  // processingId handles specific button loading states (e.g. 'topup-5000', 'upgrade-plan')
  const [processingId, setProcessingId] = useState<string | null>(null);
  
  const [notification, setNotification] = useState<{message: string, type: 'success' | 'error' | 'info'} | null>(null);

  // Menu States
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [activeModal, setActiveModal] = useState<'none' | 'account' | 'billing' | 'refill'>('none');
  
  // Account Actions State
  const [deleteConfirm, setDeleteConfirm] = useState(false);

  // History State - Persisted
  const [sessions, setSessions] = useState<ChatSession[]>(() => {
      try {
          const saved = localStorage.getItem('showcaxe_sessions');
          return saved ? JSON.parse(saved) : [];
      } catch { return []; }
  });
  const [activeSessionId, setActiveSessionId] = useState<string>(Date.now().toString());
  const [historyMenuOpenId, setHistoryMenuOpenId] = useState<string | null>(null);

  // Refs
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const historyModalRef = useRef<HTMLDivElement>(null);

  // Persistence Effects
  useEffect(() => {
      try {
        localStorage.setItem('showcaxe_credits', credits.toString());
      } catch (e) {
        console.error("Failed to save credits:", e);
      }
  }, [credits]);

  useEffect(() => {
      try {
        localStorage.setItem('showcaxe_plan', plan);
      } catch (e) {
        console.error("Failed to save plan:", e);
      }
  }, [plan]);

  useEffect(() => {
      try {
          localStorage.setItem('showcaxe_sessions', JSON.stringify(sessions));
      } catch (error: any) {
          // Handle QuotaExceededError gracefully
          if (
            error.name === 'QuotaExceededError' || 
            error.code === 22 || 
            error.name === 'NS_ERROR_DOM_QUOTA_REACHED'
          ) {
             console.warn("Local storage quota exceeded. Attempting to trim history...");
             
             // Strategy: Keep only the most recent 5 sessions to free up space
             const keepCount = 5;
             if (sessions.length > keepCount) {
                 const trimmedSessions = sessions.slice(0, keepCount);
                 try {
                     localStorage.setItem('showcaxe_sessions', JSON.stringify(trimmedSessions));
                     // We don't update state here to avoid UI flicker, but next load will be truncated
                 } catch (innerError) {
                     console.error("Unable to save sessions even after trimming.", innerError);
                 }
             } else {
                 console.error("Session data too large for localStorage (images might be too big).");
             }
          } else {
              console.error("Error saving sessions to localStorage:", error);
          }
      }
  }, [sessions]);

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, isLoading]);

  // Auto-expand textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 100)}px`;
    }
  }, [input]);

  // Close menus on click outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      const target = event.target as Element;

      if (menuRef.current && !menuRef.current.contains(target as Node)) {
        setIsMenuOpen(false);
      }
      
      // History Menu Logic: Only close if click is NOT on the trigger AND NOT inside the dropdown
      // This fixes the bug where clicking 'delete' (inside dropdown) would close the menu before the click handler fired
      const isTrigger = target.closest('.history-menu-trigger');
      const isDropdown = target.closest('.history-menu-dropdown');

      if (!isTrigger && !isDropdown) {
          setHistoryMenuOpenId(null);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // Auto-Save Logic
  useEffect(() => {
      if (messages.length > 0) {
          setSessions(prev => {
              const existingIdx = prev.findIndex(s => s.id === activeSessionId);
              const firstUserMsg = messages.find(m => m.role === MessageRole.USER);
              const autoTitle = firstUserMsg 
                ? (firstUserMsg.text.slice(0, 30) + (firstUserMsg.text.length > 30 ? '...' : '')) 
                : "New Design";

              if (existingIdx >= 0) {
                  const updated = [...prev];
                  updated[existingIdx] = { 
                      ...updated[existingIdx], 
                      messages,
                      title: updated[existingIdx].title === "New Conversation" ? autoTitle : updated[existingIdx].title
                  };
                  return updated;
              } else {
                  return [{
                      id: activeSessionId,
                      title: autoTitle,
                      date: Date.now(),
                      messages
                  }, ...prev];
              }
          });
      }
  }, [messages, activeSessionId]);

  // Toast Notification Helper
  const showNotification = (message: string, type: 'success' | 'error' | 'info') => {
      setNotification({ message, type });
      setTimeout(() => setNotification(null), 3000);
  };

  // Helper Actions for Images
  const handleDownload = async (url: string) => {
      try {
          // Convert base64/URL to blob for reliable download
          let downloadUrl = url;
          let shouldRevoke = false;

          if (url.startsWith('data:')) {
              const response = await fetch(url);
              const blob = await response.blob();
              downloadUrl = URL.createObjectURL(blob);
              shouldRevoke = true;
          }

          const link = document.createElement('a');
          link.href = downloadUrl;
          link.download = `showcaxe-${Date.now()}.png`;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);

          if (shouldRevoke) {
              URL.revokeObjectURL(downloadUrl);
          }
      } catch (e) {
          console.error("Download failed:", e);
          // Fallback to simple anchor click
          const link = document.createElement('a');
          link.href = url;
          link.download = `showcaxe-${Date.now()}.png`;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
      }
  };

  const handleShare = async (url: string) => {
      if (navigator.share) {
          try {
              const response = await fetch(url);
              const blob = await response.blob();
              const file = new File([blob], 'showcaxe-design.png', { type: blob.type });
              
              const shareData = {
                  files: [file],
                  title: 'Showcaxe Design',
                  text: 'Created with Showcaxe AI Studio.'
              };

              if (navigator.canShare && navigator.canShare(shareData)) {
                  await navigator.share(shareData);
              } else {
                 // Fallback
                 await navigator.share({
                      title: 'Showcaxe Design',
                      text: 'Created with Showcaxe AI Studio.',
                      url: window.location.href
                 });
              }
          } catch (err: any) {
              // Ignore AbortError or specific cancellation messages
              const errorMsg = (typeof err === 'string' ? err : err.message || '').toLowerCase();
              const isAbort = errorMsg.includes('abort') || 
                             errorMsg.includes('cancel') ||
                             errorMsg.includes('close') ||
                             errorMsg.includes('ignore') ||
                             errorMsg.includes('share failed');
              
              if (!isAbort) {
                  console.error('Share failed:', err);
              }
          }
      } else {
          showNotification('Sharing not supported on this device.', 'info');
      }
  };

  // ACTIONS
  const handleNewChat = () => {
      const newId = Date.now().toString();
      setActiveSessionId(newId);
      setMessages([]);
      setInput('');
      setSelectedFiles([]);
      setIsHistoryOpen(false);
  };

  const handleLoadSession = (session: ChatSession) => {
      setActiveSessionId(session.id);
      setMessages(session.messages);
      setIsHistoryOpen(false);
  };

  const handleDeleteSession = (e: React.MouseEvent, sessionId: string) => {
      e.preventDefault();
      e.stopPropagation();
      
      // Close menu immediately
      setHistoryMenuOpenId(null);
      
      // Update sessions state
      setSessions(prev => {
          const newSessions = prev.filter(s => s.id !== sessionId);
          return newSessions;
      });
      
      // If we deleted the current active session, start a new one
      if (activeSessionId === sessionId) {
          handleNewChat();
      }
  };

  const handleSignOutClick = () => {
      // Clear persisted data on sign out? Optional.
      // localStorage.removeItem('showcaxe_sessions'); 
      // Keeping it allows users to "log back in" and see history in this demo environment.
      onSignOut();
  };

  const handleDeleteAccount = () => {
      if (!deleteConfirm) {
          setDeleteConfirm(true);
          return;
      }
      setProcessingId('delete-account');
      setTimeout(() => {
          setProcessingId(null);
          localStorage.clear(); // Clear all data
          onSignOut();
      }, 1500);
  };

  // ECONOMY ACTIONS
  const handleTopUp = (amount: number, price: string, tierId: string) => {
      if (plan !== 'pro') {
          showNotification("Must be on Pro Plan to top up credits.", 'error');
          return;
      }
      setProcessingId(tierId);
      // Simulate Paystack/Stripe flow
      setTimeout(() => {
          setCredits(prev => prev + amount);
          setProcessingId(null);
          setActiveModal('none');
          showNotification(`Successfully added ${amount} credits!`, 'success');
      }, 2000);
  };

  const handleUpgradePlan = () => {
      setProcessingId('upgrade-plan');
      setTimeout(() => {
          setPlan('pro');
          setCredits(prev => prev + 1500); // Instant bonus or monthly allowance
          setProcessingId(null);
          setActiveModal('none');
          showNotification('Welcome to Pro! 1,500 credits added.', 'success');
      }, 2000);
  };

  const handleCancelPlan = () => {
      setProcessingId('cancel-plan');
      setTimeout(() => {
          setPlan('starter');
          setProcessingId(null);
          setActiveModal('none');
          showNotification('Plan downgraded to Starter.', 'info');
      }, 1500);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      // Cast to any or File explicitly to avoid 'unknown' type errors in certain TS configs
      const newFiles = Array.from(e.target.files)
        .filter((file: any) => file.type.startsWith('image/'))
        .map((file: any) => ({
          file: file as File,
          preview: URL.createObjectURL(file),
          type: 'image' as const
        }));
      
      setSelectedFiles(prev => [...prev, ...newFiles]);
    }
    // Reset input so same file can be selected again if needed
    if (fileInputRef.current) {
        fileInputRef.current.value = '';
    }
  };

  const removeFile = (index: number) => {
      setSelectedFiles(prev => prev.filter((_, i) => i !== index));
  };

  // Check for Paid API Key (Required for Gemini 3.0)
  const ensureApiKey = async () => {
    // Using 'as any' to bypass type checking since window.aistudio is defined globally elsewhere
    const aistudio = (window as any).aistudio;
    if (aistudio && aistudio.hasSelectedApiKey) {
      const hasKey = await aistudio.hasSelectedApiKey();
      if (!hasKey && aistudio.openSelectKey) {
        await aistudio.openSelectKey();
      }
    }
  };

  // SMART INTENT DETECTION
  const detectIntent = (text: string, hasImage: boolean, hasHistoryImage: boolean) => {
    const lower = text.toLowerCase();
    
    // Visual Translation
    if (hasImage && (lower.includes('translate') || lower.includes('convert') || lower.includes('language') || lower.includes('rewrite'))) {
        return 'generate';
    }

    // Explicit Text Tasks
    if (lower.includes('extract') || (lower.includes('text') && lower.includes('copy'))) {
      return 'chat'; 
    }

    // If explicitly asking a question about concepts
    const questionWords = ['what is', 'describe', 'tell me', 'explain', 'analyze', 'who', 'where', 'why', 'how much', 'price'];
    if (questionWords.some(k => lower.startsWith(k) || lower.includes(' ' + k))) return 'chat';

    // If images are present, it's likely an edit or generation based on them
    if (hasImage) {
       return 'edit';
    }
    
    // Modification Keywords - If no image uploaded but history has one, these keywords trigger an edit
    const modificationKeywords = [
        'change', 'remove', 'add', 'replace', 'make', 'adjust', 'fix', 'background', 'color', 
        'font', 'logo', 'text', 'bigger', 'smaller', 'lighter', 'darker', 'blend', 'border', 'edit'
    ];

    if (hasHistoryImage && modificationKeywords.some(k => lower.includes(k))) {
        return 'edit';
    }

    const genKeywords = [
        'generate', 'create', 'make', 'photo', 'image', 'picture', 
        'draw', 'design', 'render', 'studio shot', 'visualize', 'flyer', 'poster', 
        'photoshoot', 'fashion', 'brochure', 'campaign', 'headline', 'background', 
        'revise', 'banner', 'ad',
        'show', 'view', 'look', 'see', 'concept', 'style', 'scene', 'shot'
    ];
    
    if (genKeywords.some(k => lower.includes(k))) return 'generate';
    
    // If the user provides a long description but no keyword, assume it's a prompt
    if (text.length > 20 && !text.includes('?')) return 'generate';

    return 'chat';
  };

  const detectAspectRatio = (text: string): ImageAspectRatio => {
      const lower = text.toLowerCase();
      if (lower.includes('story') || lower.includes('tiktok') || lower.includes('reel') || lower.includes('9:16')) return ImageAspectRatio.STORY;
      if (lower.includes('portrait') || lower.includes('tall') || lower.includes('3:4')) return ImageAspectRatio.PORTRAIT;
      if (lower.includes('landscape') || lower.includes('wide') || lower.includes('youtube') || lower.includes('16:9')) return ImageAspectRatio.WIDE;
      if (lower.includes('square') || lower.includes('1:1') || lower.includes('instagram post')) return ImageAspectRatio.SQUARE;
      
      // Default to PORTRAIT (3:4) as it is the fashion standard
      return ImageAspectRatio.PORTRAIT; 
  };

  const handleSend = async () => {
    if ((!input.trim() && selectedFiles.length === 0) || isLoading) return;

    // 1. Ensure API Key is ready for Gemini 3.0
    await ensureApiKey();

    // 2. Determine Intent & Context
    const currentFiles = [...selectedFiles];
    const currentInput = input;
    
    // Check if there is a previously generated image to use as context
    const lastModelMsg = messages.filter(m => m.role === MessageRole.MODEL).pop();
    const lastHistoryImage = lastModelMsg?.attachments?.find(a => a.type === MediaType.IMAGE);
    
    let intent = detectIntent(currentInput, currentFiles.length > 0, !!lastHistoryImage);
    
    // Force 'generate' if 'edit' is detected but multiple files are present (batch ref support)
    if (intent === 'edit' && currentFiles.length > 1) {
        intent = 'generate';
    }

    let cost = COST_CHAT;
    if (intent === 'generate' || intent === 'edit') cost = COST_IMAGE_GEN;

    // 3. Check Credits
    if (credits < cost) {
        showNotification(`Insufficient credits. This requires ${cost} credits.`, 'error');
        setActiveModal('refill');
        return;
    }

    const userMsgId = Date.now().toString();

    // 4. Optimistic UI Update
    const userMsg: ChatMessage = {
      id: userMsgId,
      role: MessageRole.USER,
      text: currentInput,
      timestamp: Date.now(),
      attachments: currentFiles.length > 0 ? currentFiles.map(f => ({
        type: MediaType.IMAGE,
        url: f.preview,
        data: '', 
        mimeType: f.file.type
      })) : undefined
    };

    const updatedMessages = [...messages, userMsg];
    setMessages(updatedMessages);
    setInput('');
    setSelectedFiles([]);
    setIsLoading(true);

    // Deduct Credits
    setCredits(prev => Math.max(0, prev - cost));

    // Reset height immediately
    if (textareaRef.current) {
        textareaRef.current.style.height = 'auto';
    }
    
    try {
      // 5. Prepare Data
      const attachmentDataList = [];
      for (const fileObj of currentFiles) {
          const processed = await fileToGenerativePart(fileObj.file);
          attachmentDataList.push(processed);
      }

      // If no files uploaded but we are editing a previous image, attach that image
      if (currentFiles.length === 0 && intent === 'edit' && lastHistoryImage) {
          // The lastHistoryImage.url is expected to be a base64 data URL (data:image/png;base64,...)
          if (lastHistoryImage.url.startsWith('data:')) {
              const base64Data = lastHistoryImage.url.split(',')[1];
              attachmentDataList.push({
                  data: base64Data,
                  mimeType: 'image/png' // Defaulting to png as per typical generation output
              });
          }
      }
      
      let responseText = '';
      let responseImage = null;

      // 6. Execute API Call based on Intent
      const ratio = detectAspectRatio(currentInput);

      if (intent === 'generate') {
        // Pass text + optional reference images + brand name
        // Use R2K (2K) as default for better quality/speed balance than 4K
        const generatedImage = await generateProductImage(
            currentInput, 
            ratio, 
            ImageResolution.R2K, 
            attachmentDataList,
            brand.name
        );
        
        if (generatedImage) {
            responseImage = generatedImage;
            responseText = ""; 
        } else {
            responseText = "I couldn't generate that image. The description might be against safety guidelines.";
            setCredits(prev => prev + cost); // Refund
        }
      }
      else if (intent === 'edit' && attachmentDataList.length > 0) {
        // Edit single image
        if (attachmentDataList.length === 1) {
            const editedImage = await editProductImage(
                attachmentDataList[0].data, 
                attachmentDataList[0].mimeType, 
                currentInput || "Enhance this image",
                ratio
            );
            if (editedImage) {
                responseImage = editedImage;
                responseText = ""; // Empty text
            } else {
                 responseText = "I couldn't edit the image. Try rephrasing your request.";
            }
        } else {
            // Fallback if multiple images somehow got here
             responseText = "Please select only one image for editing, or use 'Generate' to use multiple images as reference.";
             setCredits(prev => prev + cost);
        }
      }
      else {
         // Standard Chat (Strategy / Multiple Image Analysis)
         responseText = await sendChatMessage(
             updatedMessages,
             currentInput,
             brand,
             attachmentDataList,
             true
         );
      }

      // 7. Add AI Response
      const modelMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: MessageRole.MODEL,
        text: responseText,
        timestamp: Date.now(),
        attachments: responseImage ? [{
            type: MediaType.IMAGE,
            url: responseImage,
            data: '',
            mimeType: 'image/png'
        }] : undefined
      };

      setMessages(prev => [...prev, modelMsg]);

    } catch (err: any) {
      console.error("Gemini API Error:", err);
      
      // Handle 403 Permission Denied (Likely Free Tier Key or No Billing)
      const errorMsg = typeof err === 'object' ? JSON.stringify(err) : String(err);
      const isPermissionError = errorMsg.includes('403') || errorMsg.includes('PERMISSION_DENIED') || err.status === 403;

      if (isPermissionError) {
          const aistudio = (window as any).aistudio;
          if (aistudio && aistudio.openSelectKey) {
              await aistudio.openSelectKey();
          }
          
          setMessages(prev => [...prev, {
              id: Date.now().toString(),
              role: MessageRole.MODEL,
              text: "Authorization missing. Please select a paid API key to continue.",
              timestamp: Date.now()
          }]);
          
          setCredits(prev => prev + cost);
      } else {
          // Generic Error
          setMessages(prev => [...prev, {
            id: Date.now().toString(),
            role: MessageRole.MODEL,
            text: "Connection interrupted. Please try again.",
            timestamp: Date.now()
          }]);
          setCredits(prev => prev + cost);
          showNotification("Action failed. Credits refunded.", "info");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const triggerFileUpload = () => {
      fileInputRef.current?.click();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        handleSend();
    }
  };

  return (
    <div className="flex flex-col h-[100dvh] bg-white text-black font-sans fixed inset-0">
        
      {/* NOTIFICATION TOAST */}
      {notification && (
          <div className={`fixed top-16 left-1/2 transform -translate-x-1/2 z-[100] px-6 py-3 border-2 border-black shadow-[4px_4px_0px_0px_#000] font-bold flex items-center gap-3 animate-in slide-in-from-top-2 fade-in duration-300 ${
              notification.type === 'error' ? 'bg-red-500 text-white' : 
              notification.type === 'success' ? 'bg-black text-white' : 
              'bg-white text-black'
          }`}>
              {notification.type === 'error' && <AlertTriangle className="w-5 h-5" />}
              {notification.type === 'success' && <Check className="w-5 h-5" />}
              {notification.type === 'info' && <Info className="w-5 h-5" />}
              {notification.message}
          </div>
      )}

      {/* FULL SCREEN PREVIEW MODAL - CLEAN */}
      {previewImage && (
        <div 
            className="fixed inset-0 z-[200] bg-black flex items-center justify-center animate-in fade-in duration-300" 
            onClick={() => setPreviewImage(null)}
        >
            {/* Top Action Bar */}
            <div className="absolute top-6 right-6 z-50 flex items-center gap-4" onClick={(e) => e.stopPropagation()}>
                <button 
                    onClick={() => handleDownload(previewImage)}
                    className="w-12 h-12 bg-white rounded-full flex items-center justify-center hover:bg-gray-200 transition-colors shadow-lg"
                >
                    <Download className="w-6 h-6 text-black" strokeWidth={2} />
                </button>
                <button 
                    onClick={() => handleShare(previewImage)}
                    className="w-12 h-12 bg-white rounded-full flex items-center justify-center hover:bg-gray-200 transition-colors shadow-lg"
                >
                    <Share2 className="w-6 h-6 text-black" strokeWidth={2} />
                </button>
                <button 
                    onClick={() => setPreviewImage(null)}
                    className="w-12 h-12 bg-black border-2 border-white rounded-full flex items-center justify-center hover:bg-gray-900 transition-colors"
                >
                    <X className="w-6 h-6 text-white" strokeWidth={2} />
                </button>
            </div>
            
            <div 
                className="relative w-full h-full flex items-center justify-center p-4 pointer-events-none"
            >
                {/* Clean Image Display */}
                <img 
                    src={previewImage} 
                    alt="Full Screen Preview" 
                    className="w-auto h-auto max-w-full max-h-[95vh] object-contain shadow-2xl"
                />
            </div>
        </div>
      )}

      {/* Header */}
      <header className="h-14 flex items-center justify-between px-4 bg-white border-b-2 border-black z-50 flex-shrink-0 relative">
        <Logo size="sm" />
        
        <div className="flex items-center gap-1 md:gap-2">
             {/* History Button */}
             <button 
                onClick={() => setIsHistoryOpen(true)}
                className="p-2 hover:bg-gray-100 active:bg-gray-200 transition-colors rounded-sm"
                title="History"
             >
                <History className="w-5 h-5" strokeWidth={2} />
             </button>

             {/* New Chat Button */}
             <button 
                onClick={handleNewChat}
                className="p-2 hover:bg-gray-100 active:bg-gray-200 transition-colors rounded-sm"
                title="New Chat"
             >
                <MessageSquarePlus className="w-5 h-5" strokeWidth={2} />
             </button>

             {/* Account Dropdown */}
             <div className="relative" ref={menuRef}>
                 <button 
                    onClick={() => setIsMenuOpen(!isMenuOpen)}
                    className={`p-2 transition-colors rounded-sm flex items-center gap-2 ${isMenuOpen ? 'bg-black text-white' : 'hover:bg-gray-100'}`}
                    title="Account"
                 >
                    <User className="w-5 h-5" strokeWidth={2} />
                 </button>

                 {isMenuOpen && (
                     <div className="absolute right-0 top-full mt-2 w-72 bg-white border-2 border-black shadow-[8px_8px_0px_0px_#000] flex flex-col animate-in fade-in slide-in-from-top-2 duration-200 z-50">
                         {/* Credits Header */}
                         <div className="p-5 border-b-2 border-black bg-gray-50">
                             <div className="flex justify-between items-start mb-2">
                                 <div className="px-2 py-1 bg-black text-white text-[10px] font-bold uppercase tracking-widest">
                                     {plan === 'pro' ? 'Pro Plan' : 'Starter'}
                                 </div>
                                 <button 
                                    onClick={() => { setIsMenuOpen(false); setActiveModal('refill'); }}
                                    className="w-6 h-6 flex items-center justify-center bg-black text-white hover:bg-gray-800 transition-colors border border-black" 
                                    title="Top Up"
                                 >
                                     <Plus className="w-3 h-3" strokeWidth={3} />
                                 </button>
                             </div>
                             <div className="flex items-center gap-3">
                                 <Coins className="w-6 h-6" strokeWidth={2.5} />
                                 <span className="text-3xl font-black tracking-tighter">{credits.toLocaleString()}</span>
                             </div>
                         </div>

                         {/* Menu Items */}
                         <div className="flex flex-col">
                             <button 
                                onClick={() => { setIsMenuOpen(false); setActiveModal('account'); }}
                                className="px-5 py-4 text-left font-bold hover:bg-black hover:text-white border-b-2 border-black flex items-center gap-4 transition-colors group"
                             >
                                 <User className="w-4 h-4" />
                                 <span>Account Settings</span>
                             </button>
                             
                             <button 
                                onClick={() => { setIsMenuOpen(false); setActiveModal('billing'); }}
                                className="px-5 py-4 text-left font-bold hover:bg-black hover:text-white border-b-2 border-black flex items-center gap-4 transition-colors group"
                             >
                                 <CreditCard className="w-4 h-4" />
                                 <span>Plans & Subscription</span>
                             </button>
                             
                             <button 
                                onClick={handleSignOutClick}
                                className="px-5 py-4 text-left font-bold text-red-600 hover:bg-red-600 hover:text-white flex items-center gap-4 transition-colors group"
                             >
                                 <LogOut className="w-4 h-4" />
                                 <span>Sign Out</span>
                             </button>
                         </div>
                     </div>
                 )}
             </div>
        </div>
      </header>

      {/* BILLING MODAL */}
      {activeModal === 'billing' && (
        <div className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
            <div className="bg-white w-full max-w-lg border-2 border-black shadow-[8px_8px_0px_0px_#000] flex flex-col max-h-[90vh] overflow-y-auto">
                <div className="flex justify-between items-center p-5 border-b-2 border-black bg-gray-50">
                    <h2 className="text-xl font-black uppercase tracking-tighter">Subscription Plans</h2>
                    <button onClick={() => setActiveModal('none')} className="p-2 hover:bg-black hover:text-white transition-colors rounded-sm">
                        <X className="w-6 h-6" />
                    </button>
                </div>
                
                <div className="p-6 space-y-6">
                    {/* Starter Plan */}
                    <div className={`border-2 p-4 transition-all ${plan === 'starter' ? 'border-black bg-gray-50 shadow-[4px_4px_0px_0px_#000]' : 'border-gray-200 bg-white'}`}>
                         <div className="flex justify-between items-center mb-2">
                             <h3 className="text-lg font-black uppercase">Starter</h3>
                             <span className="text-sm font-bold bg-gray-200 px-2 py-1">FREE</span>
                         </div>
                         <p className="text-sm font-medium text-gray-600 mb-4">One-time welcome credits.</p>
                         <ul className="mb-4 space-y-2">
                            <li className="text-xs font-bold flex items-center gap-2">
                                <Check className="w-3 h-3" /> 50 Credits
                            </li>
                         </ul>
                         {plan === 'starter' ? (
                             <button disabled className="w-full py-3 bg-black text-white border-2 border-black font-bold uppercase text-sm opacity-50 cursor-default">Current Plan</button>
                         ) : (
                             <button 
                                onClick={handleCancelPlan}
                                disabled={processingId !== null}
                                className="w-full py-3 bg-white border-2 border-black font-bold uppercase text-sm hover:bg-gray-100"
                             >
                                 {processingId === 'cancel-plan' ? 'Processing...' : 'Downgrade to Starter'}
                             </button>
                         )}
                    </div>

                    {/* Pro Plan */}
                    <div className={`border-2 p-4 transition-all relative overflow-hidden ${plan === 'pro' ? 'border-black bg-black text-white shadow-[4px_4px_0px_0px_#000]' : 'border-black bg-black text-white hover:shadow-[4px_4px_0px_0px_#000]'}`}>
                         <div className="flex justify-between items-center mb-2">
                             <h3 className="text-lg font-black uppercase">Pro Plan</h3>
                             <span className="text-lg font-black text-white">NGN 9,999<span className="text-xs font-normal opacity-70">/mo</span></span>
                         </div>
                         <p className="text-sm font-medium text-gray-300 mb-4">Monthly credits.</p>
                         <ul className="mb-6 space-y-2 text-gray-300">
                            <li className="text-xs font-bold flex items-center gap-2">
                                <Zap className="w-3 h-3 text-white" /> 1,500 Monthly Credits
                            </li>
                            <li className="text-xs font-bold flex items-center gap-2">
                                <Zap className="w-3 h-3 text-white" /> Up to 4K Resolution
                            </li>
                            <li className="text-xs font-bold flex items-center gap-2">
                                <Zap className="w-3 h-3 text-white" /> All Features Access
                            </li>
                         </ul>
                         {plan === 'pro' ? (
                             <button disabled className="w-full py-3 bg-white text-black border-2 border-white font-bold uppercase text-sm cursor-default">Current Plan</button>
                         ) : (
                             <button 
                                onClick={handleUpgradePlan}
                                disabled={processingId !== null}
                                className="w-full py-3 bg-white text-black border-2 border-white font-bold uppercase text-sm hover:bg-gray-200"
                             >
                                 {processingId === 'upgrade-plan' ? 'Processing...' : 'Upgrade to Pro'}
                             </button>
                         )}
                    </div>

                    {plan === 'pro' && (
                        <div className="pt-4 border-t-2 border-gray-100">
                            <button onClick={handleCancelPlan} disabled={processingId !== null} className="text-xs font-bold text-red-500 uppercase tracking-widest hover:underline">Cancel Subscription</button>
                        </div>
                    )}
                </div>
            </div>
        </div>
      )}

      {/* CREDIT REFILL MODAL */}
      {activeModal === 'refill' && (
        <div className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
            <div className="bg-white w-full max-w-md border-2 border-black shadow-[8px_8px_0px_0px_#000] flex flex-col max-h-[90vh] overflow-y-auto">
                <div className="flex justify-between items-center p-5 border-b-2 border-black bg-gray-50">
                    <h2 className="text-xl font-black uppercase tracking-tighter">Top Up Credits</h2>
                    <button onClick={() => setActiveModal('none')} className="p-2 hover:bg-black hover:text-white transition-colors rounded-sm">
                        <X className="w-6 h-6" />
                    </button>
                </div>
                
                <div className="p-6 space-y-4">
                    {plan === 'starter' ? (
                        <div className="text-center py-6">
                             <div className="mb-4 flex justify-center">
                                 <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center">
                                     <CreditCard className="w-8 h-8 text-gray-400" />
                                 </div>
                             </div>
                             <h3 className="font-black text-lg mb-2">Unlock Credit Top-ups</h3>
                             <p className="text-sm text-gray-600 mb-6 max-w-xs mx-auto">
                                 Top-up is exclusively available for Pro Plan members. Upgrade now to add more credits.
                             </p>
                             <button 
                                 onClick={() => setActiveModal('billing')}
                                 className="w-full py-3 bg-black text-white font-bold uppercase tracking-wider hover:bg-gray-900"
                             >
                                 View Upgrade Options
                             </button>
                        </div>
                    ) : (
                        <>
                            {[
                                { price: '5,000', credits: 500, id: 'tier-1' },
                                { price: '10,000', credits: 1200, tag: 'Popular', id: 'tier-2' },
                                { price: '20,000', credits: 2500, id: 'tier-3' }
                            ].map((tier, i) => (
                                <button 
                                    key={tier.id} 
                                    onClick={() => handleTopUp(tier.credits, tier.price, tier.id)}
                                    disabled={processingId !== null}
                                    className="w-full flex items-center justify-between p-4 border-2 border-black hover:bg-gray-50 hover:shadow-[4px_4px_0px_0px_#000] transition-all group relative disabled:opacity-50"
                                >
                                    {tier.tag && <span className="absolute -top-2 -right-2 bg-black text-white text-[10px] font-bold px-2 py-1 border border-black">{tier.tag}</span>}
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 bg-gray-100 border-2 border-black flex items-center justify-center group-hover:bg-white">
                                            {processingId === tier.id ? <Loader2 className="w-5 h-5 animate-spin" /> : <Coins className="w-5 h-5" />}
                                        </div>
                                        <div className="text-left">
                                            <div className="font-black text-lg">{tier.credits} Credits</div>
                                        </div>
                                    </div>
                                    <div className="font-bold text-lg">NGN {tier.price}</div>
                                </button>
                            ))}
                            <div className="p-4 bg-gray-50 border-t-2 border-black text-center mt-4">
                                <p className="text-xs font-medium text-gray-500">Secure payment via Paystack</p>
                            </div>
                        </>
                    )}
                </div>
            </div>
        </div>
      )}

      {/* ACCOUNT MODAL */}
      {activeModal === 'account' && (
        <div className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
            <div className="bg-white w-full max-w-md border-2 border-black shadow-[8px_8px_0px_0px_#000] flex flex-col">
                <div className="flex justify-between items-center p-5 border-b-2 border-black bg-gray-50">
                    <h2 className="text-xl font-black uppercase tracking-tighter">Account Settings</h2>
                    <button onClick={() => { setActiveModal('none'); setDeleteConfirm(false); }} className="p-2 hover:bg-black hover:text-white transition-colors rounded-sm">
                        <X className="w-6 h-6" />
                    </button>
                </div>
                
                <div className="p-6">
                    <div className="mb-6 p-4 bg-gray-50 border-2 border-gray-200">
                        <h3 className="text-xs font-bold uppercase text-gray-500 mb-1">Logged in as</h3>
                        <p className="font-black text-lg">store@showcaxe.com</p>
                    </div>

                    <div className="border-2 border-red-500 p-4 bg-red-50">
                        <div className="flex items-center gap-2 text-red-600 mb-2">
                            <AlertTriangle className="w-5 h-5" />
                            <h3 className="font-black uppercase">Danger Zone</h3>
                        </div>
                        
                        {!deleteConfirm ? (
                            <>
                                <p className="text-sm font-medium text-red-800 mb-4">
                                    Once you delete your account, there is no going back. Please be certain.
                                </p>
                                <button 
                                    onClick={() => setDeleteConfirm(true)}
                                    className="w-full py-3 bg-white border-2 border-red-500 text-red-600 font-black uppercase text-sm hover:bg-red-600 hover:text-white transition-colors flex items-center justify-center gap-2"
                                >
                                    Delete Account
                                </button>
                            </>
                        ) : (
                            <div className="animate-in fade-in slide-in-from-top-1 duration-200">
                                <p className="text-sm font-black text-red-600 mb-4 text-center">
                                    Are you absolutely sure?
                                </p>
                                <div className="flex gap-2">
                                    <button 
                                        onClick={() => setDeleteConfirm(false)}
                                        className="flex-1 py-3 bg-white border-2 border-gray-300 text-black font-bold uppercase text-sm hover:bg-gray-100"
                                    >
                                        Cancel
                                    </button>
                                    <button 
                                        onClick={handleDeleteAccount}
                                        disabled={processingId !== null}
                                        className="flex-1 py-3 bg-red-600 text-white border-2 border-red-600 font-black uppercase text-sm hover:bg-red-700 flex items-center justify-center gap-2"
                                    >
                                        {processingId === 'delete-account' ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Yes, Delete'}
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
      )}

      {/* HISTORY MODAL */}
      {isHistoryOpen && (
        <div className="fixed inset-0 z-[90] bg-black/50 backdrop-blur-sm flex justify-start animate-in fade-in duration-200">
             <div 
                ref={historyModalRef}
                className="w-80 bg-white h-full border-r-2 border-black shadow-[8px_0px_0px_0px_rgba(0,0,0,0.1)] flex flex-col animate-in slide-in-from-left duration-300"
             >
                 <div className="p-5 border-b-2 border-black flex justify-between items-center bg-gray-50">
                     <h2 className="font-black uppercase tracking-widest flex items-center gap-2">
                        <History className="w-4 h-4" /> History
                     </h2>
                     <button onClick={() => setIsHistoryOpen(false)} className="p-1 hover:bg-black hover:text-white transition-colors">
                         <X className="w-5 h-5" />
                     </button>
                 </div>

                 <div className="flex-1 overflow-y-auto p-2 space-y-2 custom-scrollbar">
                     {sessions.length === 0 ? (
                         <div className="text-center py-10 opacity-50">
                             <p className="text-sm font-bold">No history yet.</p>
                         </div>
                     ) : (
                         sessions.map(session => (
                             <div 
                                key={session.id} 
                                onClick={() => handleLoadSession(session)}
                                className={`group relative p-4 border-2 cursor-pointer transition-all hover:shadow-[4px_4px_0px_0px_#000] ${activeSessionId === session.id ? 'border-black bg-black text-white' : 'border-gray-200 hover:border-black bg-white text-black'}`}
                             >
                                 <div className="flex justify-between items-start">
                                     <div className="pr-6">
                                         <h3 className="font-bold text-sm line-clamp-2 mb-1">{session.title}</h3>
                                     </div>
                                     
                                     {/* Dot Menu Trigger */}
                                     <button 
                                        className={`history-menu-trigger p-1 rounded-full transition-colors ${activeSessionId === session.id ? 'hover:bg-gray-800' : 'hover:bg-gray-100'}`}
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            setHistoryMenuOpenId(historyMenuOpenId === session.id ? null : session.id);
                                        }}
                                     >
                                         <MoreVertical className="w-4 h-4" />
                                     </button>

                                     {/* Dropdown Menu */}
                                     {historyMenuOpenId === session.id && (
                                         <div className="history-menu-dropdown absolute right-2 top-8 z-10 w-24 bg-white border-2 border-black shadow-[4px_4px_0px_0px_#000] animate-in fade-in zoom-in-95 duration-150 text-black">
                                             <button 
                                                onClick={(e) => handleDeleteSession(e, session.id)}
                                                className="w-full text-left px-3 py-2 text-xs font-bold text-red-600 hover:bg-red-50 flex items-center gap-2"
                                             >
                                                 <Trash2 className="w-3 h-3" /> Delete
                                             </button>
                                         </div>
                                     )}
                                 </div>
                             </div>
                         ))
                     )}
                 </div>
             </div>
        </div>
      )}

      {/* Chat Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-6 pb-28 pt-4 custom-scrollbar relative">
        
        {/* Empty State */}
        {messages.length === 0 && (
            <div className="flex flex-col items-center justify-center min-h-[60vh] animate-in fade-in zoom-in-95 duration-500">
                <div className="text-center mb-6">
                    <h1 className="text-2xl md:text-4xl font-black tracking-tighter uppercase leading-none mb-2">
                        What are we creating today?
                    </h1>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-3 gap-2 w-full max-w-2xl px-2">
                    <button 
                        onClick={() => setInput("Create a professional product photoshoot for...")}
                        className="p-4 border-2 border-black bg-white hover:bg-black hover:text-white transition-all hover:shadow-[4px_4px_0px_0px_#000] group text-left flex flex-col justify-between min-h-[100px]"
                    >
                        <Camera className="w-6 h-6 mb-2 group-hover:text-white" />
                        <span className="font-black text-xs uppercase tracking-wider">Product Showcase</span>
                    </button>

                     <button 
                        onClick={() => setInput("Show this product worn by a professional African fashion model in a studio setting.")}
                        className="p-4 border-2 border-black bg-white hover:bg-black hover:text-white transition-all hover:shadow-[4px_4px_0px_0px_#000] group text-left flex flex-col justify-between min-h-[100px]"
                    >
                        <Shirt className="w-6 h-6 mb-2 group-hover:text-white" />
                        <span className="font-black text-xs uppercase tracking-wider">Fashion Shoot</span>
                    </button>

                    <button 
                        onClick={() => setInput("Edit this image to...")}
                        className="p-4 border-2 border-black bg-white hover:bg-black hover:text-white transition-all hover:shadow-[4px_4px_0px_0px_#000] group text-left flex flex-col justify-between min-h-[100px]"
                    >
                        <Wand2 className="w-6 h-6 mb-2 group-hover:text-white" />
                        <span className="font-black text-xs uppercase tracking-wider">Generative Edit</span>
                    </button>

                    <button 
                        onClick={() => setInput("Furnish this room with...")}
                        className="p-4 border-2 border-black bg-white hover:bg-black hover:text-white transition-all hover:shadow-[4px_4px_0px_0px_#000] group text-left flex flex-col justify-between min-h-[100px]"
                    >
                        <Armchair className="w-6 h-6 mb-2 group-hover:text-white" />
                        <span className="font-black text-xs uppercase tracking-wider">Interior Design</span>
                    </button>

                    <button 
                        onClick={() => setInput("Create a Black Friday Sale flyer.")}
                        className="p-4 border-2 border-black bg-white hover:bg-black hover:text-white transition-all hover:shadow-[4px_4px_0px_0px_#000] group text-left flex flex-col justify-between min-h-[100px]"
                    >
                        <LayoutGrid className="w-6 h-6 mb-2 group-hover:text-white" />
                        <span className="font-black text-xs uppercase tracking-wider">Marketing Flyer</span>
                    </button>

                    <button 
                        onClick={() => setInput("Recreate this product poster in English. Translate the text and update it with my brand voice.")}
                        className="p-4 border-2 border-black bg-white hover:bg-black hover:text-white transition-all hover:shadow-[4px_4px_0px_0px_#000] group text-left flex flex-col justify-between min-h-[100px]"
                    >
                        <Languages className="w-6 h-6 mb-2 group-hover:text-white" />
                        <span className="font-black text-xs uppercase tracking-wider">Poster Translate</span>
                    </button>
                </div>
            </div>
        )}

        {/* Messages */}
        {messages.map((msg) => (
          <div 
            key={msg.id} 
            className={`flex ${msg.role === MessageRole.USER ? 'justify-end' : 'justify-start'} animate-in fade-in slide-in-from-bottom-2`}
          >
            <div className={`max-w-[85%] md:max-w-[70%] flex flex-col ${msg.role === MessageRole.USER ? 'items-end' : 'items-start'}`}>
              
              {/* Attachments */}
              {msg.attachments && msg.attachments.length > 0 && (
                 <div className={`flex flex-wrap gap-2 mb-4 ${msg.role === MessageRole.USER ? 'justify-end' : 'justify-start'}`}>
                     {msg.attachments.map((att, i) => (
                        <div key={i} className="group relative max-w-sm w-full sm:w-auto">
                            {/* Image Container - Click to preview */}
                            <div 
                                className="overflow-hidden border-2 border-black cursor-zoom-in bg-gray-50"
                                onClick={() => setPreviewImage(att.url)}
                            >
                                <img 
                                    src={att.url} 
                                    alt="attachment" 
                                    className="w-full h-auto max-h-[450px] object-cover block" 
                                />
                            </div>
                            
                            {/* Action Bar - Modern Icons Below Image */}
                            {msg.role === MessageRole.MODEL && att.type === MediaType.IMAGE && (
                                <div className="flex justify-end gap-3 mt-2">
                                    <button 
                                        onClick={(e) => { e.stopPropagation(); handleDownload(att.url); }}
                                        className="w-8 h-8 flex items-center justify-center bg-white border-2 border-black hover:bg-black hover:text-white transition-colors rounded-none shadow-[2px_2px_0px_0px_#000]"
                                        title="Download"
                                    >
                                        <Download className="w-4 h-4" strokeWidth={2.5} />
                                    </button>
                                    <button 
                                        onClick={(e) => { e.stopPropagation(); handleShare(att.url); }}
                                        className="w-8 h-8 flex items-center justify-center bg-white border-2 border-black hover:bg-black hover:text-white transition-colors rounded-none shadow-[2px_2px_0px_0px_#000]"
                                        title="Share"
                                    >
                                        <Share2 className="w-4 h-4" strokeWidth={2.5} />
                                    </button>
                                </div>
                            )}
                        </div>
                     ))}
                 </div>
              )}

              {/* Text Bubble (Hidden if empty) */}
              {msg.text && msg.text.trim() !== "" && (
                <div 
                  className={`p-4 text-base md:text-lg font-medium leading-relaxed whitespace-pre-wrap ${
                    msg.role === MessageRole.USER 
                      ? 'bg-black text-white rounded-none' 
                      : 'bg-white text-black border-2 border-black rounded-none'
                  }`}
                >
                  {msg.text}
                </div>
              )}
            </div>
          </div>
        ))}
        
        {isLoading && (
          <div className="flex justify-start animate-pulse">
             <div className="bg-white border-2 border-black px-6 py-4 rounded-none">
                <div className="flex gap-2">
                    <div className="w-2 h-2 bg-black rounded-full animate-bounce"></div>
                    <div className="w-2 h-2 bg-black rounded-full animate-bounce delay-100"></div>
                    <div className="w-2 h-2 bg-black rounded-full animate-bounce delay-200"></div>
                </div>
             </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Slim Input Area */}
      <div className="bg-white border-t-2 border-black p-2 z-40">
        <div className="max-w-4xl mx-auto relative flex items-end border-2 border-black bg-white transition-shadow focus-within:shadow-[4px_4px_0px_0px_#000]">
          
          <input 
            type="file" 
            ref={fileInputRef}
            onChange={handleFileSelect}
            className="hidden"
            accept="image/*"
            multiple
          />
          
          <button 
            onClick={triggerFileUpload}
            className="p-2 hover:bg-gray-100 transition-colors shrink-0 group"
            title="Upload images"
          >
            <Plus className="w-5 h-5 text-black group-hover:scale-110 transition-transform" strokeWidth={2.5} />
          </button>

          <div className="flex-1 flex flex-col justify-center min-h-[40px] py-1.5">
             {/* Embedded File Previews - Slim Horizontal Scroll */}
             {selectedFiles.length > 0 && (
                 <div className="flex gap-2 px-2 mb-1 overflow-x-auto scrollbar-hide max-h-[50px]">
                     {selectedFiles.map((file, idx) => (
                         <div key={idx} className="relative flex-shrink-0 w-8 h-8 border border-black/20 group/preview">
                             <img src={file.preview} alt="preview" className="w-full h-full object-cover" />
                             <button 
                                onClick={() => removeFile(idx)}
                                className="absolute -top-2 -right-2 bg-black text-white rounded-full p-0.5 opacity-0 group-hover/preview:opacity-100 transition-opacity"
                             >
                                 <X className="w-2 h-2" />
                             </button>
                         </div>
                     ))}
                 </div>
             )}

             <textarea
                ref={textareaRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={selectedFiles.length > 0 ? "What to do?" : "Describe your design..."}
                className="w-full px-2 bg-transparent focus:outline-none resize-none font-bold text-sm placeholder:font-medium placeholder:text-gray-400 leading-5"
                rows={1}
                style={{ maxHeight: '100px' }}
             />
          </div>

          <button 
            onClick={handleSend}
            disabled={(!input.trim() && selectedFiles.length === 0) || isLoading}
            className="p-2 hover:bg-black hover:text-white transition-colors disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-black shrink-0"
          >
            {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ArrowUp className="w-4 h-4" strokeWidth={3} />}
          </button>
        </div>
      </div>

    </div>
  );
};

export default ChatInterface;
