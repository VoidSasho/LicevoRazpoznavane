import { useEffect, useRef, useState } from 'react';
import { EMOTIONS, detectEmotion, loadModels } from './emotions.js';
import EmotionBars from './components/EmotionBars.jsx';

// Колко милисекунди да чакаме между два анализа (≈ 6–7 пъти в секунда).
const DETECT_EVERY_MS = 150;

export default function App() {
  const [modelStatus, setModelStatus] = useState('loading'); // 'loading' | 'ready' | 'error'
  const [cameraOn, setCameraOn] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null); // последният резултат от detectEmotion

  // useRef пази стойности, които не трябва да предизвикват прерисуване.
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const timerRef = useRef(null);
  const runningRef = useRef(false);

  // 1) При отваряне на страницата: зареждаме моделите веднъж.
  useEffect(() => {
    loadModels()
      .then(() => setModelStatus('ready'))
      .catch(() => setModelStatus('error'));
    return () => stopCamera(); // при затваряне спираме камерата
  }, []);

  // 2) Пускане на камерата.
  async function startCamera() {
    setError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 } });
      streamRef.current = stream;
      videoRef.current.srcObject = stream;
      await videoRef.current.play();
      setCameraOn(true);
      runningRef.current = true;
      detectLoop();
    } catch {
      setError('Няма достъп до камерата. Разрешете я от иконата до адреса в браузъра.');
    }
  }

  // 3) Спиране на камерата.
  function stopCamera() {
    runningRef.current = false;
    clearTimeout(timerRef.current);
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setCameraOn(false);
    setResult(null);
    clearCanvas();
  }

  // 4) Цикълът: анализирай кадър → нарисувай → изчакай → пак.
  // Следващият анализ започва чак след като предишният свърши,
  // за да не се трупат заявки, ако компютърът е по-бавен.
  async function detectLoop() {
    if (!runningRef.current) return;
    const video = videoRef.current;
    if (video && video.readyState >= 2) {
      const r = await detectEmotion(video);
      if (!runningRef.current) return;
      setResult(r);
      drawBox(r);
    }
    timerRef.current = setTimeout(detectLoop, DETECT_EVERY_MS);
  }

  // Рисува рамка около лицето и надпис с емоцията върху <canvas> над видеото.
  function drawBox(r) {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (!r) return;

    const emotion = EMOTIONS[r.top];
    // Видеото е огледално (като в огледало), затова обръщаме и x на рамката.
    const x = canvas.width - r.box.x - r.box.width;
    const { y, width, height } = r.box;

    ctx.lineWidth = 3;
    ctx.strokeStyle = emotion.color;
    ctx.strokeRect(x, y, width, height);

    const text = `${emotion.label} ${Math.round(r.expressions[r.top] * 100)}%`;
    ctx.font = 'bold 18px system-ui, sans-serif';
    const textWidth = ctx.measureText(text).width;
    ctx.fillStyle = emotion.color;
    ctx.fillRect(x, y - 28, textWidth + 12, 26);
    ctx.fillStyle = '#111';
    ctx.fillText(text, x + 6, y - 9);
  }

  function clearCanvas() {
    const canvas = canvasRef.current;
    canvas?.getContext('2d').clearRect(0, 0, canvas.width, canvas.height);
  }

  const top = result ? EMOTIONS[result.top] : null;

  return (
    <div className="app">
      <h1>Разпознаване на емоции 🎭</h1>
      <p className="muted">Всичко се изпълнява във вашия браузър — видеото не се изпраща никъде.</p>

      <div className="controls">
        {!cameraOn ? (
          <button onClick={startCamera} disabled={modelStatus !== 'ready'}>
            {modelStatus === 'loading' ? 'Зареждане на модела…' : 'Включи камерата'}
          </button>
        ) : (
          <button className="secondary" onClick={stopCamera}>
            Спри камерата
          </button>
        )}
      </div>

      {modelStatus === 'error' && <p className="error">Моделите не се заредиха. Проверете интернет връзката и презаредете.</p>}
      {error && <p className="error">{error}</p>}

      <div className="layout">
        <div className="video-box">
          <video ref={videoRef} muted playsInline />
          <canvas ref={canvasRef} />
          {!cameraOn && <div className="placeholder">Камерата е изключена</div>}
        </div>

        <div className="panel">
          <div className="big-emotion">
            {top ? (
              <>
                <span className="emoji">{top.emoji}</span>
                <span>{top.label}</span>
              </>
            ) : (
              <span className="muted">{cameraOn ? 'Не виждам лице…' : '—'}</span>
            )}
          </div>
          <EmotionBars expressions={result?.expressions} />
        </div>
      </div>
    </div>
  );
}
