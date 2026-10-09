'use client';
/* Editorial illustrations may also use images uploaded in Concept Studio. */
/* eslint-disable @next/next/no-img-element */
import { useId, useState } from 'react';
import Image from 'next/image';
import type { Locale } from '@/app/types';
import styles from './visual-learning.module.css';

const copy = {
  ja: { title: '葉っぱの中で、何が起きる？', intro: '光・水・空気。それぞれの役割を、選んで見てみよう。', group: '光合成に必要なもの', labels: ['光', '水', '二酸化炭素'], roles: ['エネルギーを届ける', '根から葉へ届く材料', '糖の炭素は、空気から'], text: ['葉の葉緑体が光のエネルギーを受け取り、糖をつくる反応に利用します。光そのものが、植物の体の材料になるわけではありません。', '根から取り込まれた水は、茎を通って葉へ運ばれます。光合成で放出される酸素は、水に由来します。', '二酸化炭素は、葉の小さな穴「気孔」から入ります。その炭素が、糖をつくる材料になります。'], result: '光のエネルギーで、水と二酸化炭素から糖をつくり、酸素を放出します。', note: '役割を示す模式図です。反応速度や量を再現する実験ではありません。', alt: '日光を受ける緑の葉と、土の中に広がる根のイラスト' },
  en: { title: 'What happens inside a leaf?', intro: 'Light, water and air. Choose one to explore its role.', group: 'What photosynthesis needs', labels: ['Light', 'Water', 'Carbon dioxide'], roles: ['A source of energy', 'From roots to leaves', 'Carbon comes from the air'], text: ['Chloroplasts capture light energy and use it in the reactions that make sugars. Light itself is not the material that builds a plant’s body.', 'Water absorbed by the roots travels through the stem to the leaves. The oxygen released during photosynthesis comes from water.', 'Carbon dioxide enters through tiny openings in leaves called stomata. Its carbon becomes part of the sugars the plant makes.'], result: 'Light energy helps turn water and carbon dioxide into sugars, releasing oxygen.', note: 'A diagram of roles, not a simulation of reaction rates or quantities.', alt: 'Botanical illustration of green leaves in sunlight and roots spreading through soil' },
  zh: { title: '叶片里，正在发生什么？', intro: '光、水和空气。选择一种，看看它的作用。', group: '光合作用需要什么', labels: ['光', '水', '二氧化碳'], roles: ['提供能量', '从根部送到叶片的原料', '糖中的碳来自空气'], text: ['叶绿体吸收光能，将其用于制造糖的反应。光本身并不是构成植物身体的物质。', '根部吸收的水经过茎输送到叶片。光合作用释放的氧气来自水。', '二氧化碳通过叶片上的小孔——气孔进入。它所含的碳成为制造糖的原料。'], result: '利用光能，把水和二氧化碳转化为糖，并释放氧气。', note: '此图说明各部分的作用，并非反应速度或数量的模拟实验。', alt: '阳光下的绿叶和在土壤中舒展的根系的植物插画' },
};

export default function PhotosynthesisLab({ locale, imageUrl, imageAlt, imageCaption }: { locale: Locale; imageUrl?: string; imageAlt?: string; imageCaption?: string }) {
  const [selected, setSelected] = useState(0);
  const detailId = useId();
  const t = copy[locale];
  return <section className={`${styles.lab} ${styles.botany}`} aria-label={t.title}>
    <h2>{t.title}</h2><p>{t.intro}</p>
    <figure className={styles.plant}>{imageUrl ? <img src={imageUrl} alt={imageAlt || t.alt} width={1536} height={1024} decoding="async"/> : <Image src="/knowledge/photosynthesis-botanical.png" alt={t.alt} width={1536} height={1024} sizes="(max-width: 700px) 100vw, 50vw"/>}{imageUrl && imageCaption ? <figcaption className={styles.note}>{imageCaption}</figcaption> : null}</figure>
    <div className={styles.ingredients} role="group" aria-label={t.group}>
      {t.labels.map((label, i) => <button key={label} aria-pressed={selected === i} aria-controls={detailId} data-ingredient={i} onClick={() => setSelected(i)}><span aria-hidden="true">{['☀', 'H₂O', 'CO₂'][i]}</span>{label}</button>)}
    </div>
    <div id={detailId} className={styles.ingredientDetail} aria-live="polite"><div key={selected} className={styles.reveal}><h3>{t.roles[selected]}</h3><p>{t.text[selected]}</p></div></div>
    <p className={styles.botanyResult}>{t.result}</p><small className={styles.note}>{t.note} <a href="https://openstax.org/books/biology-2e/pages/8-2-the-light-dependent-reactions-of-photosynthesis" target="_blank" rel="noreferrer">OpenStax · Biology 2e, §8.2</a></small>
  </section>;
}
