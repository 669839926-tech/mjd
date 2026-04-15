import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Play, 
  Square, 
  RotateCcw, 
  Settings2, 
  Trophy, 
  Zap, 
  Timer, 
  Settings,
  ChevronRight,
  Volume2,
  VolumeX,
  Maximize2,
  Minimize2
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

type TrainingColor = 'red' | 'yellow' | 'blue' | 'green';

interface TrainingSettings {
  interval: number; // seconds
  duration: number; // seconds
  enabledColors: TrainingColor[];
  soundEnabled: boolean;
}

const COLOR_MAP: Record<TrainingColor, string> = {
  red: 'bg-[#FF3B30]',
  yellow: 'bg-[#FFD600]',
  blue: 'bg-[#007AFF]',
  green: 'bg-[#34C759]',
};

const COLOR_NAME_MAP: Record<TrainingColor, string> = {
  red: '红色',
  yellow: '黄色',
  blue: '蓝色',
  green: '绿色',
};

export default function AgilityLightApp() {
  const [settings, setSettings] = useState<TrainingSettings>({
    interval: 2.0,
    duration: 60,
    enabledColors: ['red', 'yellow', 'blue', 'green'],
    soundEnabled: true,
  });

  const [isRunning, setIsRunning] = useState(false);
  const [timeLeft, setTimeLeft] = useState(settings.duration);
  const [flashCount, setFlashCount] = useState(0);
  const [currentColor, setCurrentColor] = useState<TrainingColor | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [isFullScreen, setIsFullScreen] = useState(false);

  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const flashRef = useRef<NodeJS.Timeout | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);

  // Sound utility
  const playBeep = useCallback(() => {
    if (!settings.soundEnabled) return;
    
    if (!audioContextRef.current) {
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    
    const ctx = audioContextRef.current;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    gain.gain.setValueAtTime(0.1, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.1);
    
    osc.connect(gain);
    gain.connect(ctx.destination);
    
    osc.start();
    osc.stop(ctx.currentTime + 0.1);
  }, [settings.soundEnabled]);

  const startTraining = () => {
    setIsRunning(true);
    setTimeLeft(settings.duration);
    setFlashCount(0);
    setCurrentColor(null);
    
    // Resume audio context if suspended
    if (audioContextRef.current?.state === 'suspended') {
      audioContextRef.current.resume();
    }
  };

  const stopTraining = () => {
    setIsRunning(false);
    if (timerRef.current) clearInterval(timerRef.current);
    if (flashRef.current) clearTimeout(flashRef.current);
    setCurrentColor(null);
  };

  const resetTraining = () => {
    stopTraining();
    setTimeLeft(settings.duration);
    setFlashCount(0);
  };

  // Timer effect
  useEffect(() => {
    if (isRunning && timeLeft > 0) {
      timerRef.current = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            stopTraining();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isRunning, timeLeft]);

  // Flash effect
  useEffect(() => {
    if (isRunning && timeLeft > 0) {
      const triggerFlash = () => {
        const randomColor = settings.enabledColors[Math.floor(Math.random() * settings.enabledColors.length)];
        setCurrentColor(randomColor);
        setFlashCount((prev) => prev + 1);
        playBeep();
        
        // Clear color after a short duration (e.g., 0.5s or half the interval)
        const flashDuration = Math.min(500, (settings.interval * 1000) / 2);
        setTimeout(() => {
          setCurrentColor(null);
        }, flashDuration);

        flashRef.current = setTimeout(triggerFlash, settings.interval * 1000);
      };

      flashRef.current = setTimeout(triggerFlash, 500); // Initial delay
    } else {
      if (flashRef.current) clearTimeout(flashRef.current);
    }
    return () => {
      if (flashRef.current) clearTimeout(flashRef.current);
    };
  }, [isRunning, settings.interval, settings.enabledColors, playBeep]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const toggleColor = (color: TrainingColor) => {
    setSettings(prev => {
      const newColors = prev.enabledColors.includes(color)
        ? prev.enabledColors.filter(c => c !== color)
        : [...prev.enabledColors, color];
      
      // Ensure at least one color is selected
      if (newColors.length === 0) return prev;
      return { ...prev, enabledColors: newColors };
    });
  };

  return (
    <div className="min-h-screen bg-black text-white flex flex-col font-sans selection:bg-primary selection:text-black">
      {/* Full Screen Overlay */}
      <AnimatePresence>
        {isFullScreen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className={cn(
              "fixed inset-0 z-[100] flex flex-col items-center justify-center transition-colors duration-200",
              currentColor ? COLOR_MAP[currentColor] : "bg-black"
            )}
          >
            {/* Full Screen Controls */}
            <div className="absolute top-6 right-6 flex gap-4">
              <Button 
                variant="ghost" 
                size="icon" 
                className="rounded-full bg-black/20 backdrop-blur-md hover:bg-black/40 text-white"
                onClick={() => setIsFullScreen(false)}
              >
                <Minimize2 className="w-6 h-6" />
              </Button>
            </div>

            {/* Full Screen Stats */}
            <div className="absolute top-6 left-6 flex gap-6">
              <div className="bg-black/20 backdrop-blur-md px-4 py-2 rounded-xl border border-white/10 flex items-center gap-3">
                <Timer className="w-5 h-5 text-primary" />
                <span className="text-2xl font-mono font-black">{formatTime(timeLeft)}</span>
              </div>
              <div className="bg-black/20 backdrop-blur-md px-4 py-2 rounded-xl border border-white/10 flex items-center gap-3">
                <Zap className="w-5 h-5 text-primary" />
                <span className="text-2xl font-mono font-black">{flashCount}</span>
              </div>
            </div>

            {/* Color Display */}
            <AnimatePresence mode="wait">
              {currentColor ? (
                <motion.div
                  key={currentColor}
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 1.2, opacity: 0 }}
                  className="flex flex-col items-center gap-8"
                >
                  <div className="bg-black/30 backdrop-blur-md px-12 py-6 rounded-3xl border border-white/20 shadow-2xl">
                    <h2 className="text-6xl md:text-8xl font-black italic uppercase tracking-widest text-white">
                      {COLOR_NAME_MAP[currentColor]}
                    </h2>
                  </div>
                  <motion.div 
                    initial={{ scale: 0, opacity: 0.5 }}
                    animate={{ scale: 4, opacity: 0 }}
                    transition={{ duration: 0.5 }}
                    className="absolute w-64 h-64 border-8 border-white/20 rounded-full"
                  />
                </motion.div>
              ) : (
                <div className="text-center space-y-6">
                  {!isRunning && timeLeft === 0 ? (
                    <div className="space-y-4">
                      <Trophy className="text-primary w-24 h-24 mx-auto" />
                      <h3 className="text-4xl font-black italic uppercase">训练完成</h3>
                      <Button 
                        size="lg" 
                        className="bg-primary text-black font-black italic uppercase px-8 py-6 text-xl"
                        onClick={startTraining}
                      >
                        再来一次
                      </Button>
                    </div>
                  ) : isRunning ? (
                    <div className="flex flex-col items-center gap-4">
                      <div className="flex gap-3">
                        <div className="w-4 h-4 bg-primary rounded-full animate-bounce [animation-delay:-0.3s]" />
                        <div className="w-4 h-4 bg-primary rounded-full animate-bounce [animation-delay:-0.15s]" />
                        <div className="w-4 h-4 bg-primary rounded-full animate-bounce" />
                      </div>
                      <span className="text-white/30 font-black uppercase italic tracking-widest text-2xl">等待指令...</span>
                    </div>
                  ) : (
                    <Button 
                      size="lg" 
                      className="bg-primary text-black font-black italic uppercase px-12 py-8 text-3xl rounded-2xl"
                      onClick={startTraining}
                    >
                      <Play className="mr-3 h-10 w-10 fill-black" />
                      开始训练
                    </Button>
                  )}
                </div>
              )}
            </AnimatePresence>

            {/* Bottom Controls */}
            {isRunning && (
              <div className="absolute bottom-12">
                <Button 
                  variant="destructive" 
                  size="lg" 
                  className="h-20 px-12 text-2xl font-black italic uppercase rounded-2xl shadow-xl"
                  onClick={stopTraining}
                >
                  <Square className="mr-3 h-8 w-8 fill-white" />
                  停止
                </Button>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Header */}
      <header className="p-4 border-b border-white/10 flex items-center justify-between bg-black/50 backdrop-blur-md sticky top-0 z-50">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-primary rounded-lg flex items-center justify-center rotate-3 shadow-[0_0_15px_rgba(255,214,0,0.3)]">
            <Zap className="text-black w-6 h-6 fill-black" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold tracking-tighter uppercase italic">
              足球敏捷训练<span className="text-primary">系统</span>
            </h1>
            <p className="text-[10px] text-white/50 uppercase tracking-widest font-bold">Professional Youth Academy</p>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          <Button 
            variant="ghost" 
            size="icon" 
            className="rounded-full hover:bg-white/10"
            onClick={() => setSettings(s => ({ ...s, soundEnabled: !s.soundEnabled }))}
          >
            {settings.soundEnabled ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5 text-white/30" />}
          </Button>
          
          <Button 
            variant="ghost" 
            size="icon" 
            className="rounded-full hover:bg-white/10"
            onClick={() => setIsFullScreen(!isFullScreen)}
          >
            {isFullScreen ? <Minimize2 className="w-5 h-5" /> : <Maximize2 className="w-5 h-5" />}
          </Button>
          
          <Dialog open={showSettings} onOpenChange={setShowSettings}>
            <DialogTrigger render={<Button variant="ghost" size="icon" className="rounded-full hover:bg-white/10" />}>
              <Settings className="w-5 h-5" />
            </DialogTrigger>
            <DialogContent className="bg-[#121212] border-white/10 text-white max-w-md">
              <DialogHeader>
                <DialogTitle className="text-primary italic uppercase font-black text-2xl">训练设置</DialogTitle>
                <DialogDescription className="text-white/50">
                  根据训练需求调整敏捷灯参数
                </DialogDescription>
              </DialogHeader>
              
              <div className="space-y-8 py-4">
                {/* Interval Setting */}
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <Label className="text-sm font-bold uppercase tracking-wider">闪烁间隔 (秒)</Label>
                    <div className="flex items-center gap-2">
                      <Input 
                        type="number" 
                        value={settings.interval}
                        onChange={(e) => {
                          const val = parseFloat(e.target.value);
                          if (!isNaN(val)) setSettings(s => ({ ...s, interval: val }));
                        }}
                        className="w-20 bg-white/5 border-white/10 text-primary font-mono font-bold text-right"
                        step="0.1"
                        min="0.5"
                        max="5.0"
                      />
                      <span className="text-white/30 text-xs font-bold uppercase">s</span>
                    </div>
                  </div>
                  <Slider 
                    value={[settings.interval]} 
                    min={0.5} 
                    max={5.0} 
                    step={0.1}
                    onValueChange={(v) => {
                      const val = Array.isArray(v) ? v[0] : v;
                      if (typeof val === 'number') {
                        setSettings(s => ({ ...s, interval: val }));
                      }
                    }}
                    className="py-2"
                  />
                  <div className="flex justify-between text-[10px] text-white/30 font-bold uppercase">
                    <span>极速 (0.5s)</span>
                    <span>慢速 (5.0s)</span>
                  </div>
                </div>

                {/* Duration Setting */}
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <Label className="text-sm font-bold uppercase tracking-wider">训练时长 (秒)</Label>
                    <div className="flex items-center gap-2">
                      <Input 
                        type="number" 
                        value={settings.duration}
                        onChange={(e) => {
                          const val = parseInt(e.target.value);
                          if (!isNaN(val)) {
                            setSettings(s => ({ ...s, duration: val }));
                            if (!isRunning) setTimeLeft(val);
                          }
                        }}
                        className="w-20 bg-white/5 border-white/10 text-primary font-mono font-bold text-right"
                        step="10"
                        min="10"
                        max="600"
                      />
                      <span className="text-white/30 text-xs font-bold uppercase">s</span>
                    </div>
                  </div>
                  <Slider 
                    value={[settings.duration]} 
                    min={10} 
                    max={600} 
                    step={10}
                    onValueChange={(v) => {
                      const val = Array.isArray(v) ? v[0] : v;
                      if (typeof val === 'number') {
                        setSettings(s => ({ ...s, duration: val }));
                        if (!isRunning) setTimeLeft(val);
                      }
                    }}
                    className="py-2"
                  />
                  <div className="flex justify-between text-[10px] text-white/30 font-bold uppercase">
                    <span>短促 (10s)</span>
                    <span>耐力 (600s)</span>
                  </div>
                </div>

                {/* Colors Setting */}
                <div className="space-y-4">
                  <Label className="text-sm font-bold uppercase tracking-wider">启用颜色</Label>
                  <div className="grid grid-cols-4 gap-2">
                    {(['red', 'yellow', 'blue', 'green'] as TrainingColor[]).map(color => (
                      <button
                        key={color}
                        onClick={() => toggleColor(color)}
                        className={cn(
                          "h-12 rounded-lg border-2 transition-all flex items-center justify-center",
                          settings.enabledColors.includes(color) 
                            ? `border-white ${COLOR_MAP[color]}` 
                            : "border-white/10 bg-transparent"
                        )}
                      >
                        {settings.enabledColors.includes(color) && (
                          <div className="w-2 h-2 bg-white rounded-full shadow-lg" />
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              
              <Button 
                className="w-full bg-primary text-black hover:bg-primary/90 font-black uppercase italic tracking-wider py-6 text-lg"
                onClick={() => setShowSettings(false)}
              >
                保存并返回
              </Button>
            </DialogContent>
          </Dialog>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex flex-col p-4 gap-4 max-w-2xl mx-auto w-full">
        
        {/* Stats Row */}
        <div className="grid grid-cols-2 gap-4">
          <Card className="bg-[#121212] border-white/5 overflow-hidden relative group">
            <div className="absolute top-0 left-0 w-1 h-full bg-primary" />
            <CardContent className="p-4 flex flex-col items-center justify-center">
              <div className="flex items-center gap-2 text-white/40 mb-1">
                <Timer className="w-4 h-4" />
                <span className="text-[10px] font-bold uppercase tracking-widest">剩余时间</span>
              </div>
              <span className="text-4xl font-mono font-black text-white leading-none">
                {formatTime(timeLeft)}
              </span>
            </CardContent>
          </Card>

          <Card className="bg-[#121212] border-white/5 overflow-hidden relative group">
            <div className="absolute top-0 left-0 w-1 h-full bg-primary" />
            <CardContent className="p-4 flex flex-col items-center justify-center">
              <div className="flex items-center gap-2 text-white/40 mb-1">
                <Zap className="w-4 h-4" />
                <span className="text-[10px] font-bold uppercase tracking-widest">触发次数</span>
              </div>
              <span className="text-4xl font-mono font-black text-white leading-none">
                {flashCount}
              </span>
            </CardContent>
          </Card>
        </div>

        {/* The Light Area */}
        <div className="flex-1 relative min-h-[300px] flex items-center justify-center">
          <div className="absolute inset-0 bg-[#121212] rounded-3xl border border-white/5 overflow-hidden shadow-2xl">
            {/* Background Pattern */}
            <div className="absolute inset-0 opacity-[0.03] pointer-events-none" 
                 style={{ backgroundImage: 'radial-gradient(#fff 1px, transparent 1px)', backgroundSize: '20px 20px' }} />
            
            <AnimatePresence mode="wait">
              {currentColor ? (
                <motion.div
                  key={currentColor}
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 1.05 }}
                  transition={{ duration: 0.1, ease: "easeOut" }}
                  className={cn(
                    "absolute inset-0 flex flex-col items-center justify-center",
                    COLOR_MAP[currentColor]
                  )}
                >
                  <motion.div 
                    initial={{ y: 20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    className="bg-black/20 backdrop-blur-sm px-6 py-2 rounded-full border border-white/20"
                  >
                    <span className="text-white font-black text-2xl uppercase italic tracking-widest">
                      {COLOR_NAME_MAP[currentColor]}
                    </span>
                  </motion.div>
                  
                  {/* Visual feedback circles */}
                  <motion.div 
                    initial={{ scale: 0, opacity: 0.5 }}
                    animate={{ scale: 2, opacity: 0 }}
                    transition={{ duration: 0.5 }}
                    className="absolute w-64 h-64 border-4 border-white/30 rounded-full"
                  />
                </motion.div>
              ) : (
                <motion.div 
                  key="idle"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="absolute inset-0 flex flex-col items-center justify-center p-8 text-center"
                >
                  {!isRunning && timeLeft === settings.duration && (
                    <div className="space-y-4">
                      <div className="w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center mx-auto animate-pulse-yellow">
                        <Play className="text-primary w-10 h-10 fill-primary" />
                      </div>
                      <p className="text-white/40 text-sm font-medium max-w-[200px]">
                        点击下方按钮开始训练，注意观察屏幕颜色变化
                      </p>
                    </div>
                  )}
                  {isRunning && !currentColor && (
                    <div className="flex flex-col items-center gap-4">
                      <div className="flex gap-2">
                        <div className="w-2 h-2 bg-primary rounded-full animate-bounce [animation-delay:-0.3s]" />
                        <div className="w-2 h-2 bg-primary rounded-full animate-bounce [animation-delay:-0.15s]" />
                        <div className="w-2 h-2 bg-primary rounded-full animate-bounce" />
                      </div>
                      <span className="text-white/20 font-black uppercase italic tracking-widest text-xl">准备中...</span>
                    </div>
                  )}
                  {!isRunning && timeLeft === 0 && (
                    <motion.div 
                      initial={{ scale: 0.9, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      className="space-y-4"
                    >
                      <Trophy className="text-primary w-16 h-16 mx-auto" />
                      <div>
                        <h3 className="text-2xl font-black italic uppercase">训练完成</h3>
                        <p className="text-white/50 text-sm">总计触发: <span className="text-primary font-bold">{flashCount}</span> 次</p>
                      </div>
                    </motion.div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Controls */}
        <div className="grid grid-cols-3 gap-3 pb-8">
          {!isRunning ? (
            <Button 
              size="lg"
              className="col-span-2 h-20 bg-primary text-black hover:bg-primary/90 text-2xl font-black italic uppercase tracking-tighter rounded-2xl shadow-[0_8px_0_rgb(204,171,0)] active:translate-y-1 active:shadow-none transition-all"
              onClick={startTraining}
            >
              <Play className="mr-2 h-8 w-8 fill-black" />
              {timeLeft === 0 ? '重新开始' : '开始训练'}
            </Button>
          ) : (
            <Button 
              size="lg"
              variant="destructive"
              className="col-span-2 h-20 text-2xl font-black italic uppercase tracking-tighter rounded-2xl shadow-[0_8px_0_rgb(153,35,29)] active:translate-y-1 active:shadow-none transition-all"
              onClick={stopTraining}
            >
              <Square className="mr-2 h-8 w-8 fill-white" />
              停止训练
            </Button>
          )}
          
          <Button 
            size="lg"
            variant="outline"
            className="h-20 border-white/10 bg-white/5 hover:bg-white/10 text-white rounded-2xl shadow-[0_8px_0_rgba(255,255,255,0.05)] active:translate-y-1 active:shadow-none transition-all"
            onClick={resetTraining}
          >
            <RotateCcw className="h-8 w-8" />
          </Button>
        </div>
      </main>

      {/* Footer Branding */}
      <footer className="p-6 text-center border-t border-white/5 bg-black">
        <div className="flex items-center justify-center gap-2 opacity-20 grayscale">
          <div className="w-6 h-6 bg-white rounded-sm flex items-center justify-center">
            <Zap className="text-black w-4 h-4 fill-black" />
          </div>
          <span className="text-[10px] font-black uppercase tracking-[0.3em]">Elite Performance Lab</span>
        </div>
      </footer>
    </div>
  );
}
