import { OptimizedImage } from '../ui/OptimizedImage';
import { Logo } from '../ui/Logo';
import { useRef, useState, useEffect } from 'react';
import { Play, Pause } from 'lucide-react';
import { Footer } from '../layout/Footer';
import { View } from '../../types';

interface LandingViewProps {
  onSelectRole: (role: 'consumer' | 'business') => void;
  navigateTo: (view: View) => void;
}

export function LandingView({ onSelectRole, navigateTo }: LandingViewProps) {
  const consumerVideoRef = useRef<HTMLVideoElement>(null);
  const businessVideoRef = useRef<HTMLVideoElement>(null);
  const [consumerHover, setConsumerHover] = useState(false);
  const [businessHover, setBusinessHover] = useState(false);
  const [videoErrors, setVideoErrors] = useState({ consumer: false, business: false });

  useEffect(() => {
    if (consumerHover) {
      consumerVideoRef.current?.play().catch(() => {});
      businessVideoRef.current?.pause();
    } else if (businessHover) {
      businessVideoRef.current?.play().catch(() => {});
      consumerVideoRef.current?.pause();
    } else {
      consumerVideoRef.current?.pause();
      businessVideoRef.current?.pause();
    }
  }, [consumerHover, businessHover]);

  return (
    <div className="absolute inset-0 z-[100] bg-black overflow-y-auto">
      {/* Role Selection Hero Section */}
      <div className="relative h-screen flex flex-col md:flex-row overflow-hidden">
        {/* For You Section */}
        <div 
          className="relative flex-1 group cursor-pointer overflow-hidden"
          onMouseEnter={() => setConsumerHover(true)}
          onMouseLeave={() => setConsumerHover(false)}
          onClick={() => onSelectRole('consumer')}
        >
          <div className="absolute inset-0">
            {!videoErrors.consumer ? (
              <video
                ref={consumerVideoRef}
                src="https://ik.imagekit.io/fy8fm0juh/Mubaraka.mov/ik-video.mp4?updatedAt=1777665792928"
                className="w-full h-full object-cover"
                loop
                muted
                playsInline
                onError={() => setVideoErrors(prev => ({ ...prev, consumer: true }))}
              />
            ) : (
              <OptimizedImage 
                src="https://ik.imagekit.io/fy8fm0juh/magnific_increase-the-quality-of-t_2902529442.png?updatedAt=1777628571085" 
                alt="Personal Experience" 
                aspectRatio="h-full"
                className="w-full h-full object-cover"
              />
            )}
            {/* Extremely dark overlay that lightens slightly on hover */}
            <div className="absolute inset-0 bg-black/95 group-hover:bg-black/80 transition-colors duration-500" />
          </div>
          
          {/* Play/Pause indicator bottom left */}
          <div className="absolute bottom-8 left-8 z-30 flex items-center gap-3">
            <div className="w-8 h-8 rounded-md border border-white/5 flex items-center justify-center text-white/5 group-hover:text-white/40 group-hover:border-white/20 transition-all duration-500">
              {consumerHover ? <Play size={12} fill="currentColor" /> : <Pause size={12} fill="currentColor" />}
            </div>
          </div>

          <div className="relative h-full flex flex-col items-center justify-center md:justify-end md:pb-20 text-center px-6">
            <div className="space-y-2 md:space-y-4">
              <h2 className="text-white/30 group-hover:text-white/90 text-3xl font-serif tracking-normal font-light transition-all duration-500">
                For You
              </h2>
              <div className="inline-block relative group/link">
                <span className="text-white/30 text-[10px] md:text-xs tracking-wide font-bold group-hover:text-white/90 group-hover/link:text-white transition-colors duration-500">
                  Shop now
                </span>
                <div className="absolute -bottom-[1px] left-0 w-full h-[0.5px] bg-white/10 group-hover:bg-white/90 group-hover/link:bg-white transition-colors duration-500" />
              </div>
            </div>
          </div>
        </div>

        {/* For Businesses Section */}
        <div 
          className="relative flex-1 group cursor-pointer overflow-hidden"
          onMouseEnter={() => setBusinessHover(true)}
          onMouseLeave={() => setBusinessHover(false)}
          onClick={() => onSelectRole('business')}
        >
          <div className="absolute inset-0">
            {!videoErrors.business ? (
              <video
                ref={businessVideoRef}
                src="https://ik.imagekit.io/fy8fm0juh/0504.mov/ik-video.mp4?updatedAt=1778308025821"
                className="w-full h-full object-cover"
                loop
                muted
                playsInline
                onError={() => setVideoErrors(prev => ({ ...prev, business: true }))}
              />
            ) : (
              <OptimizedImage 
                src="https://ik.imagekit.io/fy8fm0juh/magnific_change-the-background-of-_2918053492.png?updatedAt=1777908687110" 
                alt="Business Experience" 
                aspectRatio="h-full"
                className="w-full h-full object-cover"
              />
            )}
            {/* Extremely dark overlay that lightens slightly on hover */}
            <div className="absolute inset-0 bg-black/95 group-hover:bg-black/80 transition-colors duration-500" />
          </div>

          {/* Play/Pause indicator bottom left of this half */}
          <div className="absolute bottom-8 left-8 z-30 flex items-center gap-3">
            <div className="w-8 h-8 rounded-md border border-white/5 flex items-center justify-center text-white/5 group-hover:text-white/40 group-hover:border-white/20 transition-all duration-500">
              {businessHover ? <Play size={12} fill="currentColor" /> : <Pause size={12} fill="currentColor" />}
            </div>
          </div>

          <div className="relative h-full flex flex-col items-center justify-center md:justify-end md:pb-20 text-center px-6">
            <div className="space-y-2 md:space-y-4">
              <h2 className="text-white/30 group-hover:text-white/90 text-3xl font-serif tracking-normal font-light transition-all duration-500">
                For Businesses
              </h2>
              <div className="inline-block relative group/link">
                <span className="text-white/30 text-[10px] md:text-xs tracking-wide font-bold group-hover:text-white/90 group-hover/link:text-white transition-colors duration-500">
                  Shop now
                </span>
                <div className="absolute -bottom-[1px] left-0 w-full h-[0.5px] bg-white/10 group-hover:bg-white/90 group-hover/link:bg-white transition-colors duration-500" />
              </div>
            </div>
          </div>
        </div>

        {/* Centered Logo Overlay */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-20">
          <div className="text-white flex flex-col items-center">
            <Logo className="w-20 h-20 md:w-32 md:h-32 opacity-100" />
          </div>
        </div>

        {/* Decorative vertical line (center divider) */}
        <div className="absolute left-1/2 top-1/4 bottom-1/4 w-[1px] bg-white/5 hidden md:block z-10" />
      </div>

      <Footer navigateTo={navigateTo} />
    </div>
  );
}
