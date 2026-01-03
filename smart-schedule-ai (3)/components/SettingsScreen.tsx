
import React, { useState } from 'react';

interface SettingsScreenProps {
  onBack: () => void;
  currentWallpaper: string | null;
  onWallpaperChange: (url: string | null) => void;
  isDarkMode: boolean;
  setIsDarkMode: (val: boolean) => void;
  notificationsEnabled: boolean;
  onToggleNotifications: () => void;
  totalTasks?: number;
  onClearMemory?: () => void;
}

const PRESET_WALLPAPERS = [
  { id: 'none', label: '默认简约', url: null, color: '#F7F9FC' },
  { id: 'ocean', label: '深邃海洋', url: 'https://images.unsplash.com/photo-1518837695005-2083093ee35b?auto=format&fit=crop&q=80&w=800' },
  { id: 'sunset', label: '落日余晖', url: 'https://images.unsplash.com/photo-1475924156734-496f6cac6ec1?auto=format&fit=crop&q=80&w=800' },
  { id: 'forest', label: '森林秘境', url: 'https://images.unsplash.com/photo-1441974231531-c6227db76b6e?auto=format&fit=crop&q=80&w=800' },
  { id: 'abstract', label: '艺术抽象', url: 'https://images.unsplash.com/photo-1541701494587-cb58502866ab?auto=format&fit=crop&q=80&w=800' },
  { id: 'night', label: '寂静星空', url: 'https://images.unsplash.com/photo-1534796636912-3b95b3ab5986?auto=format&fit=crop&q=80&w=800' },
];

const SettingsScreen: React.FC<SettingsScreenProps> = ({ 
  onBack, 
  currentWallpaper, 
  onWallpaperChange, 
  isDarkMode, 
  setIsDarkMode,
  notificationsEnabled,
  onToggleNotifications,
  totalTasks = 0,
  onClearMemory
}) => {
  const [activeSubView, setActiveSubView] = useState<'MAIN' | 'WALLPAPER' | 'APK_INFO'>('MAIN');

  const cardBaseClass = isDarkMode ? 'bg-[#1C1C1E]/90' : 'bg-white/80';
  const textTitleClass = isDarkMode ? 'text-white' : 'text-gray-800';

  return (
    <div className="flex-1 flex flex-col bg-transparent animate-in slide-in-from-right duration-300">
      <div className="bg-[#2E5B88] text-white pt-12 pb-6 px-6 rounded-b-[32px] shadow-lg">
        <div className="flex items-center gap-4">
          <button onClick={onBack} className="p-2 -ml-2 rounded-full hover:bg-white/10 transition-colors">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <h1 className="text-2xl font-bold">智楚date 设置</h1>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {/* APK Status Card */}
        <div className="p-6 bg-gradient-to-br from-[#2E5B88] to-[#1e3d5c] rounded-[28px] text-white shadow-xl">
          <div className="flex items-center justify-between mb-4">
            <span className="text-[10px] font-black uppercase tracking-widest opacity-60">Android Integration</span>
            <div className="px-2 py-0.5 bg-green-500 rounded text-[9px] font-bold">已就绪</div>
          </div>
          <h3 className="text-lg font-bold">APK 打包元数据</h3>
          <p className="text-[11px] opacity-70 mt-1 leading-relaxed">
            当前项目已配置 TWA 协议，支持一键转化为安卓原生安装包。请查阅项目根目录下的 <code className="bg-white/10 px-1">APK_BUILD_INFO.md</code>。
          </p>
        </div>

        {/* Data Stats */}
        <div className="space-y-3">
          <h4 className="text-[10px] font-black text-[#2E5B88]/30 uppercase tracking-[0.15em] ml-4">本地数据仓库</h4>
          <div className={`${cardBaseClass} backdrop-blur-sm rounded-[24px] shadow-sm p-5`}>
            <div className="flex justify-between items-center mb-4">
              <span className={`font-bold text-sm ${textTitleClass}`}>已存行程条数</span>
              <span className="text-xl font-black text-[#2E5B88]">{totalTasks}</span>
            </div>
            <button onClick={onClearMemory} className="w-full py-3 rounded-xl bg-red-500/10 text-red-500 text-xs font-bold hover:bg-red-500/20 active:scale-95 transition-all">
              安全擦除本地数据
            </button>
          </div>
        </div>

        {/* Appearance Settings */}
        <div className="space-y-3">
          <h4 className="text-[10px] font-black text-[#2E5B88]/30 uppercase tracking-[0.15em] ml-4">系统偏好</h4>
          <div className={`${cardBaseClass} backdrop-blur-sm rounded-[24px] shadow-sm divide-y divide-gray-50/10`}>
             <button onClick={() => setActiveSubView('WALLPAPER')} className="w-full p-5 flex items-center justify-between text-left">
              <span className={`font-bold text-sm ${textTitleClass}`}>自定义主题背景</span>
              <svg className="w-4 h-4 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
            </button>
            <div className="p-5 flex items-center justify-between">
              <span className={`font-bold text-sm ${textTitleClass}`}>沉浸深色模式</span>
              <button onClick={() => setIsDarkMode(!isDarkMode)} className={`w-12 h-6 rounded-full relative transition-all duration-300 ${isDarkMode ? 'bg-[#2E5B88]' : 'bg-gray-300'}`}>
                <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${isDarkMode ? 'right-1' : 'left-1'}`} />
              </button>
            </div>
          </div>
        </div>

        {/* Build Version */}
        <div className="pt-6 pb-12 text-center">
          <p className="text-[10px] font-black text-[#2E5B88]/40 uppercase tracking-[0.2em]">智楚date · v1.7.5_APK_PREPARED</p>
          <p className="text-[9px] text-gray-400 mt-1">隐私 · 智能 · 本地</p>
        </div>
      </div>
    </div>
  );
};

export default SettingsScreen;
