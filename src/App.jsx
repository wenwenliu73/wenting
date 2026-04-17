import React, { useEffect, useMemo, useRef, useState } from 'react';

function formatTime(totalSeconds) {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function clampNumber(value, min, max) {
  const num = parseInt(value || '0', 10) || 0;
  return Math.min(max, Math.max(min, num));
}

function playTone(duration = 180, frequency = 880, volume = 0.05) {
  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    const audioCtx = new AudioContextClass();
    const oscillator = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();

    oscillator.type = 'sine';
    oscillator.frequency.value = frequency;
    gainNode.gain.value = volume;

    oscillator.connect(gainNode);
    gainNode.connect(audioCtx.destination);
    oscillator.start();

    setTimeout(() => {
      oscillator.stop();
      audioCtx.close();
    }, duration);
  } catch (error) {
    console.error('Audio playback failed:', error);
  }
}

export default function App() {
  const [minutesInput, setMinutesInput] = useState('25');
  const [secondsInput, setSecondsInput] = useState('0');
  const [secondsLeft, setSecondsLeft] = useState(1500);
  const [totalSeconds, setTotalSeconds] = useState(1500);
  const [isRunning, setIsRunning] = useState(false);
  const [finished, setFinished] = useState(false);
  const [soundOn, setSoundOn] = useState(true);
  const [ambientOn, setAmbientOn] = useState(false);
  const [mode, setMode] = useState('pomodoro');
  const intervalRef = useRef(null);

  const playFinishAlarm = () => {
    if (!soundOn) return;
    playTone(180, 880, 0.05);
    setTimeout(() => playTone(180, 740, 0.05), 220);
    setTimeout(() => playTone(260, 988, 0.05), 480);
  };

  const playAmbientTick = () => {
    if (!ambientOn || !isRunning || secondsLeft <= 0) return;
    playTone(40, 440, 0.01);
  };

  useEffect(() => {
    if (!isRunning || secondsLeft <= 0) return;

    intervalRef.current = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (ambientOn && prev > 1) playAmbientTick();

        if (prev <= 1) {
          if (intervalRef.current) clearInterval(intervalRef.current);
          setIsRunning(false);
          setFinished(true);
          playFinishAlarm();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [isRunning, ambientOn, soundOn]);

  const progress = useMemo(() => {
    return Math.min(100, Math.max(0, (secondsLeft / Math.max(totalSeconds, 1)) * 100));
  }, [secondsLeft, totalSeconds]);

  const applyCustomTime = () => {
    const mins = clampNumber(minutesInput, 0, 999);
    const secs = clampNumber(secondsInput, 0, 59);
    const total = mins * 60 + secs;
    setMode('custom');
    setTotalSeconds(total);
    setSecondsLeft(total);
    setIsRunning(false);
    setFinished(false);
  };

  const applyPreset = (nextMode) => {
    const total = nextMode === 'pomodoro' ? 25 * 60 : 5 * 60;
    setMode(nextMode);
    setMinutesInput(String(Math.floor(total / 60)));
    setSecondsInput(String(total % 60));
    setTotalSeconds(total);
    setSecondsLeft(total);
    setIsRunning(false);
    setFinished(false);
  };

  const handleStart = () => {
    if (secondsLeft > 0) {
      setIsRunning(true);
      setFinished(false);
    }
  };

  const handlePause = () => setIsRunning(false);

  const handleReset = () => {
    setSecondsLeft(totalSeconds);
    setIsRunning(false);
    setFinished(false);
  };

  const modeLabel =
    mode === 'pomodoro' ? '番茄鐘專注模式' : mode === 'shortBreak' ? '短休息模式' : '自訂倒數模式';

  return (
    <div className="page-shell">
      <div className="timer-card">
        <div className="icon-badge">⏳</div>
        <h1>療癒系倒數計時器</h1>
        <p className="subtitle">支援番茄鐘、背景音效、分＋秒設定與自動響鈴</p>

        <div className="preset-grid">
          <button className={`btn ${mode === 'pomodoro' ? 'btn-primary' : 'btn-outline'}`} onClick={() => applyPreset('pomodoro')}>
            ☕ 25 分鐘番茄鐘
          </button>
          <button className={`btn ${mode === 'shortBreak' ? 'btn-primary' : 'btn-outline'}`} onClick={() => applyPreset('shortBreak')}>
            🌿 5 分鐘短休息
          </button>
        </div>

        <div className="input-section">
          <label>自訂時間（分＋秒）</label>
          <div className="time-input-row">
            <input
              type="number"
              min="0"
              value={minutesInput}
              onChange={(e) => setMinutesInput(e.target.value)}
              placeholder="分"
            />
            <input
              type="number"
              min="0"
              max="59"
              value={secondsInput}
              onChange={(e) => setSecondsInput(e.target.value)}
              placeholder="秒"
            />
            <button className="btn btn-gradient" onClick={applyCustomTime}>套用時間</button>
          </div>
        </div>

        <div className="display-panel">
          <div className="mode-label">{modeLabel}</div>
          <div className="time-display">{formatTime(secondsLeft)}</div>
          <div className="progress-track">
            <div className="progress-bar" style={{ width: `${progress}%` }} />
          </div>
          {finished && <div className="done-message">時間到囉！辛苦了，休息一下吧 🌷</div>}
        </div>

        <div className="control-grid">
          <button className="btn btn-dark" onClick={handleStart}>▶ 開始</button>
          <button className="btn btn-soft" onClick={handlePause}>⏸ 暫停</button>
          <button className="btn btn-outline" onClick={handleReset}>↺ 重設</button>
        </div>

        <div className="control-grid two-col">
          <button className="btn btn-outline" onClick={() => setAmbientOn((prev) => !prev)}>
            {ambientOn ? '🔊' : '🔇'} 背景音效 {ambientOn ? '開啟' : '關閉'}
          </button>
          <button className="btn btn-outline" onClick={() => setSoundOn((prev) => !prev)}>
            {soundOn ? '🔔' : '🔕'} 結束響鈴 {soundOn ? '開啟' : '關閉'}
          </button>
        </div>
      </div>
    </div>
  );
}
