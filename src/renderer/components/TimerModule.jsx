import React, { useState, useEffect } from 'react';
import BoardModule from './BoardModule.jsx';
import { Hourglass, Play, Square, RotateCcw } from 'lucide-react';
import ModuleHeaderActions from './ModuleHeaderActions.jsx';
import { useTranslation } from '../i18n/LanguageContext.jsx';
import { adjustTimer, DEFAULT_TIMER, timeRemaining, toggleTimer } from '../workspace/timer.mjs';

export default function TimerModule({
  onClose,
  timer = DEFAULT_TIMER,
  setTimer,
  isPinned,
  setIsPinned,
  isMinimized,
  setIsMinimized,
  snapToGrid, front, onActivate,
  layout,
  setLayout
}) {
  const { t } = useTranslation();
  const [, setNow] = useState(Date.now);
  const isRunning = timer.deadline !== null;
  const timeLeft = Math.ceil(timeRemaining(timer, Date.now()) / 1000);

  useEffect(() => {
    if (!isRunning) return undefined;
    const interval = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(interval);
  }, [isRunning]);

  const handleToggle = () => setTimer(toggleTimer(timer, Date.now()));
  const resetTimer = () => setTimer(DEFAULT_TIMER);
  const addTime = seconds => setTimer(adjustTimer(timer, seconds * 1000, Date.now()));

  // --- ОФОРМЛЕНИЕ ВРЕМЕНИ (ММ:СС) ---
  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;
  const formattedTime = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;

  return (
    <BoardModule {...{ layout, setLayout, snapToGrid, isPinned, isMinimized, front, onActivate }}>
      {/* 1. ШАПКА */}
      <div className="tracker-header">
        <h3 style={{ display: 'flex', alignItems: 'center', gap: '8px', margin: 0 }}>
          <Hourglass size={20} /> {t('modules.timer.title')}
        </h3>
        <ModuleHeaderActions isPinned={isPinned} isMinimized={isMinimized}
          setIsPinned={setIsPinned} setIsMinimized={setIsMinimized} onClose={onClose} />
      </div>

      {/* 2. ТЕЛО */}
      <div className={`tracker-body ${isMinimized ? 'collapsed' : ''}`} inert={isMinimized || undefined} style={{ display: 'flex', flexDirection: 'column', height: 'calc(100% - 40px)', justifyContent: 'center' }}>
        
        {/* Крупный циферблат */}
        <div style={{ 
          textAlign: 'center', 
          fontSize: '56px', 
          fontWeight: 'bold', 
          color: timeLeft === 0 ? 'var(--accent-red)' : 'var(--text-title)', 
          fontFamily: 'monospace', 
          margin: '0 0 15px 0',
          letterSpacing: '2px'
        }}>
          <span className="timer-time">{formattedTime}</span>
        </div>

        {/* Кнопки Плей/Пауза и Сброс */}
        <div style={{ display: 'flex', justifyContent: 'center', gap: '10px', marginBottom: '15px' }}>
          <button 
            onClick={handleToggle}
            className="sort-btn" 
            style={{ 
              flex: 1, margin: 0, display: 'flex', justifyContent: 'center', gap: '6px', 
              backgroundColor: isRunning ? 'var(--bg-hover)' : 'var(--accent-primary)',
              color: 'white'
            }}
          >
            {isRunning ? <><Square size={16}/> {t('common.pause')}</> : <><Play size={16}/> {t('common.start')}</>}
          </button>
          
          <button onClick={resetTimer} className="sort-btn" style={{ flex: 1, margin: 0, display: 'flex', justifyContent: 'center', gap: '6px' }}>
            <RotateCcw size={16}/> {t('common.reset')}
          </button>
        </div>

        {/* Быстрое добавление/убавление времени */}
        <div style={{ display: 'flex', justifyContent: 'center', gap: '8px' }}>
          <button onClick={() => addTime(-60)} className="sort-btn" style={{ flex: 1, margin: 0, padding: '6px 2px', fontSize: '12px' }}>{t('modules.timer.minusMinute')}</button>
          <button onClick={() => addTime(-10)} className="sort-btn" style={{ flex: 1, margin: 0, padding: '6px 2px', fontSize: '12px' }}>{t('modules.timer.minusTen')}</button>
          <button onClick={() => addTime(10)} className="sort-btn" style={{ flex: 1, margin: 0, padding: '6px 2px', fontSize: '12px' }}>{t('modules.timer.plusTen')}</button>
          <button onClick={() => addTime(60)} className="sort-btn" style={{ flex: 1, margin: 0, padding: '6px 2px', fontSize: '12px' }}>{t('modules.timer.plusMinute')}</button>
        </div>

      </div>
    </BoardModule>
  );
}
