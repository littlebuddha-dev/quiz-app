'use client';
import { useState } from 'react';
import Image from 'next/image';
import type { Locale } from '@/app/types';
import styles from './knowledge.module.css';
const copy = {
 ja: {title:'地球の質量を変えてみる',mass:'地球の質量',gravity:'地表の重力加速度',speed:'円軌道速度の比',note:'地球の半径と軌道半径は固定。各質量で成立する円軌道を比較します。図は縮尺・実時間とは異なります。',reset:'リセット',pause:'一時停止',play:'再生'},
 en: {title:'Change Earth’s mass',mass:'Earth’s mass',gravity:'Surface gravity',speed:'Circular orbital speed ratio',note:'Earth and orbit radii stay fixed. Comparing circular orbits for each mass, not a sudden mass change. Diagram is not to scale or real time.',reset:'Reset',pause:'Pause',play:'Play'},
 zh: {title:'改变地球的质量',mass:'地球质量',gravity:'表面重力加速度',speed:'圆轨道速度比',note:'地球半径与轨道半径固定。比较各质量下的圆轨道。示意图不按比例或实际时间呈现。',reset:'重置',pause:'暂停',play:'播放'},
};
export default function GravityLab({locale}: {locale: Locale}) {
 const [mass,setMass]=useState(1); const [paused,setPaused]=useState(false); const t=copy[locale];
 return <section className={styles.lab} aria-label={t.title}><div className={styles.labHeading}><h3>{t.title}</h3><button onClick={()=>setPaused(!paused)}>{paused?t.play:t.pause}</button></div><div className={styles.universe}><Image src="/knowledge/earth.png" alt="" width={1024} height={1024} className={styles.earth} priority /><svg viewBox="0 0 600 280" className={styles.orbit} aria-hidden="true"><ellipse cx="300" cy="140" rx="240" ry="94" /><g style={{animationDuration:`${12/Math.sqrt(mass)}s`,animationPlayState:paused?'paused':'running'}}><circle cx="0" cy="0" r="7" /></g></svg></div><div className={styles.labControl}><label htmlFor="earth-mass">{t.mass}</label><output htmlFor="earth-mass">{mass.toFixed(1)} ×</output><input id="earth-mass" type="range" min="0.5" max="3" step="0.1" value={mass} onChange={e=>setMass(Number(e.target.value))}/></div><div className={styles.readings} aria-live="polite"><span>{t.gravity}<strong>{(9.81*mass).toFixed(2)} <small>m/s²</small></strong></span><span>{t.speed}<strong>{Math.sqrt(mass).toFixed(2)} <small>×</small></strong></span><button onClick={()=>{setMass(1);setPaused(false);}}>{t.reset}</button></div><p className={styles.labNote}>{t.note}</p></section>;
}
