// Цялата "AI" част на проекта е тук.
// Използваме готовата библиотека face-api, която съдържа вече обучени
// невронни мрежи. Ние не обучаваме нищо — само зареждаме моделите и ги ползваме.

import * as faceapi from '@vladmandic/face-api';

// Откъде се изтеглят моделите (теглата на невронните мрежи).
// Версията е същата като на библиотеката в package.json.
const MODEL_URL = 'https://cdn.jsdelivr.net/npm/@vladmandic/face-api@1.7.15/model/';

// 7-те емоции, които моделът разпознава, с български имена, емоджи и цвят.
export const EMOTIONS = {
  happy: { label: 'Щастие', emoji: '😄', color: '#f5b700' },
  sad: { label: 'Тъга', emoji: '😢', color: '#3b82f6' },
  angry: { label: 'Гняв', emoji: '😠', color: '#ef4444' },
  surprised: { label: 'Изненада', emoji: '😲', color: '#a855f7' },
  fearful: { label: 'Страх', emoji: '😨', color: '#14b8a6' },
  disgusted: { label: 'Отвращение', emoji: '🤢', color: '#22c55e' },
  neutral: { label: 'Неутрално', emoji: '😐', color: '#9ca3af' },
};

// Зарежда двата модела, които ни трябват:
//  1. tinyFaceDetector  – намира къде на картината има лице;
//  2. faceExpressionNet – казва каква емоция изразява това лице.
// Зареждането става само веднъж: ако се извика пак, връща същото обещание (Promise).
let loading = null;
export function loadModels() {
  loading ??= (async () => {
    await faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL);
    await faceapi.nets.faceExpressionNet.loadFromUri(MODEL_URL);
  })();
  return loading;
}

// Настройки на детектора:
//  inputSize – колко голяма е картинката, която моделът гледа (по-малко = по-бързо);
//  scoreThreshold – колко сигурен трябва да е, че е лице (0–1).
const detectorOptions = new faceapi.TinyFaceDetectorOptions({ inputSize: 320, scoreThreshold: 0.5 });

// Анализира един кадър от видеото.
// Връща null, ако няма лице, или обект:
//   box         – правоъгълникът около лицето { x, y, width, height }
//   expressions – вероятност за всяка емоция, напр. { happy: 0.92, sad: 0.01, ... }
//   top         – емоцията с най-висока вероятност, напр. 'happy'
export async function detectEmotion(video) {
  const result = await faceapi.detectSingleFace(video, detectorOptions).withFaceExpressions();
  if (!result) return null;

  const expressions = { ...result.expressions };
  let top = 'neutral';
  for (const key of Object.keys(EMOTIONS)) {
    if ((expressions[key] ?? 0) > (expressions[top] ?? 0)) top = key;
  }

  const { x, y, width, height } = result.detection.box;
  return { box: { x, y, width, height }, expressions, top };
}
