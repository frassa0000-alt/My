import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { MessageCircle, X, Send, Loader2, Bot, User } from 'lucide-react';
import { GoogleGenAI } from "@google/genai";

interface Message {
  role: 'user' | 'model';
  text: string;
}

interface AIChatProps {
  isOwner?: boolean;
}

export default function AIChat({ isOwner = false }: AIChatProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [banStatus, setBanStatus] = useState<{ status: 'active' | 'banned' | 'timeout', expiry?: string }>({ status: 'active' });
  const [messages, setMessages] = useState<Message[]>([
    { role: 'model', text: 'مرحباً بك! أنا مساعد OmiEG Glitch الذكي. كيف يمكنني مساعدتك اليوم؟ 🎮' }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Generate or get persistent User ID
  const [userId] = useState(() => {
    let id = localStorage.getItem('omieg_user_id');
    if (!id) {
      id = Math.random().toString(36).substring(2, 15);
      localStorage.setItem('omieg_user_id', id);
    }
    return id;
  });

  useEffect(() => {
    if (!isOwner) {
      checkBan();
    }
  }, [isOwner, userId]);

  const checkBan = async () => {
    try {
      const res = await fetch(`/api/check-ban/${userId}`);
      const data = await res.json();
      setBanStatus(data);
      if (data.status !== 'active') {
        const text = data.status === 'timeout' 
          ? `أنت في فترة استراحة (Timeout) حتى ${new Date(data.expiry).toLocaleDateString('ar-EG')}. ⏳`
          : 'تم حظرك من استخدام المساعد الذكي بسبب مخالفة قواعد الاستخدام. 🚫';
        setMessages([{ role: 'model', text }]);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading || (!isOwner && banStatus.status !== 'active')) return;

    const userMessage = input.trim();
    setInput('');
    const updatedMessages = [...messages, { role: 'user' as const, text: userMessage }];
    setMessages(updatedMessages);
    setIsLoading(true);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      
      // 1. Toxicity Check (Skip for Owner)
      if (!isOwner) {
        const toxicityCheck = await ai.models.generateContent({
          model: "gemini-3-flash-preview",
          contents: [{ role: 'user', parts: [{ text: `هل هذه الرسالة تحتوي على سب، شتم، أو إهانة؟ أجب بـ "YES" أو "NO" فقط: "${userMessage}"` }] }]
        });

        if (toxicityCheck.text?.toUpperCase().includes("YES")) {
          // Report to backend
          await fetch('/api/report-abuse', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              userId,
              message: userMessage,
              userAgent: navigator.userAgent,
              timestamp: new Date().toISOString()
            })
          });

          // Update local state
          setBanStatus({ status: 'banned' });
          setMessages(prev => [...prev, { role: 'model', text: 'لقد تم حظرك من استخدام المساعد الذكي. تم إرسال تقرير للإدارة للمراجعة. 🚫' }]);
          setIsLoading(false);
          return;
        }
      }

      // 2. Normal Response
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: updatedMessages.map(m => ({
          role: m.role,
          parts: [{ text: m.text }]
        })),
        config: {
          systemInstruction: "أنت مساعد ذكي لموقع OmiEG Glitch، وهو موقع نخبوي لتحميل مودات ماين كرافت. مهمتك هي مساعدة المستخدمين في حل مشاكلهم المتعلقة بالمودات أو الموقع. تحدث مع المستخدمين بشكل طبيعي وودي. حاول تقديم حلول عملية وواضحة للمشاكل التي يطرحونها. لا تذكر البريد الإلكتروني للدعم الفني (omitechnicalsupport@gmail.com) إلا في الحالات التالية فقط: 1. إذا طلب المستخدم صراحةً وسيلة للتواصل مع الدعم. 2. إذا فشلت تماماً في تقديم حل للمشكلة بعد عدة محاولات. كن ودوداً، مرحاً، واستخدم إيموجيات ماين كرافت. يجب أن تتحدث دائماً باللغة العربية الفصحى.",
        }
      });

      const aiText = response.text || "عذراً، حدث خطأ ما. حاول مرة أخرى!";
      setMessages(prev => [...prev, { role: 'model', text: aiText }]);
    } catch (error) {
      console.error("AI Chat Error:", error);
      setMessages(prev => [...prev, { role: 'model', text: "عذراً، واجهت مشكلة في الاتصال. يرجى المحاولة لاحقاً." }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed bottom-6 right-6 z-[1000] font-sans flex flex-col items-end">
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.8, y: 20 }}
            className="bg-[#1a1a1a] border-4 border-black rounded-3xl shadow-[8px_8px_0px_0px_rgba(0,0,0,0.5)] w-[calc(100vw-3rem)] sm:w-[400px] h-[500px] max-h-[60vh] sm:max-h-[500px] flex flex-col overflow-hidden mb-4"
          >
            {/* Header */}
            <div className="bg-purple-700 p-4 border-b-4 border-black flex justify-between items-center">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 bg-white/20 rounded-full flex items-center justify-center">
                  <Bot size={20} className="text-white" />
                </div>
                <span className="font-mono font-bold text-white text-sm sm:text-base drop-shadow-[1px_1px_0px_#000]">مساعد OmiEG Glitch الذكي</span>
              </div>
              <button 
                onClick={() => setIsOpen(false)}
                className="text-white/70 hover:text-white transition-colors"
              >
                <X size={24} />
              </button>
            </div>

            {/* Messages */}
            <div className="flex-grow overflow-y-auto p-4 space-y-4 no-scrollbar bg-[#121212]">
              {messages.map((msg, idx) => (
                <div 
                  key={idx} 
                  className={`flex ${msg.role === 'user' ? 'justify-start' : 'justify-end'}`}
                >
                  <div className={`flex gap-2 max-w-[85%] ${msg.role === 'user' ? 'flex-row' : 'flex-row-reverse'}`}>
                    <div className={`w-8 h-8 rounded-full flex-shrink-0 flex items-center justify-center border-2 border-black ${msg.role === 'user' ? 'bg-purple-600' : 'bg-[#333]'}`}>
                      {msg.role === 'user' ? <User size={16} /> : <Bot size={16} />}
                    </div>
                    <div className={`p-3 rounded-2xl border-2 border-black text-sm ${
                      msg.role === 'user' 
                      ? 'bg-purple-700 text-white rounded-tr-none' 
                      : 'bg-[#2a2a2a] text-gray-200 rounded-tl-none'
                    }`}>
                      {msg.text}
                    </div>
                  </div>
                </div>
              ))}
              {isLoading && (
                <div className="flex justify-end">
                  <div className="bg-[#2a2a2a] p-3 rounded-2xl border-2 border-black rounded-tl-none">
                    <Loader2 size={16} className="animate-spin text-purple-400" />
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            <form onSubmit={handleSend} className="p-4 bg-[#1a1a1a] border-t-4 border-black flex gap-2">
              <input 
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                disabled={isLoading || (!isOwner && banStatus.status !== 'active')}
                placeholder={!isOwner && banStatus.status === 'timeout' ? "فترة استراحة..." : (!isOwner && banStatus.status === 'banned' ? "لقد تم حظرك..." : "اسألني أي شيء...")}
                className="flex-grow bg-[#2a2a2a] border-2 border-black rounded-full px-4 py-2 text-sm focus:outline-none focus:border-purple-400 disabled:opacity-50 min-w-0"
              />
              <button 
                type="submit"
                disabled={isLoading || (!isOwner && banStatus.status !== 'active')}
                className="w-10 h-10 bg-purple-700 rounded-full border-2 border-black flex-shrink-0 flex items-center justify-center hover:bg-purple-600 transition-colors disabled:opacity-50"
              >
                <Send size={18} className="text-white" />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.button
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
        onClick={() => setIsOpen(!isOpen)}
        className="w-14 h-14 sm:w-16 sm:h-16 bg-purple-700 rounded-full border-4 border-black flex items-center justify-center shadow-[4px_4px_0px_0px_rgba(0,0,0,0.5)] text-white"
      >
        {isOpen ? <X size={28} /> : <MessageCircle size={28} />}
      </motion.button>
    </div>
  );
}
