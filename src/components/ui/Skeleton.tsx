import { motion } from 'motion/react';
import { cn } from '../../lib/utils';

interface SkeletonProps {
  className?: string;
  key?: string | number;
}

export function Skeleton({ className }: SkeletonProps) {
  return (
    <div 
      className={cn(
        "relative overflow-hidden bg-gray-100",
        className
      )} 
    >
      <motion.div
        initial={{ x: "-100%" }}
        animate={{ x: "100%" }}
        transition={{ 
          repeat: Infinity, 
          duration: 1.5, 
          ease: "linear" 
        }}
        className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent"
      />
    </div>
  );
}

export function ProductCardSkeleton() {
  return (
    <div className="relative">
      <div className="aspect-square bg-gray-50 overflow-hidden relative mb-4">
        <Skeleton className="w-full h-full" />
      </div>
      <div className="space-y-2">
        <Skeleton className="h-3 w-1/3" />
        <div className="flex justify-between items-center w-full">
          <Skeleton className="h-4 w-1/2" />
          <Skeleton className="h-4 w-1/4" />
        </div>
      </div>
    </div>
  );
}
