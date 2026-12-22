'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePreferredLocale } from '@/app/hooks/usePreferredLocale';
import type { Locale } from '@/app/types';
import { blankConcept, DOMAINS, LOCALES, publicationIssues, validateConcept, type ConceptRecord, type KnowledgeConcept } from '@/lib/knowledge-model';
import type { SaveCommand } from '@/lib/knowledge-store';
import styles from './studio.module.css';
import AuthoringPanel from './AuthoringPanel';
import LearningEditor from './LearningEditor';
import VisualPanel from './VisualPanel';
import { conceptQuality } from '@/lib/concept-quality';

type QuizOption = { id: string; translations: { locale: string; title: string }[] };
type Section = 'content' | 'media' | 'links' | 'publish';
const domainNames = {
  ja: ['宇宙','生命','人間','社会','数','言葉','物質','技術','芸術','地球'],
  en: ['Space','Life','Human','Society','Math','Language','Matter','Technology','Art','Earth'],
  zh: ['宇宙','生命','人类','社会','数学','语言','物质','技术','艺术','地球'],
};
export default function ConceptAdmin({ initialRecords }: { initialRecords: ConceptRecord[] }) {
  const { locale, setLocale } = usePreferredLocale();
  const t = (ja: string, en: string, zh: string) => ({ ja, en, zh })[locale];
  const [records, setRecords] = useState(initialRecords);
  const [selected, setSelected] = useState<ConceptRecord | null>(null);
  const [draft, setDraft] = useState<KnowledgeConcept>(blankConcept);
  const [editing, setEditing] = useState(false);
  const [contentLocale, setContentLocale] = useState<Locale>('ja');
  const [section, setSection] = useState<Section>('content');
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [reviewed, setReviewed] = useState(false);
  const [quizQuery, setQuizQuery] = useState('');
  const [quizOptions, setQuizOptions] = useState<QuizOption[]>([]);
  const [imports, setImports] = useState<KnowledgeConcept[]>([]);
  const dirty = editing && JSON.stringify(draft) !== JSON.stringify(selected?.draft ?? blankConcept());
  const issues = editing ? publicationIssues(draft, records) : [];
  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => { if (dirty) event.preventDefault(); };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);
  const canLeave = () => !dirty || window.confirm(t('未保存の変更を破棄しますか？','Discard unsaved changes?','放弃未保存的更改？'));
  const patch = (value: Partial<KnowledgeConcept>) => { setDraft(d => ({ ...d, ...value })); setReviewed(false); setMessage(''); };
  const open = (record: ConceptRecord | null, incoming?: KnowledgeConcept) => {
    if (!canLeave()) return;
    setSelected(record); setDraft(structuredClone(incoming ?? record?.draft ?? blankConcept()));
    setEditing(true); setReviewed(false); setError(''); setMessage(''); setSection('content');
  };
  function issueLabel(issue: string): string {
    const [key, part, lang] = issue.split('.');
    const names: Record<string,string> = {learning:t('学習設計（3言語の目標・具体例・誤解・応用・選択肢解説）','Learning design (goals, examples, misconceptions, transfer and answer explanations in all languages)','教学设计（三种语言的目标、实例、误解、迁移与选项解释）'),slug:t('URL名','URL slug','URL名称'),title:t('Concept名','Concept name','概念名称'),summary:t('概要','Summary','概要'),hook:t('Discoverの問い','Discovery question','发现页问题'),question:t('問題文','Question','题目'),levels:t('段階別の説明','Explanation depth','分层解释'),answers:t('選択肢（重複不可）','Answer options (must be distinct)','选项（不可重复）'),sources:t('出典名とHTTPS URL','Source name and HTTPS URL','来源名称与HTTPS URL'),quizIds:t('クイズの紐付け','Quiz links','测验关联'),prerequisites:t('前提知識の公開状態・循環','Prerequisite publication / cycle','前置知识发布状态与循环'),relations:t('関連Conceptの存在','Related concept availability','相关概念是否存在'),relatedSlugs:t('関連Concept','Related concepts','相关概念'),prerequisiteSlugs:t('前提知識','Prerequisites','前置知识'),imageAlt:t('画像の代替テキスト','Image alt text','图片替代文本'),imageCaption:t('画像キャプション','Image caption','图片说明'),imageUrl:t('画像URL','Image URL','图片URL'),videoUrl:t('動画URL','Video URL','视频URL'),audioUrl:t('音声URL','Audio URL','音频URL'),correct:t('正解番号','Correct option','正确选项'),domain:t('分野','Domain','领域'),sortOrder:t('表示順','Order','排序'),formula:t('数式','Formula','公式')};
    const suffix = LOCALES.includes(part as Locale) ? part : lang && LOCALES.includes(lang as Locale) ? `${Number(part)+1} / ${lang}` : /^\d+$/.test(part??'') ? String(Number(part)+1) : issue.includes(':') ? issue.split(':')[1] : '';
    return (names[key] ?? issue) + (suffix ? ` · ${suffix}` : '');
  }
  function explain(code: string): string {
    const messages: Record<string, string> = {
      CONFLICT: t('別の編集が保存されています。入力をエクスポートしてから再読み込みしてください。','Another edit was saved. Export your input before reloading.','其他编辑已保存。请先导出当前输入，再重新加载。'),
      VALIDATION: t('入力内容を確認してください。','Check the indicated fields.','请检查以下字段。'),
      REVIEW_REQUIRED: t('出典と3言語の内容を確認してください。','Review the sources and all three languages.','请核查来源和三种语言的内容。'),
      DEPENDENTS: t('このConceptを前提知識にしている公開Conceptがあります。先に関連を変更してください。','Published concepts depend on this concept. Update their prerequisites first.','有已发布概念依赖此概念，请先修改前置关系。'),
      UNAUTHORIZED: t('ログインし直してください。','Please sign in again.','请重新登录。'),
      FORBIDDEN: t('管理者権限が必要です。','Administrator access is required.','需要管理员权限。'),
      CONFIG_ERROR: t('既存のAI設定でAPIキーを設定してください。','Configure the API key in your existing AI settings.','请在现有AI设置中配置API密钥。'),
      BUDGET_EXCEEDED: t('AI予算上限に達しました。','AI budget limit reached.','已达到AI预算上限。'),
    };
    return messages[code] ?? t(`処理に失敗しました (${code})。入力は保持されています。`,`Operation failed (${code}). Your input is preserved.`,`操作失败 (${code})，输入已保留。`);
  }
  async function request<T>(url: string, init?: RequestInit) {
    const response = await fetch(url, init);
    const data = await response.json() as T & { error?: string; issues?: string[] };
    if (!response.ok) throw new Error(explain(data.error ?? 'SERVER_ERROR') + (data.issues?.length ? '\n' + data.issues.map(issueLabel).join('\n') : ''));
    return data;
  }
  async function save(action: SaveCommand['action'], restoreVersion?: number) {
    setBusy(true); setError(''); setMessage('');
    try {
      if (!selected && records.some(r => r.draft.slug === draft.slug)) throw new Error(t('このURL名は使用済みです。一覧から編集してください。','This slug already exists. Edit it from the list.','此URL名称已存在，请从列表编辑。'));
      const { record } = await request<{ record: ConceptRecord }>('/api/admin/concepts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action, draft, version: selected?.version ?? 0, reviewed, restoreVersion, create: !selected }) });
      setRecords(all => [...all.filter(r => r.draft.slug !== record.draft.slug), record].sort((a,b)=>a.draft.sortOrder-b.draft.sortOrder||a.draft.slug.localeCompare(b.draft.slug)));
      setSelected(record); setDraft(record.draft); setReviewed(false);
      setMessage(t('保存しました。','Saved.','已保存。'));
    } catch (e) { setError(e instanceof Error ? e.message : explain('SERVER_ERROR')); }
    finally { setBusy(false); }
  }
  function downloadDraft() {
    const url = URL.createObjectURL(new Blob([JSON.stringify({ format: 'cue-concepts-v1', records: [{ draft }] }, null, 2)], { type: 'application/json' }));
    const a = document.createElement('a'); a.href = url; a.download = `${draft.slug || 'concept'}-draft.json`; a.click(); URL.revokeObjectURL(url);
  }
  async function importFile(file?: File) {
    if (!file) return;
    setError('');
    try {
      if (file.size > 10000000) throw new Error(t('ファイルは10MB以下にしてください。','Use a file smaller than 10MB.','文件须小于10MB。'));
      const data = JSON.parse(await file.text());
      if (data.format !== 'cue-concepts-v1' || !Array.isArray(data.records) || !data.records.length || data.records.length > 500) throw new Error('Invalid concept file');
      const incoming = data.records.map((r: ConceptRecord) => r.draft) as KnowledgeConcept[];
      const invalid = incoming.flatMap(c => validateConcept(c));
      if (invalid.length) throw new Error(t('ファイルの項目が不正です: ','Invalid fields: ','无效字段：') + invalid.slice(0, 12).join(', '));
      setImports(incoming);
    } catch (e) { setError(e instanceof Error ? e.message : explain('BAD_JSON')); }
  }
  async function uploadImage(file?: File) {
    if (!file) return;
    setBusy(true); setError('');
    try {
      const body = new FormData(); body.set('file', file);
      const result = await request<{imageUrl:string}>('/api/admin/concepts/upload', {method:'POST',body});
      patch({imageUrl:result.imageUrl,imageAlt:undefined,imageCaption:undefined});
      setMessage(t('画像をアップロードしました。下書きを保存してください。','Image uploaded. Save the draft to keep the link.','图片已上传，请保存草稿。'));
    } catch(e) { setError(e instanceof Error ? e.message : explain('SERVER_ERROR')); }
    finally { setBusy(false); }
  }
  async function searchQuizzes() {
    setBusy(true); setError('');
    try { setQuizOptions((await request<{ quizzes: QuizOption[] }>(`/api/admin/concepts?quizzes=1&q=${encodeURIComponent(quizQuery)}`)).quizzes); }
    catch (e) { setError(e instanceof Error ? e.message : explain('SERVER_ERROR')); }
    finally { setBusy(false); }
  }
  const status = (r: ConceptRecord) => r.archived ? t('アーカイブ','Archived','已归档') : r.published ? JSON.stringify(r.draft) === JSON.stringify(r.published) ? t('公開中','Published','已发布') : t('公開中・変更あり','Published · draft changes','已发布 · 有草稿修改') : t('下書き','Draft','草稿');
  const visible = records.filter(r => (filter === 'all' || (filter === 'published' ? !!r.published && !r.archived : filter === 'archived' ? r.archived : !r.published && !r.archived)) && (r.draft.slug + Object.values(r.draft.title).join(' ')).toLowerCase().includes(query.toLowerCase()));
  const localizedField = (key: 'title'|'summary'|'hook'|'question', label: string, multiline = false) => <label>{label}{multiline ? <textarea value={draft[key][contentLocale]} onChange={e => patch({ [key]: { ...draft[key], [contentLocale]: e.target.value } })}/> : <input value={draft[key][contentLocale]} onChange={e => patch({ [key]: { ...draft[key], [contentLocale]: e.target.value } })}/>}</label>;
  return <div className={styles.studio}>
    <header className={styles.header}><Link href="/admin" onClick={e => { if (!canLeave()) e.preventDefault(); }}>CUE <span>Studio</span></Link><nav><Link href="/admin" onClick={e=>{if(!canLeave())e.preventDefault();}}>{t('クイズ管理','Quizzes','测验管理')}</Link><Link href="/" onClick={e=>{if(!canLeave())e.preventDefault();}}>{t('公開サイト','Public site','公开网站')}</Link></nav><select aria-label="Language / 言語 / 语言" value={locale} onChange={e => setLocale(e.target.value as Locale)}>{LOCALES.map(l => <option key={l}>{l}</option>)}</select></header>
    <main className={styles.main}>
      <div className={styles.title}><div><h1>{t('知識を育てる。','Build understanding.','让知识生长。')}</h1><p>{t('Conceptの制作から公開まで。','From concept to publication.','从概念创作到发布。')}</p></div><div className={styles.actions}><a href="/api/admin/concepts?export=1">{t('全件エクスポート','Export all','导出全部')}</a><label className={styles.import}>{t('インポート','Import','导入')}<input type="file" accept="application/json,.json" disabled={busy} onChange={e => { void importFile(e.target.files?.[0]); e.target.value=''; }}/></label><button className={styles.primary} disabled={busy} onClick={() => open(null)}>{t('Conceptを作成','New concept','新建概念')}</button></div></div>
      {error ? <p className={styles.error} role="alert">{error}</p> : null}{message ? <p className={styles.notice} role="status">{message}</p> : null}
      {imports.length ? <section className={styles.importList}><h2>{t('下書きに取り込む項目を選択','Choose a draft to import','选择要导入的草稿')}</h2><p>{t('選択後、内容を確認して保存してください。公開状態は取り込みません。','Review and save each selected draft. Publication state is not imported.','选择后请核查并保存，不导入发布状态。')}</p>{imports.map(c=><button key={c.slug} onClick={()=>open(records.find(r=>r.draft.slug===c.slug)??null,c)}>{c.title[locale] || c.slug}</button>)}<button onClick={()=>setImports([])}>{t('閉じる','Close','关闭')}</button></section> : null}
      <div className={styles.workspace}><aside className={styles.list}>
        <label>{t('Conceptを検索','Find a concept','搜索概念')}<input type="search" value={query} onChange={e=>setQuery(e.target.value)}/></label>
        <select aria-label={t('公開状態','Publication status','发布状态')} value={filter} onChange={e=>setFilter(e.target.value)}><option value="all">{t('すべて','All','全部')}</option><option value="published">{t('公開中','Published','已发布')}</option><option value="draft">{t('下書き','Draft','草稿')}</option><option value="archived">{t('アーカイブ','Archived','已归档')}</option></select>
        <p className={styles.count}>{visible.length} Concepts</p>
        {visible.map(r=><button disabled={busy} aria-pressed={selected?.draft.slug===r.draft.slug} className={styles.item} key={r.draft.slug} onClick={()=>open(r)}><strong>{r.draft.title[locale]||r.draft.title.ja}</strong><small>{r.draft.slug} · v{r.version}</small><span>{status(r)}</span></button>)}
        {!visible.length?<p>{t('該当するConceptはありません。','No matching concepts.','没有匹配的概念。')}</p>:null}
      </aside>
      {!editing ? <section className={styles.empty}><h2>{t('ひとつのConceptから始めよう。','Start with one concept.','从一个概念开始。')}</h2><p>{t('左の一覧から選ぶか、新しいConceptを作成してください。','Choose a concept from the list, or create a new one.','从列表中选择，或创建新概念。')}</p><p>{t('下書き → 3言語を確認 → プレビュー → 公開','Draft → Review three languages → Preview → Publish','草稿 → 核查三种语言 → 预览 → 发布')}</p></section> : <section className={styles.editor} aria-busy={busy}>
        <div className={styles.editorHead}><div><h2>{draft.title[locale]||draft.title.ja||t('新しいConcept','New concept','新概念')}</h2><p>{selected?status(selected):t('未保存','Not saved','未保存')}{dirty?' · '+t('未保存の変更','Unsaved changes','未保存的修改'):''}</p></div><div className={styles.actions}><button disabled={busy} onClick={downloadDraft}>{t('入力を保存用ファイルに','Export input','导出输入')}</button>{selected && !dirty ? <a href={`/admin/concepts/${selected.draft.slug}/preview?lang=${locale}`} target="_blank" rel="noreferrer">{t('プレビュー','Preview','预览')}</a>:null}<button className={styles.primary} disabled={busy} onClick={()=>save('save')}>{busy?t('処理中…','Working…','处理中…'):t('下書きを保存','Save draft','保存草稿')}</button></div></div>
        <div className={styles.tabs}>{(['content','media','links','publish'] as Section[]).map((key,i)=><button disabled={busy} key={key} aria-pressed={section===key} onClick={()=>setSection(key)}>{[t('本文と問題','Content & check','正文与题目'),t('メディア・出典','Media & sources','媒体与来源'),t('つながり・配置','Connections','关系与排序'),t('公開・履歴','Publish & history','发布与历史')][i]}</button>)}</div>
        <fieldset disabled={busy} className={styles.fields}>
        {section==='content'?<>
          <div className={styles.two}><label>{t('URL名（保存後は変更不可）','URL slug (fixed after save)','URL名称（保存后不可更改）')}<input value={draft.slug} disabled={!!selected} placeholder="e.g. photosynthesis" onChange={e=>patch({slug:e.target.value})}/></label><label>{t('編集する言語','Content language','编辑语言')}<select value={contentLocale} onChange={e=>setContentLocale(e.target.value as Locale)}><option value="ja">日本語</option><option value="en">English</option><option value="zh">简体中文</option></select></label></div>
          {localizedField('title',t('Concept名','Concept name','概念名称'))}{localizedField('summary',t('概要','Summary','概要'),true)}{localizedField('hook',t('Discoverで見せる問い','Discovery question','发现页的问题'))}
          <AuthoringPanel key={draft.slug} draft={draft} locale={locale} busy={busy} onBusy={setBusy} onApply={patch}/>
          {draft.levels.map((level,i)=><label key={i}>{[t('直感的に理解する','Simple','直观理解'),t('標準的な説明','Standard','标准解释'),t('発展的な説明','Advanced','进阶解释'),t('専門的な説明','Expert','专业解释')][i]}<textarea rows={5} value={level[contentLocale]} onChange={e=>patch({levels:draft.levels.map((v,j)=>i===j?{...v,[contentLocale]:e.target.value}:v)})}/></label>)}
          <label>{t('数式（任意）','Formula (optional)','公式（可选）')}<input value={draft.formula} onChange={e=>patch({formula:e.target.value})}/></label>
          <LearningEditor value={draft.learning} locale={contentLocale} uiLocale={locale} onChange={learning => patch({learning})}/>
          <h3>{t('理解を確かめる問題','Knowledge check','理解检查')}</h3>{localizedField('question',t('問題文','Question','题目'),true)}
          {draft.answers.map((a,i)=><label key={i}>{t('選択肢','Answer option','选项')} {i+1}<input value={a[contentLocale]} onChange={e=>patch({answers:draft.answers.map((v,j)=>i===j?{...v,[contentLocale]:e.target.value}:v)})}/></label>)}<label>{t('正解','Correct answer','正确答案')}<select value={draft.correct} onChange={e=>patch({correct:Number(e.target.value)})}>{draft.answers.map((_,i)=><option key={i} value={i}>{i+1}</option>)}</select></label>
        </>:null}
        {section==='media'?<>
          <VisualPanel key={draft.slug} draft={draft} locale={locale} busy={busy} onBusy={setBusy} onApply={patch}/>
          <label>{t('画像URL','Image URL','图片URL')}<input value={draft.imageUrl} placeholder="https://…" onChange={e=>patch({imageUrl:e.target.value,imageAlt:undefined,imageCaption:undefined})}/></label>
          <label>{t('画像をアップロード（PNG・JPEG・WebP、8MB以下）','Upload image (PNG, JPEG, WebP; up to 8MB)','上传图片（PNG、JPEG、WebP，8MB以内）')}<input type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>{void uploadImage(e.target.files?.[0]);e.target.value='';}}/></label>
          <label>{t('画像説明の編集言語','Image description language','图片说明语言')}<select value={contentLocale} onChange={e=>setContentLocale(e.target.value as Locale)}>{LOCALES.map(l=><option key={l}>{l}</option>)}</select></label>
          {(['imageAlt','imageCaption'] as const).map(key=><label key={key}>{key==='imageAlt'?t('代替テキスト','Alt text','替代文本'):t('キャプション','Caption','图片说明')} · {contentLocale}<textarea maxLength={1000} value={draft[key]?.[contentLocale]??''} onChange={e=>patch({[key]:{ja:'',en:'',zh:'',...draft[key],[contentLocale]:e.target.value}})}/></label>)}
          <label>{t('動画URL（外部プレイヤーへ）','Video URL (opens external player)','视频URL（打开外部播放器）')}<input value={draft.videoUrl} placeholder="https://…" onChange={e=>patch({videoUrl:e.target.value})}/></label>
          <label>{t('音声URL（MP3など）','Audio URL (e.g. MP3)','音频URL（如MP3）')}<input value={draft.audioUrl} placeholder="https://…" onChange={e=>patch({audioUrl:e.target.value})}/></label>
          <label>{t('実験・図解','Experiments & diagrams','实验与图解')}<select value={draft.simulation} onChange={e=>patch({simulation:e.target.value as KnowledgeConcept['simulation']})}><option value="none">{t('なし','None','无')}</option><option value="gravity">{t('重力・円軌道','Gravity & circular orbits','引力与圆轨道')}</option><option value="fractions">{t('同じ大きさの分数','Equivalent fractions','等值分数')}</option><option value="dice">{t('サイコロの確率','Dice and probability','骰子与概率')}</option><option value="photosynthesis">{t('光合成の図解','Photosynthesis diagram','光合作用图解')}</option></select></label>
          <h3>{t('出典・参考文献','Sources & references','来源与参考文献')}</h3><p>{t('公開には少なくとも1件の出典と、全3言語の内容確認が必要です。','Publication requires at least one source and review of all three languages.','发布至少需要一个来源，并核查三种语言。')}</p>
          {draft.sources.map((s,i)=><div className={styles.source} key={i}><label>{t('出典名','Source name','来源名称')}<input value={s.label} onChange={e=>patch({sources:draft.sources.map((v,j)=>i===j?{...v,label:e.target.value}:v)})}/></label><label>HTTPS URL<input value={s.url} onChange={e=>patch({sources:draft.sources.map((v,j)=>i===j?{...v,url:e.target.value}:v)})}/></label><button onClick={()=>patch({sources:draft.sources.filter((_,j)=>i!==j)})}>{t('除く','Remove','移除')}</button><label className={styles.evidence}>{t('根拠メモ（AI制作に使用。出典の要点を自分の言葉で、条件・数値も記載）','Evidence notes (used by AI; paraphrase the source, including conditions and values)','依据笔记（供AI使用；用自己的话总结来源，注明条件与数值）')}<textarea maxLength={6000} value={s.evidence ?? ''} onChange={e=>patch({sources:draft.sources.map((v,j)=>i===j?{...v,evidence:e.target.value}:v)})}/></label></div>)}<button disabled={draft.sources.length>=20} onClick={()=>patch({sources:[...draft.sources,{label:'',url:''}]})}>{t('出典を追加','Add source','添加来源')}</button>
        </>:null}
        {section==='links'?<>
          <div className={styles.two}><label>{t('分野','Domain','领域')}<select value={draft.domain} onChange={e=>patch({domain:e.target.value})}>{DOMAINS.map((d,i)=><option key={d} value={d}>{domainNames[locale][i]}</option>)}</select></label><label>{t('学習・表示順（小さい順）','Learning order (ascending)','学习与显示顺序（升序）')}<input type="number" value={draft.sortOrder} onChange={e=>patch({sortOrder:Number(e.target.value)})}/></label></div>
          <label className={styles.check}><input type="checkbox" checked={draft.featured} onChange={e=>patch({featured:e.target.checked})}/>{t('Discoverで特集する（複数の場合は表示順を優先）','Feature in Discover (first in order wins)','在发现页推荐（优先显示排序靠前的概念）')}</label>
          {(['relatedSlugs','prerequisiteSlugs'] as const).map(key=><section key={key}><h3>{key==='relatedSlugs'?t('関連するConcept','Related concepts','相关概念'):t('前提知識','Prerequisites','前置知识')}</h3>{records.filter(r=>r.draft.slug!==draft.slug&&!r.archived).map(r=><label key={r.draft.slug} className={styles.check}><input type="checkbox" checked={draft[key].includes(r.draft.slug)} onChange={e=>patch({[key]:e.target.checked?[...draft[key],r.draft.slug]:draft[key].filter(v=>v!==r.draft.slug)})}/>{r.draft.title[locale]||r.draft.title.ja} <small>{status(r)}</small></label>)}</section>)}
          <h3>{t('既存クイズとの紐付け','Link existing quizzes','关联现有测验')}</h3><div className={styles.actions}><input aria-label={t('クイズ名またはID','Quiz title or ID','测验名称或ID')} value={quizQuery} onChange={e=>setQuizQuery(e.target.value)}/><button onClick={searchQuizzes}>{t('検索（最大50件）','Search (up to 50)','搜索（最多50条）')}</button></div>
          {draft.quizIds.map(id=><div className={styles.actions} key={id}><a href={`/watch/${id}`} target="_blank" rel="noreferrer">{id}</a><button onClick={()=>patch({quizIds:draft.quizIds.filter(v=>v!==id)})}>{t('解除','Unlink','取消关联')}</button></div>)}
          {quizOptions.map(q=><label className={styles.check} key={q.id}><input type="checkbox" checked={draft.quizIds.includes(q.id)} onChange={e=>patch({quizIds:e.target.checked?[...draft.quizIds,q.id]:draft.quizIds.filter(id=>id!==q.id)})}/>{(q.translations.find(x=>x.locale===locale)??q.translations[0])?.title ?? q.id}</label>)}
        </>:null}
        {section==='publish'?<>
          <h3>{t('公開前チェック','Publication checks','发布检查')}</h3><p>{t('下書き保存では公開内容は変わりません。公開ボタンで現在の内容を反映します。','Saving a draft leaves the published version unchanged. Publish applies the current content.','保存草稿不会改变公开版本。发布按钮将应用当前内容。')}</p>
          {issues.length?<div className={styles.validation}><p>{t('修正が必要な項目','Fields to complete','需要完善的字段')}</p><ul>{issues.map(issue=><li key={issue}>{issueLabel(issue)}</li>)}</ul></div>:<p className={styles.notice}>{t('必須項目が揃っています。内容と出典を確認してください。','Required fields are complete. Review content and sources.','必填字段已完整，请核查内容与来源。')}</p>}
          {conceptQuality(draft).map(note=><p key={note.code}>{note.message[locale]}</p>)}
          <label className={styles.check}><input type="checkbox" checked={reviewed} onChange={e=>setReviewed(e.target.checked)}/>{t('3言語の説明・正解・出典・メディアの権利を確認しました。','I reviewed all three languages, answers, sources and media rights.','已核查三种语言、答案、来源与媒体使用权。')}</label>
          <div className={styles.actions}><button className={styles.primary} disabled={!selected||issues.length>0||!reviewed} onClick={()=>save('publish')}>{t('公開する','Publish','发布')}</button><button disabled={!selected?.published||dirty} onClick={()=>save('unpublish')}>{t('非公開にする','Unpublish','取消发布')}</button><button disabled={!selected||dirty||selected.archived} onClick={()=>save('archive')}>{t('アーカイブ','Archive','归档')}</button></div>
          {selected?.archived?<p>{t('下書き保存でアーカイブから戻せます。公開状態には戻りません。','Save draft to restore from archive. It remains unpublished.','保存草稿即可取消归档，仍保持未发布状态。')}</p>:null}
          <h3>{t('変更履歴（直近10件）','Revision history (last 10)','修改历史（最近10次）')}</h3><p>{t('復元した内容は下書きに保存されます。','Restored content is saved as a draft.','恢复内容将保存为草稿。')}</p>
          {selected?.history.slice().reverse().map(h=><div className={styles.history} key={h.version}><span>v{h.version} · {new Date(h.at).toLocaleString(locale)} · {h.action}</span><button disabled={dirty} onClick={()=>save('restore',h.version)}>{t('この版を下書きへ復元','Restore as draft','恢复为草稿')}</button></div>)}
        </>:null}
        </fieldset>
      </section>}
      </div>
    </main>
  </div>;
}
