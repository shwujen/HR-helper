/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect, useMemo } from 'react';
import { 
  Users, 
  Trophy, 
  Upload, 
  Plus, 
  Trash2, 
  Shuffle, 
  LayoutGrid, 
  CheckCircle2,
  AlertCircle,
  ChevronRight,
  RefreshCw,
  Copy,
  Download
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import Papa from 'papaparse';
import confetti from 'canvas-confetti';
import { cn } from './lib/utils';

// --- Types ---

type Mode = 'input' | 'draw' | 'group';

interface Person {
  id: string;
  name: string;
}

// --- Components ---

export default function App() {
  const [mode, setMode] = useState<Mode>('input');
  const [names, setNames] = useState<Person[]>([]);
  const [inputText, setInputText] = useState('');
  const [drawnWinners, setDrawnWinners] = useState<Person[]>([]);
  
  // Data Source Handlers
  const handleAddNames = () => {
    const lines = inputText.split('\n').map(l => l.trim()).filter(l => l !== '');
    const newNames = lines.map(name => ({ id: Math.random().toString(36).substr(2, 9), name }));
    setNames(prev => [...prev, ...newNames]);
    setInputText('');
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    Papa.parse(file, {
      complete: (results) => {
        const parsedNames = results.data
          .flat()
          .map((n: any) => String(n).trim())
          .filter(n => n !== '' && n !== 'name' && n !== 'Name') // Basic filter
          .map(name => ({ id: Math.random().toString(36).substr(2, 9), name }));
        setNames(prev => [...prev, ...parsedNames]);
      },
      header: false
    });
  };

  const removeName = (id: string) => {
    setNames(prev => prev.filter(n => n.id !== id));
  };

  const clearNames = () => {
    setNames([]);
    setDrawnWinners([]);
  };

  const removeDuplicates = () => {
    const seen = new Set<string>();
    const uniqueNames = names.filter(p => {
      if (seen.has(p.name)) return false;
      seen.add(p.name);
      return true;
    });
    setNames(uniqueNames);
  };

  const duplicateNames = useMemo(() => {
    const counts = new Map<string, number>();
    names.forEach(p => counts.set(p.name, (counts.get(p.name) || 0) + 1));
    return new Set(
      Array.from(counts.entries())
        .filter(([_, count]) => count > 1)
        .map(([name]) => name)
    );
  }, [names]);

  return (
    <div className="min-h-screen bg-[#F8F9FA] text-[#1A1A1A] font-sans selection:bg-orange-100">
      {/* Header */}
      <header className="border-b border-gray-200 bg-white sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-orange-500 rounded-xl flex items-center justify-center text-white shadow-lg shadow-orange-200">
              <Users size={24} />
            </div>
            <h1 className="text-xl font-bold tracking-tight">HR 抽籤與分組工具</h1>
          </div>
          
          <nav className="flex gap-1 bg-gray-100 p-1 rounded-lg">
            <NavButton 
              active={mode === 'input'} 
              onClick={() => setMode('input')}
              icon={<Plus size={18} />}
              label="名單來源"
            />
            <NavButton 
              active={mode === 'draw'} 
              onClick={() => setMode('draw')}
              icon={<Trophy size={18} />}
              label="獎品抽籤"
              disabled={names.length === 0}
            />
            <NavButton 
              active={mode === 'group'} 
              onClick={() => setMode('group')}
              icon={<LayoutGrid size={18} />}
              label="自動分組"
              disabled={names.length === 0}
            />
          </nav>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-10">
        <AnimatePresence mode="wait">
          {mode === 'input' && (
            <motion.div 
              key="input"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="grid grid-cols-1 lg:grid-cols-2 gap-10"
            >
              <section className="space-y-6">
                <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100">
                  <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
                    <Upload size={20} className="text-orange-500" />
                    匯入名單
                  </h2>
                  
                  <div className="space-y-4">
                    <div className="relative group">
                      <input 
                        type="file" 
                        accept=".csv" 
                        onChange={handleFileUpload}
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                      />
                      <div className="border-2 border-dashed border-gray-200 group-hover:border-orange-400 rounded-xl p-8 transition-colors text-center">
                        <Upload className="mx-auto mb-3 text-gray-400 group-hover:text-orange-500 transition-colors" size={32} />
                        <p className="text-sm font-medium text-gray-600">點擊或拖拽 CSV 檔案上傳</p>
                        <p className="text-xs text-gray-400 mt-1">支援單欄姓名格式</p>
                      </div>
                    </div>

                    <div className="relative">
                      <div className="absolute inset-0 flex items-center">
                        <span className="w-full border-t border-gray-100"></span>
                      </div>
                      <div className="relative flex justify-center text-xs uppercase">
                        <span className="bg-white px-2 text-gray-400">或直接貼上姓名</span>
                      </div>
                    </div>

                    <textarea 
                      value={inputText}
                      onChange={(e) => setInputText(e.target.value)}
                      placeholder="每行一個姓名..."
                      className="w-full h-48 p-4 rounded-xl border border-gray-200 focus:ring-2 focus:ring-orange-500 focus:border-transparent outline-none transition-all resize-none text-sm"
                    />
                    
                    <button 
                      onClick={handleAddNames}
                      disabled={!inputText.trim()}
                      className="w-full py-3 bg-orange-500 hover:bg-orange-600 disabled:bg-gray-200 text-white rounded-xl font-semibold transition-all shadow-md shadow-orange-100 flex items-center justify-center gap-2"
                    >
                      <Plus size={20} />
                      新增至名單
                    </button>
                  </div>
                </div>
              </section>

              <section className="space-y-6">
                <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100 min-h-[400px] flex flex-col">
                  <div className="flex items-center justify-between mb-6">
                    <h2 className="text-lg font-semibold flex items-center gap-2">
                      <Users size={20} className="text-orange-500" />
                      當前名單 ({names.length})
                    </h2>
                    <div className="flex items-center gap-3">
                      {duplicateNames.size > 0 && (
                        <button 
                          onClick={removeDuplicates}
                          className="text-xs text-orange-600 hover:text-orange-700 font-medium flex items-center gap-1 bg-orange-50 px-2 py-1 rounded"
                        >
                          <Trash2 size={12} />
                          移除重複
                        </button>
                      )}
                      {names.length > 0 && (
                        <button 
                          onClick={clearNames}
                          className="text-xs text-red-500 hover:text-red-600 font-medium flex items-center gap-1"
                        >
                          <Trash2 size={14} />
                          清空
                        </button>
                      )}
                    </div>
                  </div>

                  {names.length === 0 ? (
                    <div className="flex-1 flex flex-col items-center justify-center text-gray-400">
                      <Users size={48} strokeWidth={1} className="mb-4 opacity-20" />
                      <p className="text-sm">尚未有名單，請從左側匯入</p>
                    </div>
                  ) : (
                    <div className="flex-1 overflow-y-auto max-h-[500px] pr-2 custom-scrollbar">
                      <div className="grid grid-cols-2 gap-2">
                        {names.map((person) => {
                          const isDuplicate = duplicateNames.has(person.name);
                          return (
                            <motion.div 
                              layout
                              initial={{ opacity: 0, scale: 0.9 }}
                              animate={{ opacity: 1, scale: 1 }}
                              key={person.id}
                              className={cn(
                                "flex items-center justify-between p-3 rounded-lg group transition-colors",
                                isDuplicate ? "bg-red-50 border border-red-100" : "bg-gray-50"
                              )}
                            >
                              <div className="flex flex-col min-w-0">
                                <span className={cn(
                                  "text-sm font-medium truncate",
                                  isDuplicate && "text-red-600"
                                )}>
                                  {person.name}
                                </span>
                                {isDuplicate && (
                                  <span className="text-[10px] font-bold text-red-400 uppercase tracking-tighter">重複名單</span>
                                )}
                              </div>
                              <button 
                                onClick={() => removeName(person.id)}
                                className={cn(
                                  "transition-colors",
                                  isDuplicate ? "text-red-300 hover:text-red-500" : "text-gray-300 hover:text-red-500"
                                )}
                              >
                                <Trash2 size={14} />
                              </button>
                            </motion.div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </section>
            </motion.div>
          )}

          {mode === 'draw' && <LuckyDrawSection names={names} />}
          {mode === 'group' && <AutoGroupingSection names={names} />}
        </AnimatePresence>
      </main>
    </div>
  );
}

// --- Sub-Sections ---

function NavButton({ active, onClick, icon, label, disabled = false }: { 
  active: boolean; 
  onClick: () => void; 
  icon: React.ReactNode; 
  label: string;
  disabled?: boolean;
}) {
  return (
    <button 
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-all",
        active 
          ? "bg-white text-orange-600 shadow-sm" 
          : "text-gray-500 hover:text-gray-700 hover:bg-gray-200",
        disabled && "opacity-50 cursor-not-allowed grayscale"
      )}
    >
      {icon}
      {label}
    </button>
  );
}

function LuckyDrawSection({ names }: { names: Person[] }) {
  const [isDrawing, setIsDrawing] = useState(false);
  const [winner, setWinner] = useState<Person | null>(null);
  const [repeat, setRepeat] = useState(false);
  const [pool, setPool] = useState<Person[]>([...names]);
  const [history, setHistory] = useState<Person[]>([]);
  const [displayIndex, setDisplayIndex] = useState(0);
  const intervalRef = useRef<number | null>(null);

  useEffect(() => {
    setPool([...names]);
  }, [names]);

  const startDraw = () => {
    if (pool.length === 0 && !repeat) {
      return;
    }

    setIsDrawing(true);
    setWinner(null);

    // Animation Effect
    let count = 0;
    const maxCount = 30;
    const speed = 50;

    intervalRef.current = window.setInterval(() => {
      setDisplayIndex(Math.floor(Math.random() * names.length));
      count++;

      if (count >= maxCount) {
        if (intervalRef.current) clearInterval(intervalRef.current);
        
        const currentPool = repeat ? names : pool;
        const randomIndex = Math.floor(Math.random() * currentPool.length);
        const selected = currentPool[randomIndex];

        setWinner(selected);
        setHistory(prev => [selected, ...prev]);
        
        if (!repeat) {
          setPool(prev => prev.filter(p => p.id !== selected.id));
        }

        setIsDrawing(false);
        confetti({
          particleCount: 150,
          spread: 70,
          origin: { y: 0.6 },
          colors: ['#F97316', '#FB923C', '#FED7AA']
        });
      }
    }, speed);
  };

  const resetPool = () => {
    setPool([...names]);
    setHistory([]);
    setWinner(null);
  };

  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="max-w-4xl mx-auto space-y-8"
    >
      <div className="bg-white p-10 rounded-3xl shadow-xl border border-gray-100 text-center space-y-8 relative overflow-hidden">
        {/* Background Accent */}
        <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-orange-400 to-orange-600"></div>
        
        <div className="space-y-2">
          <h2 className="text-2xl font-bold tracking-tight">獎品抽籤</h2>
          <p className="text-gray-500 text-sm">點擊按鈕開始隨機抽取一位幸運兒</p>
        </div>

        <div className="flex justify-center gap-6">
          <label className="flex items-center gap-2 cursor-pointer group">
            <div className={cn(
              "w-10 h-6 rounded-full p-1 transition-colors",
              repeat ? "bg-orange-500" : "bg-gray-200"
            )} onClick={() => setRepeat(!repeat)}>
              <div className={cn(
                "w-4 h-4 bg-white rounded-full transition-transform",
                repeat ? "translate-x-4" : "translate-x-0"
              )}></div>
            </div>
            <span className="text-sm font-medium text-gray-600">重複抽取</span>
          </label>
          <button 
            onClick={resetPool}
            className="text-sm text-gray-400 hover:text-orange-500 transition-colors flex items-center gap-1"
          >
            <RefreshCw size={14} />
            重置抽籤池
          </button>
        </div>

        {/* Display Area */}
        <div className="h-48 flex items-center justify-center bg-gray-50 rounded-2xl border border-gray-100 relative">
          <AnimatePresence mode="wait">
            {isDrawing ? (
              <motion.div 
                key="drawing"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="text-4xl font-black text-orange-500 tracking-widest"
              >
                {names[displayIndex]?.name}
              </motion.div>
            ) : winner ? (
              <motion.div 
                key="winner"
                initial={{ scale: 0.5, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="flex flex-col items-center gap-2"
              >
                <motion.div 
                  animate={{ rotate: [0, -10, 10, -10, 10, 0] }}
                  transition={{ repeat: Infinity, duration: 2 }}
                >
                  <Trophy size={48} className="text-orange-500" />
                </motion.div>
                <span className="text-5xl font-black text-gray-900">{winner.name}</span>
                <span className="text-xs font-bold text-orange-500 uppercase tracking-widest mt-2">恭喜獲獎！</span>
              </motion.div>
            ) : (
              <div className="text-gray-300 font-medium italic">準備就緒</div>
            )}
          </AnimatePresence>
        </div>

        <button 
          onClick={startDraw}
          disabled={isDrawing || (pool.length === 0 && !repeat)}
          className="px-12 py-4 bg-orange-500 hover:bg-orange-600 disabled:bg-gray-200 text-white rounded-2xl font-bold text-lg transition-all shadow-xl shadow-orange-200 flex items-center justify-center gap-3 mx-auto"
        >
          {isDrawing ? <RefreshCw className="animate-spin" /> : <Shuffle />}
          {isDrawing ? '正在抽取...' : '開始抽籤'}
        </button>

        <div className="pt-6 border-t border-gray-50">
          <p className="text-xs text-gray-400 mb-4 uppercase tracking-widest font-bold">抽籤池剩餘: {pool.length} 人</p>
          <div className="flex flex-wrap justify-center gap-2 max-h-32 overflow-y-auto p-2">
            {history.map((p, i) => (
              <div key={i} className="px-3 py-1 bg-gray-100 text-gray-500 text-xs rounded-full flex items-center gap-1">
                <CheckCircle2 size={10} className="text-green-500" />
                {p.name}
              </div>
            ))}
          </div>
        </div>
      </div>
    </motion.div>
  );
}

function AutoGroupingSection({ names }: { names: Person[] }) {
  const [groupSize, setGroupSize] = useState(4);
  const [groups, setGroups] = useState<Person[][]>([]);
  const [isGrouping, setIsGrouping] = useState(false);

  const downloadCSV = () => {
    if (groups.length === 0) return;
    
    const csvData = groups.flatMap((group, idx) => 
      group.map(p => ({
        '組別': `第 ${idx + 1} 組`,
        '姓名': p.name
      }))
    );
    
    const csv = Papa.unparse(csvData);
    const blob = new Blob(["\uFEFF" + csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `分組名單_${new Date().toLocaleDateString()}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const generateGroups = () => {
    setIsGrouping(true);
    
    // Shuffle
    const shuffled = [...names].sort(() => Math.random() - 0.5);
    const result: Person[][] = [];
    
    for (let i = 0; i < shuffled.length; i += groupSize) {
      result.push(shuffled.slice(i, i + groupSize));
    }

    // Small delay for effect
    setTimeout(() => {
      setGroups(result);
      setIsGrouping(false);
    }, 600);
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-8"
    >
      <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100 flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="space-y-1">
          <h2 className="text-lg font-bold">自動分組設定</h2>
          <p className="text-sm text-gray-500">設定每組人數，系統將隨機分配名單</p>
        </div>

        <div className="flex items-center gap-4">
          <div className="flex items-center gap-3 bg-gray-50 p-2 rounded-xl border border-gray-100">
            <span className="text-sm font-medium text-gray-600 pl-2">每組人數</span>
            <input 
              type="number" 
              min="2" 
              max={names.length}
              value={groupSize}
              onChange={(e) => setGroupSize(parseInt(e.target.value) || 2)}
              className="w-16 p-2 bg-white border border-gray-200 rounded-lg text-center font-bold outline-none focus:ring-2 focus:ring-orange-500"
            />
          </div>
          
          <button 
            onClick={generateGroups}
            disabled={isGrouping}
            className="px-6 py-3 bg-orange-500 hover:bg-orange-600 text-white rounded-xl font-bold transition-all shadow-md shadow-orange-100 flex items-center gap-2"
          >
            {isGrouping ? <RefreshCw className="animate-spin" /> : <Shuffle size={18} />}
            重新分組
          </button>

          {groups.length > 0 && (
            <button 
              onClick={downloadCSV}
              className="px-6 py-3 bg-white border border-gray-200 hover:bg-gray-50 text-gray-700 rounded-xl font-bold transition-all flex items-center gap-2"
            >
              <Download size={18} />
              下載 CSV
            </button>
          )}
        </div>
      </div>

      {groups.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <AnimatePresence>
            {groups.map((group, idx) => (
              <motion.div 
                key={idx}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: idx * 0.05 }}
                className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden group hover:shadow-md transition-shadow"
              >
                <div className="bg-gray-50 px-5 py-3 border-b border-gray-100 flex justify-between items-center">
                  <span className="text-sm font-bold text-gray-700">第 {idx + 1} 組</span>
                  <span className="text-xs font-medium text-gray-400 bg-white px-2 py-1 rounded-md border border-gray-100">{group.length} 人</span>
                </div>
                <div className="p-5 space-y-2">
                  {group.map((p) => (
                    <div key={p.id} className="flex items-center gap-3 text-sm font-medium text-gray-600">
                      <div className="w-1.5 h-1.5 rounded-full bg-orange-400"></div>
                      {p.name}
                    </div>
                  ))}
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      ) : (
        <div className="bg-white p-20 rounded-2xl border border-dashed border-gray-200 flex flex-col items-center justify-center text-gray-400">
          <LayoutGrid size={48} strokeWidth={1} className="mb-4 opacity-20" />
          <p className="text-sm">尚未分組，請點擊上方按鈕開始</p>
        </div>
      )}
    </motion.div>
  );
}
