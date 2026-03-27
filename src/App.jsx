import { useState, useEffect } from 'react'

const RANKS = [
  'IRON I', 'IRON II', 'IRON III',
  'BRONZE I', 'BRONZE II', 'BRONZE III',
  'SILVER I', 'SILVER II', 'GOLD', 'PLATINUM', 'DIAMOND', 'NEMESIS'
];

const NEMESIS_THRESHOLD = 3 * 24 * 60 * 60 * 1000; 
const generateId = () => `xp_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;

export default function App() {
  const [tasks, setTasks] = useState(() => JSON.parse(localStorage.getItem('n_tasks')) || [])
  const [hp, setHp] = useState(() => JSON.parse(localStorage.getItem('n_hp')) || 100)
  const [xp, setXp] = useState(() => JSON.parse(localStorage.getItem('n_xp')) || 0)
  const [rankIdx, setRankIdx] = useState(() => JSON.parse(localStorage.getItem('n_rank')) || 0)
  
  const [inputText, setInputText] = useState('')
  const [timeOffset, setTimeOffset] = useState(() => JSON.parse(localStorage.getItem('n_time_offset')) || 0)

  const [isShaking, setIsShaking] = useState(false);
  const [xpPopups, setXpPopups] = useState([]);

  useEffect(() => {
    localStorage.setItem('n_tasks', JSON.stringify(tasks))
    localStorage.setItem('n_hp', JSON.stringify(hp))
    localStorage.setItem('n_xp', JSON.stringify(xp))
    localStorage.setItem('n_rank', JSON.stringify(rankIdx))
    localStorage.setItem('n_time_offset', JSON.stringify(timeOffset))
  }, [tasks, hp, xp, rankIdx, timeOffset])

  const isNemesis = (createdAt) => {
    const taskAge = (Date.now() + timeOffset) - createdAt;
    return taskAge >= NEMESIS_THRESHOLD;
  };

  useEffect(() => {
    const damageInterval = setInterval(() => {
      const hasNemesis = tasks.some(t => isNemesis(t.createdAt));
      
      if (hasNemesis) {
        setIsShaking(true);
        setTimeout(() => setIsShaking(false), 500); // Увеличили до 500мс для красивой вспышки

        setHp(prev => {
          const newHp = prev - 2;
          if (newHp <= 0) {
            setRankIdx(r => Math.max(0, r - 1));
            setXp(0);
            return 100;
          }
          return newHp;
        });
      }
    }, 5000);

    return () => clearInterval(damageInterval);
  }, [tasks, timeOffset]);

  const spawnEnemy = (e) => {
    e.preventDefault()
    if (!inputText.trim()) return

    const newEnemy = {
      id: Date.now(),
      title: inputText,
      // ИСПРАВЛЕНИЕ БАГА: учитываем смещение времени при создании
      createdAt: Date.now() + timeOffset, 
    }

    setTasks([newEnemy, ...tasks])
    setInputText('')
  }

  const killEnemy = (id, event) => {
    const targetTask = tasks.find(t => t.id === id);
    if (!targetTask) return;

    setTasks(tasks.filter(task => task.id !== id))
    
    const isBoss = isNemesis(targetTask.createdAt);
    const baseXP = Math.floor(Math.random() * 10) + 15;
    const gainedXp = isBoss ? baseXP * 2 : baseXP;
    
    const rect = event.target.getBoundingClientRect();
    const newPopup = {
      id: generateId(),
      text: `+${gainedXp} XP`,
      x: rect.left + rect.width / 2,
      y: rect.top - 20,
      isNemesis: isBoss
    };
    setXpPopups(prev => [...prev, newPopup]);
    
    setTimeout(() => {
      setXpPopups(prev => prev.filter(p => p.id !== newPopup.id));
    }, 1500);

    let newXp = xp + gainedXp
    if (newXp >= 100) {
      newXp = newXp - 100
      if (rankIdx < RANKS.length - 1) {
        setRankIdx(prev => prev + 1)
        setHp(prev => Math.min(prev + 50, 100))
      }
    }
    setXp(newXp)
  }

  const takeDamage = () => {
    setIsShaking(true);
    setTimeout(() => setIsShaking(false), 500);
    setHp(prev => prev - 15 <= 0 ? (setRankIdx(r => Math.max(0, r - 1)), setXp(0), 100) : prev - 15)
  }
  
  const fastForwardTime = () => setTimeOffset(prev => prev + NEMESIS_THRESHOLD);

  return (
    <div className={`min-h-screen p-8 flex flex-col items-center font-mono relative transition-transform duration-100 ${isShaking ? 'animate-shake' : ''}`}>
      
      {/* КРАСНАЯ ВСПЫШКА ПО УГЛАМ */}
      {isShaking && (
        <div className="animate-damage-flash"></div>
      )}

      {xpPopups.map(popup => (
        <div 
          key={popup.id}
          className={`fixed font-black text-xl pointer-events-none animate-popup z-50 ${popup.isNemesis ? 'text-red-500' : 'text-emerald-500'}`}
          style={{ left: `${popup.x}px`, top: `${popup.y}px` }}
        >
          {popup.text}
        </div>
      ))}

      <div className="fixed bottom-4 right-4 flex gap-3 text-[10px] text-zinc-800 opacity-20 hover:opacity-100 transition-opacity z-50">
        <button onClick={takeDamage} className="hover:text-red-500">[ DMG ]</button>
        <button onClick={fastForwardTime} className="hover:text-amber-500">[ +3 DAYS ]</button>
      </div>

      <header className="w-full max-w-3xl flex justify-between items-end border-b border-zinc-800 pb-4 mb-8 z-10">
        <div>
          <h1 className="text-4xl font-black tracking-tighter text-white uppercase">
            Nemesis<span className="text-red-600">.</span>
          </h1>
          <p className="text-zinc-500 text-sm mt-1">Kill your tasks. Or they will kill you.</p>
        </div>
        
        <div className="text-right min-w-[200px]">
          <div className="flex justify-between text-sm mb-1">
            <span className="text-zinc-400">RANK: <span className="text-zinc-100 font-bold">{RANKS[rankIdx]}</span></span>
            <span className="text-amber-500 font-bold text-xs mt-0.5">{xp}/100 XP</span>
          </div>
          <div className="w-full h-3 bg-zinc-900 border border-zinc-700 rounded-full overflow-hidden relative">
            <div 
              className={`h-full transition-all duration-500 ${hp < 30 ? 'bg-red-600 animate-pulse' : 'bg-emerald-600'}`} 
              style={{ width: `${hp}%` }}
            ></div>
          </div>
          <div className="text-xs text-zinc-500 mt-1">{hp} / 100 HP</div>
        </div>
      </header>

      <main className="w-full max-w-3xl flex flex-col gap-6 relative z-10">
        
        <form onSubmit={spawnEnemy} className="flex gap-4">
          <input 
            type="text" 
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder="[ Обнаружить новую цель... ]"
            className="flex-1 bg-zinc-900 border border-zinc-800 text-zinc-200 px-4 py-3 rounded-lg outline-none focus:border-red-900 focus:ring-1 focus:ring-red-900 transition-all placeholder:text-zinc-700"
          />
          <button 
            type="submit"
            className="bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-bold px-6 py-3 rounded-lg border border-zinc-700 transition-colors uppercase tracking-wider"
          >
            Spawn
          </button>
        </form>

        <div className="flex flex-col gap-3">
          {tasks.length === 0 ? (
            <div className="text-center text-zinc-600 mt-10 border border-dashed border-zinc-800 p-10 rounded-xl">
              [ Зона сканирования пуста. Врагов не обнаружено. ]
            </div>
          ) : (
            tasks.map(task => {
              const boss = isNemesis(task.createdAt);
              
              return (
                <div key={task.id} className={`group flex justify-between items-center p-4 rounded-lg transition-all duration-500 ${
                  boss 
                    ? 'bg-red-950/30 border border-red-900 shadow-[0_0_15px_rgba(220,38,38,0.15)] animate-[pulse_2s_ease-in-out_infinite]' 
                    : 'bg-zinc-900/50 border border-zinc-800 hover:border-zinc-700'
                }`}>
                  <div className="flex flex-col">
                    <span className={`font-bold transition-colors ${boss ? 'text-red-500' : 'text-zinc-300'}`}>
                      {task.title}
                    </span>
                    {boss && (
                      <span className="text-[10px] text-red-600 font-black tracking-widest mt-1 uppercase">
                        ⚠️ Boss Detected - Draining HP
                      </span>
                    )}
                  </div>
                  
                  <button 
                    onClick={(event) => killEnemy(task.id, event)}
                    className={`opacity-0 group-hover:opacity-100 px-4 py-1.5 rounded uppercase text-xs font-bold transition-all ${
                      boss
                        ? 'bg-red-900/40 hover:bg-red-600 text-red-400 hover:text-white border border-red-700'
                        : 'bg-emerald-900/20 hover:bg-emerald-600 text-emerald-500 hover:text-white border border-emerald-900/50 hover:border-emerald-500'
                    }`}
                  >
                    Kill {boss && '(x2 XP)'}
                  </button>
                </div>
              )
            })
          )}
        </div>
      </main>
    </div>
  )
}