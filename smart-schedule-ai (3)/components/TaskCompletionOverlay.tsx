
import React, { useState, useRef, useEffect } from 'react';
import { Task } from '../types';

interface TaskCompletionOverlayProps {
  task: Task | null;
  onClose: () => void;
  onComplete: (taskId: string) => void;
  isDarkMode: boolean;
}

const TaskCompletionOverlay: React.FC<TaskCompletionOverlayProps> = ({ task, onClose, onComplete, isDarkMode }) => {
  const [sliderPos, setSliderPos] = useState(0);
  const [isFinished, setIsFinished] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const isDragging = useRef(false);

  useEffect(() => {
    if (task) {
      setSliderPos(0);
      setIsFinished(false);
    }
  }, [task]);

  if (!task) return null;

  const handleStart = (e: React.MouseEvent | React.TouchEvent) => {
    isDragging.current = true;
  };

  const handleMove = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isDragging.current || !containerRef.current || isFinished) return;

    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const rect = containerRef.current.getBoundingClientRect();
    const width = rect.width - 64; // Button width is 48px + padding
    let newPos = clientX - rect.left - 24; // Center the touch

    newPos = Math.max(0, Math.min(newPos, width));
    setSliderPos(newPos);

    if (newPos >= width * 0.95) {
      setIsFinished(true);
      setSliderPos(width);
      setTimeout(() => {
        onComplete(task.id);
        onClose();
      }, 400);
    }
  };

  const handleEnd = () => {
    isDragging.current = false;
    if (!isFinished) {
      setSliderPos(0);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center px-6">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-md" onClick={onClose} />
      
      <div 
        className={`relative w-full max-w-sm rounded-[32px] p-8 shadow-2xl transition-all scale-in-center ${isDarkMode ? 'bg-[#1C1C1E] text-white' : 'bg-white text-gray-900'}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex flex-col items-center text-center mb-8">
          <div className={`w-16 h-16 rounded-2xl flex items-center justify-center mb-4 ${isDarkMode ? 'bg-white/10' : 'bg-[#2E5B88]/10'}`}>
            <svg className="w-8 h-8 text-[#2E5B88]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
            </svg>
          </div>
          <h2 className="text-xl font-bold mb-2">{task.title}</h2>
          <p className="text-sm text-gray-500 line-clamp-2">{task.description}</p>
          <div className="mt-2 px-3 py-1 rounded-full bg-gray-100 text-[#2E5B88] text-xs font-bold">
            {task.time}
          </div>
        </div>

        {/* Slider Component */}
        <div className="relative group">
          <div 
            ref={containerRef}
            className={`h-16 rounded-full relative flex items-center px-2 overflow-hidden transition-colors ${isDarkMode ? 'bg-white/5' : 'bg-gray-100'}`}
            onMouseMove={handleMove}
            onMouseUp={handleEnd}
            onMouseLeave={handleEnd}
            onTouchMove={handleMove}
            onTouchEnd={handleEnd}
          >
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <span className={`text-xs font-black uppercase tracking-widest transition-opacity ${sliderPos > 20 ? 'opacity-0' : 'opacity-30'}`}>
                右滑标记完成
              </span>
            </div>

            {/* Progress Track */}
            <div 
              className="absolute left-0 top-0 bottom-0 bg-[#2E5B88]/20 transition-all"
              style={{ width: `${sliderPos + 32}px` }}
            />

            {/* Slider Button */}
            <div 
              onMouseDown={handleStart}
              onTouchStart={handleStart}
              style={{ transform: `translateX(${sliderPos}px)` }}
              className={`w-12 h-12 rounded-full flex items-center justify-center cursor-grab active:cursor-grabbing shadow-lg transition-colors z-10 ${isFinished ? 'bg-green-500' : 'bg-[#2E5B88] text-white'}`}
            >
              {isFinished ? (
                <svg className="w-6 h-6 animate-check-bounce" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                </svg>
              ) : (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M13 5l7 7-7 7M5 5l7 7-7 7" />
                </svg>
              )}
            </div>
          </div>
        </div>

        <button 
          onClick={onClose}
          className="w-full mt-6 py-3 text-sm font-bold text-gray-400 hover:text-gray-600 transition-colors"
        >
          取消
        </button>
      </div>
    </div>
  );
};

export default TaskCompletionOverlay;
