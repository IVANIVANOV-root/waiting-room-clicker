(function() {
  const { useState, useEffect, useRef, useCallback, useMemo } = window.React;
  const { render } = window.ReactDOM;

  // ========== GLOBAL STYLES ==========
  const injectStyles = () => {
    if (document.getElementById('game-ui-styles')) return;
    const style = document.createElement('style');
    style.id = 'game-ui-styles';
    style.textContent = `
      @import url('https://fonts.googleapis.com/css2?family=Russo+One&family=Manrope:wght@400;600;700&display=swap');
      * { box-sizing: border-box; margin: 0; padding: 0; -webkit-tap-highlight-color: transparent; }
      body { font-family: 'Manrope', sans-serif; background: #0d0d0d; color: #e8e8e8; }
      .russo { font-family: 'Russo One', sans-serif; }
      .pill { 
        display: inline-flex; align-items: center; gap: 6px; 
        padding: 6px 14px; border-radius: 20px; font-weight: 600; font-size: 14px;
        background: rgba(30,30,30,0.9); border: 1px solid #C8E600; color: #C8E600;
      }
      .btn-boost {
        position: relative; width: 50px; height: 50px; border-radius: 12px;
        display: flex; flex-direction: column; align-items: center; justify-content: center;
        background: #1a1a1a; border: 2px solid #444; color: #888; font-size: 18px;
        transition: all 0.2s; cursor: pointer; user-select: none;
      }
      .btn-boost.ready { border-color: #C8E600; color: #C8E600; box-shadow: 0 0 12px rgba(200,230,0,0.3); }
      .btn-boost:active { transform: scale(0.95); }
      .boost-cooldown {
        position: absolute; inset: 0; border-radius: 10px;
        background: conic-gradient(#C8E600 calc(var(--progress) * 1%), transparent 0);
        -webkit-mask: radial-gradient(farthest-side, transparent calc(100% - 4px), #000 0);
        mask: radial-gradient(farthest-side, transparent calc(100% - 4px), #000 0);
        animation: spin 1s linear reverse infinite;
      }
      @keyframes spin { to { transform: rotate(360deg); } }
      .boost-label { font-size: 9px; margin-top: 2px; font-weight: 600; }
      .shop-scroll { 
        display: flex; gap: 10px; padding: 10px 15px; overflow-x: auto; 
        scroll-snap-type: x mandatory; scrollbar-width: none; 
      }
      .shop-scroll::-webkit-scrollbar { display: none; }
      .upgrade-card {
        flex: 0 0 120px; scroll-snap-align: start;
        background: #1a1a1a; border: 2px solid #333; border-radius: 16px;
        padding: 10px 8px; display: flex; flex-direction: column; align-items: center;
        text-align: center; transition: all 0.2s; cursor: pointer;
      }
      .upgrade-card.owned { border-color: #C8E600; box-shadow: 0 0 10px rgba(200,230,0,0.2); }
      .upgrade-card.cant-afford { opacity: 0.5; border-color: #555; }
      .upgrade-card:active { transform: scale(0.98); }
      .upgrade-emoji { font-size: 24px; margin-bottom: 4px; }
      .upgrade-name { font-family: 'Russo One', sans-serif; font-size: 11px; color: #e8e8e8; margin-bottom: 4px; }
      .upgrade-price { color: #C8E600; font-weight: 700; font-size: 13px; margin-bottom: 2px; }
      .upgrade-effect { font-size: 10px; color: #aaa; line-height: 1.2; }
      .owned-badge { 
        position: absolute; top: -6px; right: -6px; 
        background: #C8E600; color: #0d0d0d; border-radius: 50%; 
        width: 20px; height: 20px; display: flex; align-items: center; justify-content: center;
        font-size: 12px; font-weight: bold; 
      }
      .notification {
        position: fixed; top: 80px; left: 50%; transform: translateX(-50%);
        padding: 12px 20px; border-radius: 16px; font-weight: 600; font-size: 14px;
        z-index: 1000; animation: slideIn 0.3s ease, fadeOut 0.3s ease 2.2s forwards;
        max-width: 90%; text-align: center;
      }
      @keyframes slideIn { from { opacity: 0; transform: translate(-50%, -20px); } to { opacity: 1; transform: translate(-50%, 0); } }
      @keyframes fadeOut { to { opacity: 0; transform: translate(-50%, -10px); } }
      .notification.success { background: #C8E600; color: #0d0d0d; }
      .notification.achievement { 
        background: linear-gradient(135deg, #D4AF37, #FFD700, #D4AF37); 
        color: #0d0d0d; display: flex; align-items: center; gap: 8px; 
      }
      .notification.levelup {
        width: 95%; background: linear-gradient(90deg, #1a1a2e, #16213e, #0f3460);
        border: 2px solid #C8E600; font-family: 'Russo One', sans-serif; font-size: 18px;
        animation: levelUpSlide 0.4s ease, fadeOut 0.3s ease 2.2s forwards;
      }
      @keyframes levelUpSlide { from { opacity: 0; transform: translate(-50%, -40px); } to { opacity: 1; transform: translate(-50%, 0); } }
      .achievement-overlay {
        position: fixed; inset: 0; background: rgba(0,0,0,0.85); 
        display: flex; align-items: center; justify-content: center; z-index: 2000;
        animation: fadeIn 0.2s ease;
      }
      @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
      .achievement-modal {
        background: #1a1a1a; border: 3px solid #C8E600; border-radius: 24px;
        padding: 24px; max-width: 320px; width: 90%; text-align: center;
        box-shadow: 0 10px 40px rgba(0,0,0,0.5);
      }
      .achievement-emoji { font-size: 48px; margin-bottom: 12px; }
      .achievement-name { font-family: 'Russo One', sans-serif; font-size: 20px; color: #C8E600; margin-bottom: 8px; }
      .achievement-desc { font-size: 14px; color: #ccc; margin-bottom: 20px; line-height: 1.4; }
      .btn-confirm {
        background: #C8E600; color: #0d0d0d; border: none; border-radius: 16px;
        padding: 12px 28px; font-family: 'Russo One', sans-serif; font-size: 16px;
        font-weight: 600; cursor: pointer; transition: transform 0.1s;
      }
      .btn-confirm:active { transform: scale(0.97); }
      .topbar {
        position: fixed; top: 0; left: 0; right: 0; height: 70px;
        background: rgba(0,0,0,0.85); backdrop-filter: blur(10px);
        display: flex; align-items: center; justify-content: space-between;
        padding: 0 16px; z-index: 500; border-bottom: 1px solid rgba(200,230,0,0.2);
      }
      .topbar-left { font-family: 'Russo One', sans-serif; font-size: 20px; color: #C8E600; letter-spacing: 1px; }
      .topbar-center { display: flex; gap: 10px; }
      .topbar-right { display: flex; gap: 8px; }
      .shop-panel {
        position: fixed; bottom: 0; left: 0; right: 0; height: 150px;
        background: rgba(0,0,0,0.9); border-top: 1px solid #C8E600;
        z-index: 500; display: flex; flex-direction: column;
      }
      .shop-header {
        display: flex; align-items: center; justify-content: space-between;
        padding: 10px 16px; font-family: 'Russo One', sans-serif; font-size: 15px;
        border-bottom: 1px solid rgba(255,255,255,0.1);
      }
      .shop-points { color: #C8E600; font-size: 14px; }
    `;
    document.head.appendChild(style);
  };
  injectStyles();

  // ========== TOPBAR COMPONENT ==========
  function TopBar({ points, level, boosts, boostCooldowns, onBoostUse }) {
    const formatCooldown = (ms) => {
      if (ms <= 0) return null;
      const sec = Math.ceil(ms / 1000);
      return sec >= 60 ? `${Math.floor(sec/60)}m${sec%60}` : `${sec}s`;
    };

    return (
      <div style={{ position: 'fixed', top: 0, left: 0, right: 0, height: 70, background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(10px)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 16px', zIndex: 500, borderBottom: '1px solid rgba(200,230,0,0.2)' }} className="topbar">
        <div className="topbar-left">ИМПУЛЬС</div>
        <div className="topbar-center">
          <div className="pill">⚡ {points}</div>
          <div className="pill">⭐ Ур.{level}</div>
        </div>
        <div className="topbar-right">
          {boosts?.slice(0, 3).map((boost, idx) => {
            const cooldown = boostCooldowns?.[boost.id] || 0;
            const isReady = cooldown <= 0;
            const progress = isReady ? 100 : (cooldown / (boost.duration * 1000)) * 100;
            return (
              <button 
                key={boost.id} 
                className={`btn-boost ${isReady ? 'ready' : ''}`}
                style={{ position: 'relative' }}
                onClick={() => isReady && onBoostUse?.(boost)}
                disabled={!isReady}
              >
                {!isReady && (
                  <>
                    <div className="boost-cooldown" style={{ '--progress': progress }} />
                    <span style={{ position: 'absolute', fontSize: '11px', fontWeight: 'bold', color: '#C8E600', zIndex: 1 }}>{formatCooldown(cooldown)}</span>
                  </>
                )}
                <span>{boost.emoji}</span>
                <span className="boost-label">{boost.name}</span>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // ========== SHOP PANEL COMPONENT ==========
  function ShopPanel({ points, upgrades, onPurchase }) {
    const [confirming, setConfirming] = useState(null);
    const gameData = window.GAME_DATA || { upgrades: [] };

    const handleCardTap = (upgrade) => {
      if (upgrades?.[upgrade.id]) return;
      if (points < upgrade.price) return;
      setConfirming(upgrade);
    };

    const handleConfirm = () => {
      if (confirming && points >= confirming.price) {
        onPurchase?.(confirming);
        setConfirming(null);
      }
    };

    return (
      <div style={{ position: 'fixed', bottom: 0, left: 0, right: 0, height: 150, background: 'rgba(0,0,0,0.9)', borderTop: '1px solid #C8E600', zIndex: 500, display: 'flex', flexDirection: 'column' }} className="shop-panel">
        <div className="shop-header">
          <span className="russo">МАГАЗИН</span>
          <span className="shop-points">⚡ {points}</span>
        </div>
        <div className="shop-scroll">
          {gameData.upgrades?.map((upgrade) => {
            const isOwned = upgrades?.[upgrade.id];
            const canAfford = points >= upgrade.price;
            return (
              <div 
                key={upgrade.id} 
                className={`upgrade-card ${isOwned ? 'owned' : ''} ${!isOwned && !canAfford ? 'cant-afford' : ''}`}
                onClick={() => handleCardTap(upgrade)}
                style={{ position: 'relative' }}
              >
                {isOwned && <div className="owned-badge">✓</div>}
                <div className="upgrade-emoji">{upgrade.emoji}</div>
                <div className="upgrade-name">{upgrade.name}</div>
                <div className="upgrade-price">⚡ {upgrade.price}</div>
                <div className="upgrade-effect">{upgrade.effect}</div>
              </div>
            );
          })}
        </div>
        {confirming && (
          <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.95)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 10, padding: 20 }}>
            <div style={{ background: '#1a1a1a', borderRadius: 16, padding: 16, textAlign: 'center', maxWidth: 200 }}>
              <div style={{ fontSize: 32, marginBottom: 8 }}>{confirming.emoji}</div>
              <div className="russo" style={{ marginBottom: 4 }}>{confirming.name}</div>
              <div style={{ color: '#C8E600', fontWeight: 'bold', marginBottom: 12 }}>⚡ {confirming.price}</div>
              <div style={{ fontSize: 12, color: '#aaa', marginBottom: 12 }}>{confirming.effect}</div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button onClick={() => setConfirming(null)} style={{ flex: 1, padding: 10, background: '#333', border: 'none', borderRadius: 12, color: '#e8e8e8' }}>Отмена</button>
                <button onClick={handleConfirm} style={{ flex: 1, padding: 10, background: '#C8E600', border: 'none', borderRadius: 12, color: '#0d0d0d', fontWeight: 'bold' }}>Купить</button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ========== NOTIFICATION COMPONENT ==========
  function Notification() {
    const [notification, setNotification] = useState(null);
    const busRef = useRef(window.GameBus);

    useEffect(() => {
      const bus = busRef.current;
      if (!bus) return;
      const handler = (data) => {
        setNotification(data);
        setTimeout(() => setNotification(null), 2500);
      };
      bus.on('notification', handler);
      return () => bus.off('notification', handler);
    }, []);

    if (!notification) return null;

    const getStyle = () => {
      switch (notification.type) {
        case 'success': return { className: 'notification success' };
        case 'achievement': return { className: 'notification achievement', icon: '🏆' };
        case 'levelup': return { className: 'notification levelup' };
        default: return { className: 'notification success' };
      }
    };

    const { className, icon } = getStyle();

    return (
      <div className={className}>
        {icon && <span style={{ marginRight: 6 }}>{icon}</span>}
        {notification.text}
      </div>
    );
  }

  // ========== ACHIEVEMENT POPUP COMPONENT ==========
  function AchievementPopup() {
    const [achievement, setAchievement] = useState(null);
    const busRef = useRef(window.GameBus);

    useEffect(() => {
      const bus = busRef.current;
      if (!bus) return;
      const handler = (data) => setAchievement(data);
      bus.on('achievement-unlocked', handler);
      return () => bus.off('achievement-unlocked', handler);
    }, []);

    if (!achievement) return null;

    return (
      <div className="achievement-overlay" onClick={() => setAchievement(null)}>
        <div className="achievement-modal" onClick={(e) => e.stopPropagation()}>
          <div className="achievement-emoji">{achievement.emoji}</div>
          <div className="achievement-name">{achievement.name}</div>
          <div className="achievement-desc">{achievement.description}</div>
          <button className="btn-confirm" onClick={() => setAchievement(null)}>ПОЛУЧЕНО!</button>
        </div>
      </div>
    );
  }

  // ========== MAIN APP COMPONENT ==========
  function App() {
    const [points, setPoints] = useState(0);
    const [level, setLevel] = useState(1);
    const [upgrades, setUpgrades] = useState({});
    const [boostCooldowns, setBoostCooldowns] = useState({});
    const [isLoaded, setIsLoaded] = useState(false);
    const busRef = useRef(window.GameBus);
    const saveTimerRef = useRef(null);

    // Load from localStorage
    useEffect(() => {
      try {
        const saved = localStorage.getItem('impulse-save');
        if (saved) {
          const data = JSON.parse(saved);
          if (data.points !== undefined) setPoints(data.points);
          if (data.level !== undefined) setLevel(data.level);
          if (data.upgrades) setUpgrades(data.upgrades);
          if (data.boostCooldowns) setBoostCooldowns(data.boostCooldowns);
        }
      } catch (e) { console.warn('Load error:', e); }
      setIsLoaded(true);
    }, []);

    // Save to localStorage every 5 seconds
    useEffect(() => {
      if (!isLoaded) return;
      saveTimerRef.current = setInterval(() => {
        try {
          localStorage.setItem('impulse-save', JSON.stringify({ points, level, upgrades, boostCooldowns }));
        } catch (e) { console.warn('Save error:', e); }
      }, 5000);
      return () => clearInterval(saveTimerRef.current);
    }, [points, level, upgrades, boostCooldowns, isLoaded]);

    // Listen to GameBus events
    useEffect(() => {
      const bus = busRef.current;
      if (!bus) return;

      const onPointsEarned = (amount) => {
        setPoints(prev => {
          const newPoints = prev + amount;
          // Check level thresholds (example: every 100 points)
          const newLevel = Math.floor(newPoints / 100) + 1;
          if (newLevel > level) {
            setLevel(newLevel);
            bus.emit('notification', { text: `УРОВЕНЬ ${newLevel}!`, type: 'levelup' });
          }
          bus.emit('game-state-update', { points: newPoints, level: newLevel });
          return newPoints;
        });
      };

      bus.on('points-earned', onPointsEarned);
      return () => bus.off('points-earned', onPointsEarned);
    }, [level]);

    // Boost cooldown timer
    useEffect(() => {
      const timer = setInterval(() => {
        setBoostCooldowns(prev => {
          const updated = { ...prev };
          let changed = false;
          Object.keys(updated).forEach(key => {
            if (updated[key] > 0) {
              updated[key] = Math.max(0, updated[key] - 1000);
              changed = true;
            }
          });
          return changed ? updated : prev;
        });
      }, 1000);
      return () => clearInterval(timer);
    }, []);

    const handleBoostUse = useCallback((boost) => {
      const bus = busRef.current;
      if (!boost) return;
      // Start cooldown
      setBoostCooldowns(prev => ({ ...prev, [boost.id]: boost.duration * 1000 }));
      // Emit boost activated
      bus?.emit('boost-activated', { id: boost.id, type: boost.type });
      // Show notification
      bus?.emit('notification', { text: `${boost.emoji} ${boost.name} активирован!`, type: 'success' });
    }, []);

    const handleUpgradePurchase = useCallback((upgrade) => {
      const bus = busRef.current;
      if (!upgrade) return;
      setPoints(prev => {
        const newPoints = prev - upgrade.price;
        setUpgrades(prevUpgrades => ({ ...prevUpgrades, [upgrade.id]: true }));
        bus?.emit('upgrade-purchased', { id: upgrade.id });
        bus?.emit('notification', { text: `Улучшение "${upgrade.name}" получено!`, type: 'success' });
        return newPoints;
      });
    }, []);

    if (!isLoaded) return null;

    return (
      <div style={{ minHeight: '100vh', background: '#0d0d0d', color: '#e8e8e8', fontFamily: "'Manrope', sans-serif", paddingBottom: 150, paddingTop: 70 }}>
        <TopBar 
          points={points} 
          level={level} 
          boosts={window.GAME_DATA?.boosts} 
          boostCooldowns={boostCooldowns}
          onBoostUse={handleBoostUse}
        />
        <ShopPanel 
          points={points} 
          upgrades={upgrades} 
          onPurchase={handleUpgradePurchase} 
        />
        <Notification />
        <AchievementPopup />
        {/* Game canvas placeholder - Phaser will mount here */}
        <div id="game-canvas" style={{ position: 'absolute', inset: '70px 0 150px 0' }} />
      </div>
    );
  }

  // Export to window
  window.GameUI = App;

  // Auto-mount if container exists
  if (typeof window.ReactDOM !== 'undefined' && document.getElementById('game-ui-root')) {
    window.ReactDOM.render(window.React.createElement(App), document.getElementById('game-ui-root'));
  }
})();