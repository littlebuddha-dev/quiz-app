'use client';

import { useId, useState } from 'react';
import type { Locale } from '@/app/types';
import styles from './visual-learning.module.css';

const faces = [1, 2, 3, 4, 5, 6];
const labels = {
  ja: ['合計を選ぼう', '行は赤、列は青の目。枠で囲んだマスが選んだ合計です。', '合計', '確率'],
  en: ['Pick a sum', 'Rows show red rolls and columns show blue rolls. Outlined cells match your sum.', 'Sum', 'Probability'],
  zh: ['选择点数之和', '行代表红骰子，列代表蓝骰子。带框的格子符合所选的和。', '点数之和', '概率'],
};

export default function DiceLab({ locale }: { locale: Locale }) {
  const [sum, setSum] = useState(7);
  const id = useId();
  const [title, guide, label, probability] = labels[locale];
  const count = faces.filter(red => faces.includes(sum - red)).length;
  return (
    <section className={`${styles.lab} ${styles.fractions}`}>
      <h2>{title}</h2>
      <p>{guide}</p>
      <table className={styles.dice} aria-label={guide}>
        <thead><tr><th>+</th>{faces.map(blue => <th scope="col" key={blue}>{blue}</th>)}</tr></thead>
        <tbody>
          {faces.map(red => (
            <tr key={red}>
              <th scope="row">{red}</th>
              {faces.map(blue => (
                <td key={blue} data-match={red + blue === sum}>{red + blue}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <label htmlFor={id} className={styles.rangeLabel}>{label}<span>{sum}</span></label>
      <input id={id} className={styles.range} type="range" min="2" max="12" value={sum}
        onChange={event => setSum(event.currentTarget.valueAsNumber)} />
      <output htmlFor={id}>{probability}　{count} / 36</output>
    </section>
  );
}
