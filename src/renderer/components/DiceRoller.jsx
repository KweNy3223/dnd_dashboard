import React, { useState } from 'react';
import BoardModule from './BoardModule.jsx';
import { Dices } from 'lucide-react';
import ModuleHeaderActions from './ModuleHeaderActions.jsx';
import { useTranslation } from '../i18n/LanguageContext.jsx';
import { diceResult } from '../workspace/dice.mjs';

export default function DiceRoller({ onClose, history, setHistory, latestRoll, recordRoll, isPinned, setIsPinned, isMinimized, setIsMinimized, snapToGrid, front, onActivate, layout, setLayout }) {

    const { t } = useTranslation();
    const [quantity, setQuantity] = useState(1);
    const [modifier, setModifier] = useState(0);
    
    const rollDice = sides => recordRoll(diceResult(sides, quantity, modifier));

    return (
        <BoardModule {...{ layout, setLayout, snapToGrid, isPinned, isMinimized, front, onActivate }}>
        {/* 1. ШАПКА */}
        <div className="tracker-header">
            <h3 style={{ display: 'flex', alignItems: 'center', gap: '8px', margin: 0 }}>
                <Dices size={20} /> {t('modules.dice.title')}
            </h3>
            
            <ModuleHeaderActions isPinned={isPinned} isMinimized={isMinimized}
              setIsPinned={setIsPinned} setIsMinimized={setIsMinimized} onClose={onClose} />
        </div>

        {/* 2. ТЕЛО */}
        <div className={`tracker-body ${isMinimized ? 'collapsed' : ''}`} inert={isMinimized || undefined}>
            <div className="tracker-body-inner" style={{ gap: '8px', overflowY: 'auto' }}>
            
            {/* ОГРОМНЫЙ ЭКРАН РЕЗУЛЬТАТА С ВОДЯНЫМ ЗНАКОМ */}
            <div style={{
                backgroundColor: 'var(--bg-app)',
                border: '1px solid var(--border-color)',
                borderRadius: '8px',
                padding: '8px 12px',
                textAlign: 'center',
                display: 'flex',
                flexDirection: 'column',
                gap: '5px',
                minHeight: '112px',
                boxSizing: 'border-box',
                flexShrink: 0,
                justifyContent: 'center',
                position: 'relative', 
                overflow: 'hidden'    
            }}>
                {latestRoll ? (
                <>
                    {/* ФОНОВЫЙ КУБИК (SVG водяной знак) */}
                    <svg 
                    viewBox="0 0 100 100" 
                    style={{
                        position: 'absolute',
                        top: '50%',
                        left: '50%',
                        transform: 'translate(-50%, -50%)',
                        width: '120px',
                        height: '120px',
                        opacity: latestRoll.isCrit || latestRoll.isFail ? 0.15 : 0.05, 
                        color: latestRoll.isCrit ? 'var(--accent-gold)' : latestRoll.isFail ? 'var(--accent-red)' : 'var(--text-title)',
                        zIndex: 0,
                        pointerEvents: 'none'
                    }}
                    fill="none" 
                    stroke="currentColor" 
                    strokeWidth="2"
                    strokeLinejoin="round"
                    >
                    <polygon points="50,5 95,28 95,72 50,95 5,72 5,28" />
                    <polygon points="50,5 25,50 75,50" />
                    <line x1="25" y1="50" x2="5" y2="28" />
                    <line x1="75" y1="50" x2="95" y2="28" />
                    <line x1="25" y1="50" x2="5" y2="72" />
                    <line x1="75" y1="50" x2="95" y2="72" />
                    <line x1="25" y1="50" x2="50" y2="95" />
                    <line x1="75" y1="50" x2="50" y2="95" />
                    </svg>

                    {/* САМ ТЕКСТ (Размещаем поверх кубика) */}
                    <div style={{ position: 'relative', zIndex: 1 }}>
                    <div style={{ fontSize: '14px', color: 'var(--text-muted)' }}>
                        {t('modules.dice.result', { dice: latestRoll.dice })}
                    </div>
                    <div style={{ 
                        fontSize: '52px',
                        fontWeight: 'bold', 
                        lineHeight: '1',
                        color: latestRoll.isCrit ? 'var(--accent-gold)' : latestRoll.isFail ? 'var(--accent-red)' : 'var(--text-title)',
                        textShadow: latestRoll.isCrit 
                        ? '0 0 15px rgba(207, 168, 50, 0.6)' 
                        : latestRoll.isFail 
                            ? '0 0 15px rgba(237, 66, 69, 0.6)' 
                            : 'none'
                    }}>
                        {latestRoll.total}
                    </div>
                    <div style={{ fontSize: '13px', color: 'var(--text-muted)', marginTop: '4px' }}>
                        {latestRoll.details}
                    </div>
                    </div>
                </>
                ) : (
                <div style={{ color: 'var(--text-muted)', fontSize: '16px', position: 'relative', zIndex: 1 }}>
                    {t('modules.dice.prompt')}
                </div>
                )}
            </div>

            {/* НАСТРОЙКА КОЛИЧЕСТВА И МОДИФИКАТОРА */}
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', flexShrink: 0 }}>
                <div className="tracker-row" style={{ margin: 0, gridTemplateColumns: '1fr', textAlign: 'center', flex: 1 }}>
                <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{t('modules.dice.quantity')}</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', justifyContent: 'center' }}>
                    <button className="delete-btn" style={{ fontSize: '24px' }} onClick={() => setQuantity(Math.max(1, quantity - 1))}>-</button>
                    <span style={{ fontSize: '20px', fontWeight: 'bold', color: 'var(--text-title)' }}>{quantity}</span>
                    <button className="delete-btn" style={{ fontSize: '24px' }} onClick={() => setQuantity(quantity + 1)}>+</button>
                </div>
                </div>

                <div className="tracker-row" style={{ margin: 0, gridTemplateColumns: '1fr', textAlign: 'center', flex: 1 }}>
                <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{t('modules.dice.modifier')}</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', justifyContent: 'center' }}>
                    <button className="delete-btn" style={{ fontSize: '24px' }} onClick={() => setModifier(modifier - 1)}>-</button>
                    <span style={{ fontSize: '20px', fontWeight: 'bold', color: 'var(--text-title)' }}>{modifier > 0 ? `+${modifier}` : modifier}</span>
                    <button className="delete-btn" style={{ fontSize: '24px' }} onClick={() => setModifier(modifier + 1)}>+</button>
                </div>
                </div>
            </div>

            {/* ПАНЕЛЬ КНОПОК (КУБИКИ) */}
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', flexShrink: 0 }}>
                {[4, 6, 8, 10, 12, 20, 100].map((dice) => (
                <button 
                    key={dice} 
                    className="sort-btn" 
                    style={{ flex: 1, padding: '12px 0', margin: 0, fontSize: '16px', fontWeight: 'bold' }}
                    onClick={() => rollDice(dice)}
                >
                    d{dice}
                </button>
                ))}
            </div>

            {/* ИСТОРИЯ БРОСКОВ */}
            <div className="tracker-list" style={{ borderTop: '1px solid var(--border-color)', paddingTop: '6px', minHeight: history.length ? '24px' : 0 }}>
                {history.map((roll) => (
                <div key={roll.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 8px', fontSize: '13px' }}>
                    <span style={{ color: 'var(--text-primary)' }}>{roll.text}</span>
                    <span style={{ color: 'var(--text-muted)' }}>{roll.time}</span>
                </div>
                ))}
            </div>

            <div className="tracker-footer" style={{ flexShrink: 0 }}>
                <button className="sort-btn" style={{ marginTop: 0 }} onClick={() => setHistory([])}>{t('modules.dice.clearHistory')}</button>
            </div>

            </div>
        </div>
        </BoardModule>
    );
}
