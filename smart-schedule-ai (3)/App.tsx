
import React, { useState, useEffect, useRef } from 'react';
import { Task, ViewState } from './types';
import HomeScreen from './components/HomeScreen';
import DetailScreen from './components/DetailScreen';
import SettingsScreen from './components/SettingsScreen';
import AIPlanningDrawer, { DrawerMode } from './components/AIPlanningDrawer';
import TaskCompletionOverlay from './components/TaskCompletionOverlay';
import { dbService } from './services/dbService';

const App: React.FC = () => {
  const [view, setView] = useState<ViewState>('HOME');
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [tasks, setTasks] = useState<Task[]>([]);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [drawerMode, setDrawerMode] = useState<DrawerMode>('CREATE');
  
  const [focusedTask, setFocusedTask] = useState<Task | null>(null);
  const [wallpaper, setWallpaper] = useState<string | null>(null);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [notificationsEnabled, setNotificationsEnabled] = useState(false);
  const notifiedTasksRef = useRef<Set<string>>(new Set());

  // 初始化本地数据库并拉取历史数据
  useEffect(() => {
    const initApp = async () => {
      try {
        await dbService.init();
        const storedTasks = await dbService.getAllTasks();
        setTasks(storedTasks);
      } catch (err) {
        console.error("本地数据库初始化失败:", err);
      }

      const savedNotif = localStorage.getItem('notifications_enabled');
      if (savedNotif === 'true' && Notification.permission === 'granted') {
        setNotificationsEnabled(true);
      }
    };
    initApp();
  }, []);

  useEffect(() => {
    localStorage.setItem('notifications_enabled', notificationsEnabled.toString());
  }, [notificationsEnabled]);

  // 系统提醒逻辑
  useEffect(() => {
    if (!notificationsEnabled || typeof Notification === 'undefined' || Notification.permission !== 'granted') return;

    const interval = setInterval(() => {
      const now = new Date();
      const todayStr = now.toISOString().split('T')[0];

      tasks.forEach(task => {
        if (task.completed || task.date !== todayStr || notifiedTasksRef.current.has(task.id)) return;

        try {
          const startTimeStr = task.time.split(' - ')[0];
          const [hours, minutes] = startTimeStr.split(':').map(Number);
          
          const taskTime = new Date(now);
          taskTime.setHours(hours, minutes, 0, 0);

          const reminderMins = task.reminderMinutes || 0;
          const reminderTime = new Date(taskTime.getTime() - (reminderMins * 60000));

          if (now >= reminderTime && now < new Date(reminderTime.getTime() + 60000)) {
            new Notification(`智能日程提醒: ${task.title}`, {
              body: `${task.time} ${task.description}`,
              icon: 'https://cdn-icons-png.flaticon.com/512/3652/3652191.png',
              tag: task.id
            });
            notifiedTasksRef.current.add(task.id);
          }
        } catch (e) {
          console.error("提醒解析错误", e);
        }
      });
    }, 15000);

    return () => clearInterval(interval);
  }, [tasks, notificationsEnabled]);

  const handleToggleNotifications = async () => {
    if (!notificationsEnabled) {
      if (typeof Notification === 'undefined') {
        alert("您的浏览器不支持系统通知。");
        return;
      }
      
      const permission = await Notification.requestPermission();
      if (permission === 'granted') {
        setNotificationsEnabled(true);
        new Notification("通知权限已开启", { body: "当有重要行程时，您将收到系统提醒。" });
      } else {
        alert("需要系统通知权限才能实现提醒功能，请在浏览器设置中开启。");
      }
    } else {
      setNotificationsEnabled(false);
    }
  };

  /**
   * 当 AI 生成新任务或手动添加任务时
   */
  const onTasksGenerated = async (newGeneratedTasks: any[]) => {
    const newTasks: Task[] = newGeneratedTasks.map((gt, idx) => ({
      id: Date.now().toString() + idx,
      ...gt,
      completed: false,
      date: selectedDate.toISOString().split('T')[0]
    }));
    
    // 更新状态
    setTasks(prev => [...prev, ...newTasks]);
    
    // 批量保存至本地数据库
    await Promise.all(newTasks.map(t => dbService.saveTask(t)));
  };

  /**
   * 更新现有任务并持久化至本地
   */
  const updateTask = async (updatedTask: Task) => {
    setTasks(prev => prev.map(t => t.id === updatedTask.id ? updatedTask : t));
    await dbService.saveTask(updatedTask); // 同步到 IndexedDB
    setEditingTask(null);
    notifiedTasksRef.current.delete(updatedTask.id);
  };

  /**
   * 切换任务完成状态
   */
  const toggleTask = async (taskId: string) => {
    const task = tasks.find(t => t.id === taskId);
    if (task) {
      const updated = { ...task, completed: !task.completed };
      setTasks(prev => prev.map(t => t.id === taskId ? updated : t));
      await dbService.saveTask(updated); // 同步到本地
    }
  };

  /**
   * 切换任务紧急状态
   */
  const toggleUrgent = async (taskId: string) => {
    const task = tasks.find(t => t.id === taskId);
    if (task) {
      const updated = { ...task, isUrgent: !task.isUrgent };
      setTasks(prev => prev.map(t => t.id === taskId ? updated : t));
      await dbService.saveTask(updated); // 同步到本地
    }
  };

  /**
   * 从本地删除任务
   */
  const deleteTask = async (taskId: string) => {
    setTasks(prev => prev.filter(t => t.id !== taskId));
    await dbService.deleteTask(taskId); // 同步到本地
    if (editingTask?.id === taskId) setEditingTask(null);
    notifiedTasksRef.current.delete(taskId);
  };

  /**
   * 清除所有本地数据（隐私擦除）
   */
  const handleClearMemory = async () => {
    if (confirm('确定要清除所有本地数据库日程吗？此操作不可逆且将删除您在当前浏览器上的所有数据副本。')) {
      await dbService.clearAll();
      setTasks([]);
      alert('本地数据已安全擦除。');
    }
  };

  const handleTaskClick = (task: Task) => {
    setFocusedTask(task);
  };

  const handleEditTask = (task: Task) => {
    setEditingTask(task);
    setDrawerMode('EDIT');
    setIsDrawerOpen(true);
  };

  const handleCreateNew = () => {
    setEditingTask(null);
    setDrawerMode('CREATE');
    setIsDrawerOpen(true);
  };

  return (
    <div className={`max-w-md mx-auto min-h-screen relative shadow-xl overflow-hidden flex flex-col transition-colors duration-500 ${isDarkMode ? 'bg-[#121212] text-white' : 'bg-[#F7F9FC] text-gray-900'}`}>
      {wallpaper && (
        <div className="absolute inset-0 z-0 bg-cover bg-center" style={{ backgroundImage: `url(${wallpaper})` }}>
           <div className={`absolute inset-0 ${isDarkMode ? 'bg-black/60' : 'bg-white/10'}`} />
        </div>
      )}

      <div className="relative z-10 flex-1 flex flex-col">
        {view === 'HOME' && (
          <HomeScreen 
            selectedDate={selectedDate} 
            onDateSelect={setSelectedDate}
            onDateDoubleClick={(d) => { setSelectedDate(d); setView('DETAIL'); }}
            onTaskClick={handleTaskClick}
            onToggleTask={toggleTask}
            onDeleteTask={deleteTask}
            onMonthChange={(offset) => {
              const newDate = new Date(selectedDate.getFullYear(), selectedDate.getMonth() + offset, 1);
              setSelectedDate(newDate);
            }}
            onOpenSettings={() => setView('SETTINGS')}
            tasks={tasks}
            onOpenAI={handleCreateNew}
            isDarkMode={isDarkMode}
          />
        )}
        {view === 'DETAIL' && (
          <DetailScreen 
            date={selectedDate} 
            tasks={tasks.filter(t => t.date === selectedDate.toISOString().split('T')[0])}
            onBack={() => setView('HOME')}
            onToggleTask={toggleTask}
            onToggleUrgent={toggleUrgent}
            onEditTask={handleEditTask}
            onDeleteTask={deleteTask}
          />
        )}
        {view === 'SETTINGS' && (
          <SettingsScreen 
            onBack={() => setView('HOME')} 
            currentWallpaper={wallpaper}
            onWallpaperChange={setWallpaper}
            isDarkMode={isDarkMode}
            setIsDarkMode={setIsDarkMode}
            notificationsEnabled={notificationsEnabled}
            onToggleNotifications={handleToggleNotifications}
            totalTasks={tasks.length}
            onClearMemory={handleClearMemory}
          />
        )}
      </div>

      {view === 'HOME' && (
        <button 
          onClick={handleCreateNew}
          className="fixed bottom-8 right-8 w-14 h-14 bg-[#2E5B88] text-white rounded-full shadow-lg flex items-center justify-center hover:scale-110 active:scale-90 transition-all z-40"
        >
          <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 6v6m0 0v6m0-6h6m-6 0H6" /></svg>
        </button>
      )}

      <AIPlanningDrawer 
        isOpen={isDrawerOpen} 
        onClose={() => setIsDrawerOpen(false)}
        selectedDate={selectedDate}
        editingTask={editingTask}
        mode={drawerMode}
        onTasksGenerated={onTasksGenerated}
        onTaskUpdated={updateTask}
        onDeleteTask={deleteTask}
        isDarkMode={isDarkMode}
        taskHistory={tasks}
      />

      <TaskCompletionOverlay 
        task={focusedTask}
        onClose={() => setFocusedTask(null)}
        onComplete={toggleTask}
        isDarkMode={isDarkMode}
      />
    </div>
  );
};

export default App;
