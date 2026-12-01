import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Search, Package, MapPin, Calendar, CreditCard, ChevronRight, Loader2, AlertCircle } from 'lucide-react';
import { auth } from '../../lib/firebase';
import { orderService, OrderData } from '../../services/orderService';
import { format } from 'date-fns';

export const TrackingView: React.FC = () => {
  const [orderId, setOrderId] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [trackedOrder, setTrackedOrder] = useState<OrderData | null>(null);
  const [userOrders, setUserOrders] = useState<OrderData[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  useEffect(() => {
    const fetchHistory = async () => {
      if (auth.currentUser) {
        setLoadingHistory(true);
        try {
          const orders = await orderService.getUserOrders(auth.currentUser.uid);
          setUserOrders(orders);
        } catch (err) {
          console.error('Failed to fetch order history:', err);
        } finally {
          setLoadingHistory(false);
        }
      }
    };
    fetchHistory();
  }, []);

const handleTrack = async (e?: React.FormEvent, directId?: string) => {
    if (e) e.preventDefault();
    const targetId = directId || orderId;
    if (!targetId.trim()) return;

    setLoading(true);
    setError(null);
    setTrackedOrder(null);

    try {
      const order = await orderService.getOrder(targetId.trim());
      if (order) {
        setTrackedOrder(order);
        setOrderId(targetId.trim()); // Sync input with tracked ID
      } else {
        setError('Order not found. Please check your tracking ID.');
      }
    } catch (err) {
      setError('An error occurred while fetching the order.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const getStatusStep = (status: string) => {
    const steps = ['pending', 'processing', 'shipped', 'delivered'];
    return steps.indexOf(status);
  };

  const statusColors = {
    pending: 'bg-amber-50 text-amber-700 border border-amber-100',
    processing: 'bg-sky-50 text-sky-700 border border-sky-100',
    shipped: 'bg-indigo-50 text-indigo-700 border border-indigo-100',
    delivered: 'bg-emerald-50 text-emerald-700 border border-emerald-100',
  };

  return (
    <div className="min-h-screen bg-cream pt-32 pb-32 px-4 selection:bg-mahogany/10 selection:text-mahogany">
      <div className="max-w-4xl mx-auto">
        <header className="text-center mb-16">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="inline-block px-4 py-1.5 bg-mahogany text-cream text-[8px] uppercase tracking-[0.3em] font-bold mb-6 rounded-full"
          >
            Logistics & Delivery
          </motion.div>
          <motion.h1 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-4xl md:text-6xl font-serif font-bold text-[#1a1a1a] mb-6 uppercase tracking-[0.1em]"
          >
            Track Order
          </motion.h1>
          <motion.p 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-gray-500 max-w-lg mx-auto font-sans font-light tracking-wide leading-relaxed"
          >
            Enter your tracking ID to see the latest updates on your signature fragrance delivery.
          </motion.p>
        </header>

        {/* Track by ID Search */}
        <section className="bg-white rounded-[2rem] shadow-[0_32px_64px_-16px_rgba(0,0,0,0.08)] p-6 md:p-10 mb-16 border border-gray-100">
          <form onSubmit={(e) => handleTrack(e)} className="flex flex-col md:flex-row gap-5">
            <div className="flex-1 relative group">
              <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-mahogany transition-colors" size={20} strokeWidth={1.5} />
              <input 
                type="text" 
                placeholder="Enter Transaction ID (e.g. ord_123...)"
                value={orderId}
                onChange={(e) => setOrderId(e.target.value)}
                className="w-full pl-14 pr-6 py-5 bg-gray-50/50 border border-gray-100 rounded-2xl focus:outline-none focus:ring-2 focus:ring-mahogany/10 focus:bg-white transition-all font-mono text-[13px] tracking-wider placeholder:font-sans placeholder:tracking-normal"
              />
            </div>
            <button 
              type="submit"
              disabled={loading}
              className="bg-mahogany text-cream px-10 py-5 rounded-2xl font-bold uppercase tracking-[0.25em] text-[10px] hover:bg-black transition-all duration-500 shadow-lg shadow-mahogany/10 flex items-center justify-center gap-3 disabled:opacity-50"
            >
              {loading ? <Loader2 className="animate-spin" size={16} /> : (
                <>
                  Track Status
                  <ChevronRight size={14} />
                </>
              )}
            </button>
          </form>

          {error && (
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-6 flex items-center gap-3 text-red-600 text-[11px] font-medium bg-red-50/50 border border-red-100 p-4 rounded-xl uppercase tracking-wider"
            >
              <AlertCircle size={16} />
              {error}
            </motion.div>
          )}
        </section>

        <AnimatePresence mode="wait">
          {trackedOrder ? (
            <motion.div
              key="tracked-order"
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -40 }}
              className="bg-white rounded-[3rem] shadow-[0_64px_128px_-32px_rgba(0,0,0,0.1)] p-8 md:p-16 overflow-hidden relative border border-gray-50"
            >
              <button 
                onClick={() => setTrackedOrder(null)}
                className="absolute top-8 left-8 md:top-12 md:left-12 flex items-center gap-2 text-[9px] uppercase tracking-[0.3em] font-bold text-gray-400 hover:text-mahogany transition-colors"
              >
                <ChevronRight className="rotate-180" size={14} />
                {auth.currentUser ? 'Back to archive' : 'Clear search'}
              </button>

              <div className="flex flex-col items-center text-center mt-8 md:mt-0">
                <div className={`px-5 py-2.5 rounded-full text-[10px] uppercase font-bold tracking-[0.2em] mb-8 ${statusColors[trackedOrder.status]}`}>
                  {trackedOrder.status}
                </div>
                
                <div className="p-6 bg-mahogany/5 rounded-[2.5rem] text-mahogany mb-8">
                  <Package size={48} strokeWidth={1} />
                </div>
                
                <h2 className="text-3xl md:text-4xl font-serif font-bold text-[#1a1a1a] mb-3">Order #{trackedOrder.id?.slice(-8).toUpperCase()}</h2>
                <p className="text-[11px] uppercase tracking-[0.2em] text-gray-400 font-medium mb-12">
                  Initiated on {trackedOrder.createdAt ? format(trackedOrder.createdAt.toDate(), 'MMMM d, yyyy') : 'Recently'}
                </p>

                {/* Status Stepper */}
                <div className="w-full max-w-2xl px-4 mb-24 relative">
                  <div className="absolute left-0 right-0 top-1/2 -translate-y-1/2 h-[2px] bg-gray-100" />
                  <div 
                    className="absolute left-0 top-1/2 -translate-y-1/2 h-[2px] bg-mahogany transition-all duration-1000 ease-out" 
                    style={{ width: `${(getStatusStep(trackedOrder.status) / 3) * 100}%` }}
                  />
                  <div className="relative flex justify-between">
                    {['pending', 'processing', 'shipped', 'delivered'].map((step, i) => (
                      <div key={step} className="flex flex-col items-center">
                        <motion.div 
                          className={`w-10 h-10 rounded-full border-4 border-white shadow-xl flex items-center justify-center transition-all duration-700 relative z-10 ${i <= getStatusStep(trackedOrder.status) ? 'bg-mahogany' : 'bg-gray-100'}`}
                          animate={i === getStatusStep(trackedOrder.status) ? { scale: [1, 1.1, 1] } : {}}
                          transition={{ repeat: Infinity, duration: 2 }}
                        >
                          {i <= getStatusStep(trackedOrder.status) ? (
                            <div className="w-2.5 h-2.5 bg-white rounded-full shadow-inner" />
                          ) : (
                            <div className="w-2 h-2 bg-gray-300 rounded-full" />
                          )}
                        </motion.div>
                        <span className={`absolute -bottom-8 text-[9px] font-bold uppercase tracking-[0.2em] transition-colors duration-500 whitespace-nowrap ${i <= getStatusStep(trackedOrder.status) ? 'text-mahogany' : 'text-gray-300'}`}>
                          {step}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="w-full grid md:grid-cols-2 gap-16 pt-16 border-t border-gray-100 text-left">
                  <div className="space-y-8">
                    <div className="space-y-4">
                      <h3 className="text-[10px] font-bold uppercase tracking-[0.3em] text-gray-400 flex items-center gap-3">
                        <MapPin size={14} strokeWidth={1.5} /> Destination
                      </h3>
                      <div className="font-sans font-light text-[14px] leading-relaxed text-gray-900 space-y-1">
                        <p className="font-medium text-[16px] tracking-tight">{trackedOrder.shippingDetails.firstName} {trackedOrder.shippingDetails.lastName}</p>
                        <p className="text-gray-500">{trackedOrder.shippingDetails.address}</p>
                        <p className="text-gray-500 uppercase text-[12px] tracking-wider">{trackedOrder.shippingDetails.city}, {trackedOrder.shippingDetails.state} {trackedOrder.shippingDetails.zip}</p>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-8">
                    <div className="space-y-4 text-left">
                       <h3 className="text-[10px] font-bold uppercase tracking-[0.3em] text-gray-400 flex items-center gap-3">
                        <CreditCard size={14} strokeWidth={1.5} /> Allocation
                      </h3>
                      <div className="space-y-5">
                        {trackedOrder.items.map((item, i) => (
                          <div key={i} className="flex justify-between items-center group">
                            <div className="flex items-center gap-3">
                              <span className="text-[10px] font-bold text-mahogany w-6 h-6 rounded-full bg-mahogany/5 flex items-center justify-center">{item.quantity}</span>
                              <div className="space-y-0.5">
                                <p className="text-[13px] font-medium text-gray-900 tracking-tight">MB {item.name}</p>
                                <p className="text-[10px] text-gray-400 uppercase tracking-widest">{item.selectedVariant.size}</p>
                              </div>
                            </div>
                            <p className="font-mono text-[12px] text-gray-400 group-hover:text-mahogany transition-colors">{item.selectedVariant.price * item.quantity} AED</p>
                          </div>
                        ))}
                        <div className="pt-6 border-t border-gray-50 flex justify-between items-end">
                          <div>
                            <p className="text-[8px] font-bold uppercase tracking-[0.4em] text-gray-400 mb-1">Total Remittance</p>
                            <p className="text-[10px] text-gray-300 uppercase tracking-widest font-light">Inclusive of all taxes</p>
                          </div>
                          <p className="font-serif font-bold text-3xl text-mahogany tracking-tight">{trackedOrder.total} AED</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          ) : (
            auth.currentUser && (
              <motion.div
                key="order-history"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="space-y-10"
              >
                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <h2 className="text-3xl font-serif font-bold text-[#1a1a1a] uppercase tracking-[0.1em]">Voyage Archive</h2>
                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-[0.4em]">Chronological order history</p>
                  </div>
                  <div className="flex flex-col items-end">
                    <span className="text-[16px] font-serif font-bold text-mahogany">{userOrders.length}</span>
                    <span className="text-[7px] font-bold text-gray-400 uppercase tracking-widest">Recorded Ships</span>
                  </div>
                </div>

                {loadingHistory ? (
                  <div className="py-32 flex flex-col items-center justify-center text-gray-400 bg-white/50 rounded-[3rem] border border-dashed border-gray-200">
                    <Loader2 className="animate-spin mb-6 text-mahogany" size={40} strokeWidth={1} />
                    <p className="text-[9px] uppercase tracking-[0.4em] font-bold">Resurrecting records...</p>
                  </div>
                ) : userOrders.length > 0 ? (
                  <div className="grid gap-4">
                    {userOrders.map((order) => (
                      <motion.div
                        key={order.id}
                        initial={{ opacity: 0, x: -20 }}
                        whileInView={{ opacity: 1, x: 0 }}
                        viewport={{ once: true }}
                        whileHover={{ y: -5, boxShadow: "0 25px 50px -12px rgba(0,0,0,0.08)" }}
                        onClick={() => handleTrack(undefined, order.id)}
                        className="bg-white p-8 rounded-[2rem] border border-gray-50 shadow-[0_4px_24px_rgba(0,0,0,0.02)] transition-all cursor-pointer flex items-center justify-between group relative overflow-hidden"
                      >
                        <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-mahogany transition-transform -translate-x-full group-hover:translate-x-0 duration-500" />
                        
                        <div className="flex items-center gap-8">
                          <div className="w-14 h-14 bg-gray-50 rounded-2xl flex items-center justify-center text-gray-300 group-hover:bg-mahogany group-hover:text-cream transition-all duration-500">
                            <Package size={24} strokeWidth={1} />
                          </div>
                          <div>
                            <div className="flex items-center gap-4 mb-2">
                              <h3 className="font-serif font-bold text-lg text-gray-900 tracking-tight">#{order.id?.slice(-8).toUpperCase()}</h3>
                              <span className={`px-3 py-1 rounded-full text-[8px] uppercase font-bold tracking-[0.2em] ${statusColors[order.status]}`}>
                                {order.status}
                              </span>
                            </div>
                            <div className="flex items-center gap-4 text-[10px] text-gray-400 uppercase font-bold tracking-widest">
                              <span>{order.createdAt ? format(order.createdAt.toDate(), 'MMM d, yyyy') : 'Recent'}</span>
                              <span className="w-1 h-1 rounded-full bg-gray-200" />
                              <span>{order.items.reduce((sum, item) => sum + item.quantity, 0)} Units</span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-12">
                           <div className="text-right hidden sm:block">
                              <p className="text-[8px] uppercase tracking-[0.4em] text-gray-400 mb-1">Settlement</p>
                              <p className="font-serif font-bold text-xl text-mahogany">{order.total} AED</p>
                           </div>
                           <div className="w-10 h-10 rounded-full border border-gray-100 flex items-center justify-center text-gray-400 group-hover:bg-mahogany group-hover:text-cream group-hover:border-mahogany transition-all">
                             <ChevronRight size={18} />
                           </div>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-32 bg-white rounded-[3rem] border border-dashed border-gray-100">
                    <Package className="mx-auto mb-6 text-gray-200" size={48} strokeWidth={1} />
                    <p className="text-gray-400 font-medium uppercase tracking-[0.3em] text-[10px]">No logistics records found for your account.</p>
                  </div>
                )}
              </motion.div>
            )
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};
