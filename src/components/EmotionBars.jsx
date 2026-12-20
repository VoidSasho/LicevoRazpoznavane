import { EMOTIONS } from '../emotions.js';

// Показва по една лента за всяка емоция — колкото по-дълга, толкова по-вероятна.
export default function EmotionBars({ expressions }) {
  return (
    <ul className="bars">
      {Object.entries(EMOTIONS).map(([key, emotion]) => {
        const percent = Math.round((expressions?.[key] ?? 0) * 100);
        return (
          <li key={key}>
            <span className="bar-label">
              {emotion.emoji} {emotion.label}
            </span>
            <span className="bar-track">
              <span className="bar-fill" style={{ width: `${percent}%`, background: emotion.color }} />
            </span>
            <span className="bar-value">{percent}%</span>
          </li>
        );
      })}
    </ul>
  );
}
