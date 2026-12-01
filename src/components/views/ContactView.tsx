import { motion } from 'motion/react';
import { Mail, Phone, MapPin, Send } from 'lucide-react';

export function ContactView() {
  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="pt-32 pb-24 max-w-5xl mx-auto px-4"
    >
      <div className="text-center mb-16">
        <h1 className="text-4xl md:text-5xl font-serif italic mb-4">Contact Us</h1>
        <p className="text-gray-500 max-w-xl mx-auto">
          Whether you're seeking a specific fragrance or need assistance with an order, our concierge team is at your service.
        </p>
      </div>
      
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
        {/* Contact Info */}
        <div className="space-y-8">
          <div className="flex gap-6">
            <div className="w-12 h-12 rounded-full bg-cream flex items-center justify-center flex-shrink-0">
              <Mail size={20} className="text-mahogany" />
            </div>
            <div>
              <h3 className="font-bold uppercase tracking-widest text-xs mb-1">Email Us</h3>
              <p className="text-gray-600 text-sm">concierge@mubaraka.com</p>
              <p className="text-gray-400 text-[10px] mt-1">Response time: Within 24-48 hours</p>
            </div>
          </div>

          <div className="flex gap-6">
            <div className="w-12 h-12 rounded-full bg-cream flex items-center justify-center flex-shrink-0">
              <Phone size={20} className="text-mahogany" />
            </div>
            <div>
              <h3 className="font-bold uppercase tracking-widest text-xs mb-1">Call & WhatsApp</h3>
              <p className="text-gray-600 text-sm font-mono">+971 54 402 9088</p>
              <p className="text-gray-600 text-sm font-mono">+971 58 120 7815</p>
              <div className="mt-3 space-y-1">
                <p className="text-gray-400 text-[10px] uppercase font-bold tracking-tighter">Mon - Sat</p>
                <p className="text-gray-500 text-[10px]">09:30 AM - 02:00 PM</p>
                <p className="text-gray-500 text-[10px]">05:00 PM - 09:30 PM</p>
                <p className="text-gray-400 text-[10px] uppercase font-bold tracking-tighter mt-2">Friday</p>
                <p className="text-gray-500 text-[10px]">09:30 AM - 12:15 PM</p>
                <p className="text-gray-500 text-[10px]">05:00 PM - 09:30 PM</p>
                <p className="text-red-400 text-[10px] uppercase font-bold tracking-tighter mt-2">Sunday: Closed</p>
              </div>
            </div>
          </div>

          <div className="flex gap-6">
            <div className="w-12 h-12 rounded-full bg-cream flex items-center justify-center flex-shrink-0">
              <MapPin size={20} className="text-mahogany" />
            </div>
            <div>
              <h3 className="font-bold uppercase tracking-widest text-xs mb-1">Visit Our Studio</h3>
              <p className="text-gray-600 text-sm">Dubai Design District, Building 4</p>
              <p className="text-gray-600 text-sm">Dubai, United Arab Emirates</p>
            </div>
          </div>
        </div>

        {/* Contact Form */}
        <div className="lg:col-span-2 bg-cream p-8 md:p-12 rounded-[2rem]">
          <form className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-[10px] font-bold uppercase tracking-[0.2em] text-gray-500 ml-1">Full Name</label>
                <input 
                  type="text" 
                  placeholder="Your Name"
                  className="w-full bg-white border-none rounded-2xl px-6 py-4 text-sm focus:ring-1 focus:ring-mahogany"
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-bold uppercase tracking-[0.2em] text-gray-500 ml-1">Email Address</label>
                <input 
                  type="email" 
                  placeholder="hello@example.com"
                  className="w-full bg-white border-none rounded-2xl px-6 py-4 text-sm focus:ring-1 focus:ring-mahogany"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-bold uppercase tracking-[0.2em] text-gray-500 ml-1">Subject</label>
              <select className="w-full bg-white border-none rounded-2xl px-6 py-4 text-sm focus:ring-1 focus:ring-mahogany appearance-none">
                <option>General Inquiry</option>
                <option>Order Support</option>
                <option>Wholesale</option>
                <option>Press & Media</option>
              </select>
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-bold uppercase tracking-[0.2em] text-gray-500 ml-1">Your Message</label>
              <textarea 
                rows={5}
                placeholder="How can we assist you today?"
                className="w-full bg-white border-none rounded-2xl px-6 py-4 text-sm focus:ring-1 focus:ring-mahogany resize-none"
              />
            </div>

            <button className="w-full bg-black text-white py-5 rounded-2xl text-[10px] font-bold uppercase tracking-[0.4em] flex items-center justify-center gap-3 hover:bg-mahogany transition-colors group">
              Send Message
              <Send size={14} className="group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" />
            </button>
          </form>
        </div>
      </div>
    </motion.div>
  );
}
