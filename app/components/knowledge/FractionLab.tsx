'use client';
import { useId, useState } from 'react';
import type { Locale } from '@/app/types';
import styles from './visual-learning.module.css';

// Equal angular sectors of equal-radius circles preserve the area comparison.
function FractionCircle({ factor }: { factor: number }) {
  const count = 3 * factor;
  return <svg viewBox="0 0 200 200" aria-hidden="true" className={styles.fractionCircle}>
    {Array.from({ length: count }, (_, i) => {
      const start = -Math.PI / 2 + i * 2 * Math.PI / count;
      const end = start + 2 * Math.PI / count;
      const point = (angle: number) => `${(100 + 91 * Math.cos(angle)).toFixed(4)} ${(100 + 91 * Math.sin(angle)).toFixed(4)}`;
      return <path key={i} data-filled={i < 2 * factor} d={`M 100 100 L ${point(start)} A 91 91 0 0 1 ${point(end)} Z`}/>;
    })}
    <circle cx="100" cy="100" r="91"/>
  </svg>;
}
export default function FractionLab({ locale }: { locale: Locale }) {
  const [factor, setFactor] = useState(2);
  const inputId = useId();
  const t = (ja: string, en: string, zh: string) => ({ ja, en, zh })[locale];
  return <section className={`${styles.lab} ${styles.fractions}`} aria-label={t('分数を動かして確かめる','Explore equivalent fractions','动手探索等值分数')}>
    <h2>{t('細かく分けると、量は変わる？','More pieces. More cake?','分得更细，数量会改变吗？')}</h2>
    <p>{t('同じ大きさの円で、色の付いた2/3を比べよう。変えるのは、切り分け方だけ。','Compare two thirds of equal-sized circles. Change only how one is divided.','用一样大的圆比较三分之二，只改变其中一个圆的分法。')}</p>
    <div className={styles.comparison}>
      <figure><FractionCircle factor={1}/><figcaption>{t('もとの分け方','Before dividing','原来的分法')}<strong>2/3</strong></figcaption></figure>
      <span className={styles.equals} aria-hidden="true">=</span>
      <figure><FractionCircle factor={factor}/><figcaption>{t('いまの分け方','Your division','现在的分法')}<strong>{2 * factor}/{3 * factor}</strong></figcaption></figure>
    </div>
    <label className={styles.rangeLabel} htmlFor={inputId}>{t('各部分を何等分する？','Divide each part into…','每份再等分为…')}<span>×{factor}</span></label>
    <input id={inputId} className={styles.range} type="range" min={1} max={4} step={1} value={factor} onChange={e => setFactor(Number(e.target.value))}/>
    <div className={styles.ticks} aria-hidden="true">{[1, 2, 3, 4].map(n => <span key={n}>×{n}</span>)}</div>
    <output htmlFor={inputId} className={styles.result} aria-live="polite"><strong>2/3 = {2 * factor}/{3 * factor}</strong><span>{t(`全体は${3 * factor}個、色は${2 * factor}個。色の面積は同じ。`, `${2 * factor} of ${3 * factor} equal pieces are shaded. The shaded area is unchanged.`, `共${3 * factor}份，涂色${2 * factor}份。涂色面积不变。`)}</span></output>
  </section>;
}
