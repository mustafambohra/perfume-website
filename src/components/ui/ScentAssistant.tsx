import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { MessageSquare, X, Send, Sparkles, User, Bot, ArrowRight, Loader2 } from 'lucide-react';
import { Logo } from './Logo';
import { aiService } from '../../services/aiService';
import { Product, View } from '../../types';

interface Message {
  role: 'user' | 'model';
  text: string;
}

interface ScentAssistantProps {
  products: Product[];
  navigateTo: (view: View, product?: Product) => void;
}

export function ScentAssistant({ products, navigateTo }: ScentAssistantProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<Message[]>([
    { role: 'model', text: "Welcome to the Mubaraka Maison De Parfum. I am your Scent Sommelier. Tell me about the mood you'd like to evoke, or an occasion you're preparing for." }
  ]);
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOpen = () => setIsOpen(true);
    window.addEventListener('open-scent-assistant', handleOpen);
    return () => window.removeEventListener('open-scent-assistant', handleOpen);
  }, []);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isLoading]);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage = input.trim();
    setInput('');
    setMessages(prev => [...prev, { role: 'user', text: userMessage }]);
    setIsLoading(true);

    try {
      const chatHistory = messages.map(m => ({
        role: m.role,
        parts: [{ text: m.text }]
      }));

      const response = await aiService.getScentRecommendations(userMessage, products, chatHistory);
      setMessages(prev => [...prev, { role: 'model', text: response || "I'm sorry, I couldn't process that. Could you rephrase it?" }]);
    } catch (error) {
      setMessages(prev => [...prev, { role: 'model', text: "The Sommelier is momentarily away. Please wait a moment." }]);
    } finally {
      setIsLoading(false);
    }
  };

  const renderTextWithLinks = (text: string) => {
    // Look for [Product: NAME] pattern and basic bolding *text*
    const parts = text.split(/(\[Product: .*?\]|\*.*?\*)/g);
    return parts.map((part, i) => {
      // Handle Product Links
      const productMatch = part.match(/\[Product: (.*?)\]/);
      if (productMatch) {
        const productName = productMatch[1];
        const product = products.find(p => p.name === productName);
        if (product) {
          return (
            <button
              key={i}
              onClick={() => {
                navigateTo('product', product);
                setIsOpen(false);
              }}
              className="inline-flex items-center gap-1 text-mahogany font-bold hover:underline cursor-pointer decoration-2 underline-offset-4"
            >
              {productName}
              <ArrowRight size={12} />
            </button>
          );
        }
        return productName;
      }

      // Handle Bolding *text*
      const boldMatch = part.match(/\*(.*?)\*/);
      if (boldMatch) {
        return <strong key={i} className="font-bold text-black">{boldMatch[1]}</strong>;
      }

      return part;
    });
  };

  return (
    <>
      {/* Floating Toggle Button */}
      {!isOpen && (
        <motion.button
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => setIsOpen(true)}
          className="fixed bottom-6 right-6 z-[90] w-14 h-14 bg-black text-white rounded-full flex items-center justify-center shadow-2xl hover:bg-mahogany transition-colors cursor-pointer"
          aria-label="Open Scent Sommelier"
        >
          <MessageSquare size={24} />
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="absolute right-full mr-4 bg-white px-4 py-2 rounded-xl shadow-lg border border-gray-100 whitespace-nowrap text-xs font-medium text-black pointer-events-none hidden md:block"
          >
            Need help?
          </motion.div>
        </motion.button>
      )}

      {/* Chat Window */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95, transformOrigin: 'bottom right' }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className="fixed inset-0 md:inset-auto md:bottom-6 md:right-6 z-[90] w-full md:w-[400px] h-[100dvh] md:h-[620px] md:max-h-[85vh] bg-white border-none md:border md:border-gray-100 rounded-none md:rounded-3xl shadow-2xl flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="p-5 bg-black text-white flex items-center justify-between border-b border-white/10">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center text-white border border-white/10">
                  <Logo className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-serif font-medium text-white">Al Mubaraka</h3>
                  <p className="text-[10px] text-gray-400 uppercase tracking-widest font-sans">Scent Sommelier</p>
                </div>
              </div>
              <button 
                onClick={() => setIsOpen(false)}
                className="p-2 text-white/70 hover:text-white hover:bg-white/10 rounded-full transition-colors cursor-pointer"
                aria-label="Close assistant"
              >
                <X size={18} />
              </button>
            </div>

            {/* Messages */}
            <div 
              ref={scrollRef}
              className="flex-1 overflow-y-auto p-6 space-y-6 scroll-smooth bg-gray-50/50"
            >
              {messages.map((m, i) => (
                <div key={i} className="space-y-2">
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'} gap-3`}
                  >
                    {m.role === 'model' && (
                      <div className="w-8 h-8 rounded-full bg-black flex-none flex items-center justify-center text-white">
                        <Bot size={14} />
                      </div>
                    )}
                    <div className={`max-w-[80%] p-4 rounded-2xl text-[13px] leading-relaxed whitespace-pre-wrap ${
                      m.role === 'user' 
                        ? 'bg-black text-white rounded-tr-none shadow-md' 
                        : 'bg-white border border-gray-100 text-gray-800 rounded-tl-none shadow-sm'
                    }`}>
                      {renderTextWithLinks(m.text)}
                    </div>
                    {m.role === 'user' && (
                      <div className="w-8 h-8 rounded-full bg-mahogany flex-none flex items-center justify-center text-white">
                        <User size={14} />
                      </div>
                    )}
                  </motion.div>

                  {i === 0 && m.role === 'model' && (
                    <motion.a
                      href="https://wa.me/971544029088?text=Hello%20Al%20Mubaraka%2C%20I%20have%20an%20inquiry"
                      target="_blank"
                      rel="noopener noreferrer"
                      initial={{ opacity: 0, y: 5 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.15 }}
                      className="ml-11 inline-flex items-center gap-2 px-3.5 py-2 bg-[#25D366]/10 hover:bg-[#25D366]/20 border border-[#25D366]/30 rounded-2xl text-[12px] font-medium text-emerald-950 transition-all cursor-pointer shadow-sm group w-fit"
                    >
                      <span>Looking for Whatsapp?</span>
                      <svg className="w-4 h-4 text-[#25D366] fill-current flex-shrink-0 group-hover:scale-110 transition-transform" viewBox="0 0 24 24">
                        <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c0-5.445 4.43-9.875 9.877-9.875 2.637 0 5.116 1.028 6.98 2.892a9.81 9.81 0 012.887 6.982c-.001 5.447-4.431 9.874-9.878 9.874m0-18.156c-4.567 0-8.28 3.714-8.28 8.282 0 1.62.47 3.125 1.285 4.394l-.841 3.07 3.143-.824a8.232 8.232 0 004.693 1.442h.004c4.566 0 8.28-3.714 8.28-8.282A8.22 8.22 0 0012.05 3.63" />
                      </svg>
                    </motion.a>
                  )}
                </div>
              ))}
              {isLoading && (
                <div className="flex justify-start gap-3">
                  <div className="w-8 h-8 rounded-full bg-black flex-none flex items-center justify-center text-white">
                    <Loader2 size={14} className="animate-spin" />
                  </div>
                  <div className="bg-white border border-gray-100 p-4 rounded-2xl rounded-tl-none max-w-[80%] shadow-sm">
                    <div className="flex gap-1">
                      <motion.div animate={{ opacity: [0, 1, 0] }} transition={{ repeat: Infinity, duration: 1, delay: 0 }} className="w-1 h-1 rounded-full bg-gray-400" />
                      <motion.div animate={{ opacity: [0, 1, 0] }} transition={{ repeat: Infinity, duration: 1, delay: 0.2 }} className="w-1 h-1 rounded-full bg-gray-400" />
                      <motion.div animate={{ opacity: [0, 1, 0] }} transition={{ repeat: Infinity, duration: 1, delay: 0.4 }} className="w-1 h-1 rounded-full bg-gray-400" />
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Input */}
            <div className="p-4 bg-white border-t border-gray-100">
              <div className="relative flex items-center">
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleSend()}
                  placeholder="Describe your perfect scent..."
                  className="w-full pl-6 pr-14 py-4 bg-gray-50 border-none rounded-2xl text-sm focus:ring-1 focus:ring-black placeholder:text-gray-400"
                />
                <button
                  disabled={isLoading || !input.trim()}
                  onClick={handleSend}
                  className="absolute right-2 p-3 bg-black text-white rounded-xl hover:bg-mahogany disabled:opacity-30 transition-all flex items-center justify-center"
                >
                  <Send size={18} />
                </button>
              </div>
              <p className="mt-3 text-[9px] text-center text-gray-400 uppercase tracking-widest">
                Curated by Mubaraka Intelligence
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
