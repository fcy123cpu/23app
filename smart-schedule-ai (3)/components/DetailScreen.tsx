
import React, { useState, useRef } from 'react';
import { Task } from '../types';

interface DetailScreenProps {
  date: Date;
  tasks: Task[];
  onBack: () => void;
  onToggleTask: (id: string) => void;
  onToggleUrgent: (id: string) => void;
  onEditTask: (task: Task) => void;
  onDeleteTask: (id: string) => void;
}

const DetailScreen: React.FC<DetailScreenProps> = ({ 
  date, 
  tasks, 
  onBack, 
  onToggleTask, 
  onToggleUrgent,
  onEditTask, 
  onDeleteTask 
}) => {
  const formattedDate = `${date.getMonth() + 1}月${date.getDate()}日`;
  const sortedTasks = [...tasks].sort((a, b) => a.time.localeCompare(b.time));

  // Swipe logic
  const [swipeData, setSwipeData] = useState<{ id: string | null; offset: number; isSticky: boolean }>({ id: null, offset: 0, isSticky: false });
  const startX = useRef<number>(0);
  const startY = useRef<number>(0);
  const isHorizontalSwipe = useRef<boolean | null>(null);
  const swipeThreshold = 80;
  const maxRightOffset = 140;
  const maxLeftOffset = -140;

  const onTouchStart = (e: React.TouchEvent, taskId: string) => {
    startX.current = e.touches[0].clientX;
    startY.current = e.touches[0].clientY;
    isHorizontalSwipe.current = null;
    setSwipeData({ id: taskId, offset: 0, isSticky: false });
  };

  const onTouchMove = (e: React.TouchEvent) => {
    if (!swipeData.id) return;
    const currentX = e.touches[0].clientX;
    const currentY = e.touches[0].clientY;
    const diffX = currentX - startX.current;
    const diffY = currentY - startY.current;

    if (isHorizontalSwipe.current === null) {
      if (Math.abs(diffX) > 10 || Math.abs(diffY) > 10) {
        isHorizontalSwipe.current = Math.abs(diffX) > Math.abs(diffY);
      }
    }

    if (isHorizontalSwipe.current === true) {
      if (e.cancelable) e.preventDefault();
      const clampedOffset = Math.max(maxLeftOffset, Math.min(diffX, maxRightOffset));
      setSwipeData(prev => ({ ...prev, offset: clampedOffset }));
    }
  };

  const onTouchEnd = () => {
    if (swipeData.id) {
      if (swipeData.offset >= swipeThreshold) {
        onToggleTask(swipeData.id);
      } else if (swipeData.offset <= -swipeThreshold) {
        onToggleUrgent(swipeData.id);
      }
      setSwipeData({ id: null, offset: 0, isSticky: false });
    }
  };

  const handleDeleteClick = (e: React.MouseEvent, taskId: string) => {
    e.stopPropagation();
    if (confirm('确定要删除此任务吗？')) {
      onDeleteTask(taskId);
    }
  };

  const getReminderText = (mins: number) => {
    if (mins === 0) return '准时提醒';
    if (mins < 60) return `${mins} 分钟前提醒`;
    return `${mins / 60} 小时前提醒`;
  };

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden select-none">
      <div className="bg-[#2E5B88] text-white pt-12 pb-6 px-6 rounded-b-[32px] shadow-lg z-10">
        <div className="flex items-center gap-4">
          <button onClick={onBack} className="p-2 -ml-2 rounded-full hover:bg-white/10 transition-colors">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <h1 className="text-2xl font-bold">{formattedDate} 日程</h1>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar px-6 pt-8 pb-24">
        {sortedTasks.length > 0 ? (
          <div className="relative">
            <div className="absolute left-[2.4rem] top-2 bottom-2 w-[2px] dashed-line opacity-30" />
            
            <div className="space-y-10">
              {sortedTasks.map((task) => (
                <div key={task.id} className="flex gap-6 items-start relative z-10">
                  <div className="flex flex-col items-center">
                    <span className="text-xs font-bold text-[#2E5B88] mb-2 bg-[#F7F9FC] py-1 px-2 rounded-lg">
                      {task.time.split(' ')[0]}
                    </span>
                    <div className={`w-6 h-6 rounded-full border-4 border-white shadow-sm flex items-center justify-center transition-all duration-300
                      ${task.completed ? 'bg-[#FFD54F]' : task.isUrgent ? 'bg-red-500 scale-110 shadow-red-200 shadow-md' : 'bg-[#2E5B88]'}
                    `}>
                      {task.completed ? (
                        <svg className="w-3 h-3 text-white animate-check-bounce" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                        </svg>
                      ) : task.isUrgent ? (
                        <span className="text-[8px] text-white font-black">!</span>
                      ) : null}
                    </div>
                  </div>

                  <div className="flex-1 relative overflow-hidden rounded-[24px] bg-[#F1F4F8]">
                    <div 
                      className={`absolute inset-y-0 left-0 flex items-center px-8 transition-all duration-150 rounded-l-[24px]
                        ${task.completed ? 'bg-orange-400' : 'bg-green-500'}
                        ${swipeData.id === task.id && swipeData.offset > 0 ? 'opacity-100' : 'opacity-0'}
                      `}
                      style={{ width: `${Math.max(0, swipeData.id === task.id ? swipeData.offset : 0)}px` }}
                    >
                      <div className="flex flex-col items-center text-white whitespace-nowrap">
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d={task.completed ? "M6 18L18 6M6 6l12 12" : "M5 13l4 4L19 7"} />
                        </svg>
                        <span className="text-[10px] font-black uppercase mt-1">
                           {task.completed ? '撤销完成' : '标记完成'}
                        </span>
                      </div>
                    </div>

                    <div 
                      className={`absolute inset-y-0 right-0 flex items-center justify-end px-8 transition-all duration-150 rounded-r-[24px]
                        ${task.isUrgent ? 'bg-gray-400' : 'bg-red-500'}
                        ${swipeData.id === task.id && swipeData.offset < 0 ? 'opacity-100' : 'opacity-0'}
                      `}
                      style={{ width: `${Math.max(0, swipeData.id === task.id ? -swipeData.offset : 0)}px` }}
                    >
                      <div className="flex flex-col items-center text-white whitespace-nowrap">
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                        </svg>
                        <span className="text-[10px] font-black uppercase mt-1">
                          {task.isUrgent ? '普通任务' : '标记加急'}
                        </span>
                      </div>
                    </div>

                    <div 
                      onTouchStart={(e) => onTouchStart(e, task.id)}
                      onTouchMove={onTouchMove}
                      onTouchEnd={onTouchEnd}
                      onDoubleClick={() => onEditTask(task)}
                      style={{ 
                        transform: swipeData.id === task.id ? `translateX(${swipeData.offset}px)` : 'translateX(0px)',
                        transition: swipeData.id === task.id ? 'none' : 'transform 0.4s cubic-bezier(0.18, 0.89, 0.32, 1.28)'
                      }}
                      className={`relative z-10 bg-white p-6 shadow-sm cursor-pointer border-l-[8px] rounded-[24px] transition-all
                        ${task.completed ? 'border-[#FFD54F] opacity-60' : task.isUrgent ? 'border-red-500 bg-red-50/20' : 'border-[#2E5B88]'}
                      `}
                    >
                      <div className="flex justify-between items-start mb-2">
                        <div className="flex flex-col pr-8">
                          {task.isUrgent && !task.completed && (
                            <span className="text-[10px] font-black text-red-500 uppercase tracking-widest mb-1 flex items-center gap-1">
                              <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
                              URGENT 加急
                            </span>
                          )}
                          <h3 className={`font-bold text-lg leading-tight transition-all duration-300 ${task.completed ? 'line-through text-gray-400' : 'text-gray-800'}`}>
                            {task.title}
                          </h3>
                        </div>
                        {/* Direct Delete Icon */}
                        <button 
                          onClick={(e) => handleDeleteClick(e, task.id)}
                          className="absolute top-4 right-4 p-2 text-gray-300 hover:text-red-500 transition-colors"
                        >
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                             <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                        </button>
                      </div>

                      {task.reminderMinutes !== undefined && !task.completed && (
                        <div className="flex items-center gap-1 text-[10px] font-bold text-[#FFD54F] bg-yellow-50 px-2 py-1 rounded-full border border-yellow-100 w-fit mb-2">
                          <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                            <path d="M10 2a6 6 0 00-6 6v3.586l-.707.707A1 1 0 004 14h12a1 1 0 00.707-1.707L16 11.586V8a6 6 0 00-6-6zM10 18a3 3 0 01-3-3h6a3 3 0 01-3 3z" />
                          </svg>
                          {getReminderText(task.reminderMinutes)}
                        </div>
                      )}

                      <p className={`text-sm leading-relaxed mb-4 transition-all duration-300 ${task.completed ? 'text-gray-400' : 'text-gray-600'}`}>
                        {task.description}
                      </p>
                      
                      <div className="flex justify-between items-center border-t border-gray-50 pt-3">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-[#2E5B88]/60">
                           <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                          </svg>
                          <span>{task.time}</span>
                        </div>
                        <div className="flex items-center gap-1 text-[10px] font-black text-[#2E5B88]/30 uppercase tracking-widest">
                          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                          </svg>
                          <span>双击修改</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="h-full flex flex-col items-center justify-center text-gray-400 text-center px-12 animate-in fade-in duration-700">
            <div className="w-24 h-24 bg-white rounded-[40px] shadow-sm flex items-center justify-center mb-6">
               <svg className="w-12 h-12 text-gray-100" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
            </div>
            <p className="text-xl font-bold text-gray-800 mb-2">今天真是轻松的一天</p>
            <p className="text-sm leading-relaxed text-gray-400">没有任何琐碎安排。</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default DetailScreen;
