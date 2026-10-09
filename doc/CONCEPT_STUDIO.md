# Concept Studio

## 日本語

既存管理画面の「Concept Studio」、または `/admin/concepts?lang=ja` を開きます。
管理者（ADMIN）権限が必要です。
既存クイズの編集・出題・検索は従来の画面を継続して使い、新しいConceptから既存Quiz IDを紐付けます。

1. 新規作成または一覧から選択し、英語・日本語・简体中文の内容、4段階の説明、確認問題を編集します。
2. 出典、画像、動画・音声URL、分野、前提知識、関連Concept、既存クイズを登録します。
3. 下書きを保存し、プレビューします。保存だけでは公開中の内容は変わりません。
4. 公開チェックを確認し、内容をレビューして手動で公開します。
5. 必要に応じて公開停止・アーカイブ・履歴からの下書き復元を行います。復元後の公開も手動です。

AI提案には既存のAI設定と利用予算が適用されます。
「制作モデル」と「レビュー用モデル」は別々に選べます。「教材の狙い・編集指示」で具体例や説明の条件を指定できます。レビューには重要な主張と出典の根拠メモの対応を表示し、引用がメモに実在しない場合は「要確認」に変更します。これは出典本文の自動検証ではありません。「指摘を反映して再修正・レビュー」で、提案を修正して再点検できます。
出典ごとの「根拠メモ」に、確認した事実・条件・数値を自分の言葉で記入します。下書き生成には、少なくとも1件の40文字以上の根拠メモが必要です。URL本文は自動取得しません。
「下書きとレビューを作る」で、3言語・4段階の説明・学習目標・具体例・よくある誤解・応用の問い・選択肢ごとの解説を生成し、別のAI呼び出しで正解・翻訳・根拠との整合性をレビューします。
紐付け済みの既存クイズも最大8件、問題文と解説を制作の参考にします。既存クイズは事実を保証する出典としては扱いません。
モデルを選択するか、設定済みプロバイダーを自動選択できます。各段階で予算を再確認し、利用量を別々に記録します。
AI提案は全文とレビューを確認して「この提案を編集欄に採用」を押すまで入力を変更しません。提案後に本文を編集した場合、古い提案の採用を無効にします。現在の教材のレビューだけを行うこともできます。
AIレビューは事実確認の保証ではありません。編集者による出典・正解・3言語の確認と、手動の保存・公開を継続します。根拠メモは管理用で、公開ページへ渡しません。
画像アップロードはPNG・JPEG・WebP、最大8MBです。
動画・音声はURL登録で、生成や任意のシミュレーション作成は含みません。
シミュレーションは「重力・円軌道」と「同じ大きさの分数」から選択できます。教材ページでは操作、具体例、選択肢別の解説を通して理解を確かめます。
既存の教材は追加の学習設計がなくてもそのまま編集・公開できます。追加した場合は全3言語を完成させてから公開します。新しい標準教材は光合成・等値分数を含む5件です。既にDBへ保存されている教材は上書きしません。
JSONは全件書き出し、または編集内容の書き出しが可能です。
読み込みは選択した1件を下書きとして扱い、公開状態を直接取り込みません。

既存Settingテーブルの `knowledge:concept:` 名前空間を利用し、スキーマ移行を不要にしています。
既存バックアップに内容・履歴と管理画像を含めます。
最大500件、履歴は直近10件です。

### ビジュアル制作デスク

1. 本文・問題の3言語と根拠メモを完成させ、「メディア・出典」を開きます。
2. 水彩・色鉛筆／切り絵・コラージュ／雑誌のような写真から画風を選び、見せたい場面を記入します。
3. 「ビジュアル案を企画」で構図・正確さの条件・3言語の代替テキストとキャプションを提案します。プロンプトと説明文は生成前に調整できます。
4. 「この案で画像を生成・レビュー」でNano Banana 2.1など選択したモデルによる画像生成と、実画像のレビューを行います。直近2候補を比較できます。
5. 画像・説明文・指摘を確認して採用します。採用は編集欄への反映で、保存・公開は従来どおり別操作です。確認にはUI言語の切り替えを使い、採用後の説明文は「画像説明の編集言語」で編集します。

教材・画風・指示・プロンプトが変わると、古い候補は採用できません。画像レビューが失敗しても生成済み候補は表示し、未レビューと明示します。画像は生成時に管理画像として保存され、採用しなかった候補もファイルとして残ります。数値・面積・因果関係の厳密な図には既存の「実験・図解」を使い、生成画像には数式や文字を入れません。

画像利用量の統一取得に対応するまで、画像1枚につき予算管理用の概算 **$0.25** を `CONCEPT_IMAGE_ESTIMATE` として計上します。実際の提供元料金とは異なる可能性があります。企画・レビューは返されたトークン利用量で別途計上し、各段階で予算を確認します。候補画像はPNG/JPEG/WebP、8MB以下に制限します。
同時更新の競合は上書きせず通知するため、入力を書き出してから再読み込みしてください。

## English

Open Concept Studio from the existing admin screen or `/admin/concepts?lang=en` with an ADMIN account.
Choose authoring and review models separately, provide an editorial brief, inspect claim-to-evidence matches, and revise proposals from review feedback. Quotes not present in the supplied notes are marked uncertain; source URLs are not fetched. In Media & sources, choose gouache, paper collage or editorial photography, plan a scene, adjust the prompt, then generate and review the actual image. Compare two candidates, inspect all three descriptions and apply the selected image to the editor. Changed inputs invalidate old candidates. Image review failures preserve the candidate and show its unreviewed state. Generation stores candidate files; applying does not save or publish the concept. Each image is budgeted at an explicit $0.25 estimate, not a provider price quote; planning/review token usage is logged separately.
Edit all three languages, four explanation depths, checks, sources, media URLs, prerequisites, related concepts, and existing quiz links.
Save a draft, preview it, review publication checks, then publish manually.
Draft edits and history restoration do not change the published snapshot until publication.
Unpublish or archive when needed; existing quiz workflows remain available.
Add source evidence notes in your own words (at least one note of 40 characters for generation). Source pages are not fetched. AI first drafts teaching content in all three languages, then makes a separate review call to check reasoning, answers, translations and evidence. Up to eight linked legacy quizzes provide teaching context, never verified evidence. Select a model or automatically use a configured provider; each stage checks the budget and logs usage.
Inspect the proposal before applying it. Editing the input invalidates older proposals. Review-only mode leaves the content untouched. AI review is advisory; an editor still checks sources and answers before manually saving and publishing. Evidence notes stay in the admin records and are removed from public page data.
Learning designs add a goal, worked example, misconception, transfer question and explanations for every answer. Legacy records remain compatible. The Experiments & diagrams selector offers gravity, equivalent fractions and a photosynthesis diagram, with five starter topics across space, life and math. Saved database records are not overwritten by starter updates.

The photosynthesis diagram explains light, water and carbon dioxide through three localized controls. It is a qualitative illustration, not a numerical simulation. Its default botanical artwork uses responsive Next.js image optimization; an image set in the editor replaces the illustration without duplicating it in the sidebar. To use it on an already saved photosynthesis record, select Photosynthesis diagram, preview, save and publish as usual. The fractions experiment compares equal-radius circles with exact equal sectors and a keyboard-accessible division slider. See [Content art direction](CONTENT_ART.md) for future visual content.
Images accept PNG/JPEG/WebP up to 8MB; video and audio use URLs.
JSON import loads one selected draft without importing publication status.
Storage uses existing Setting records and backups, with up to 500 concepts and 10 history entries each.

## 简体中文

使用 ADMIN 账户，从现有管理页面进入 Concept Studio，或打开 `/admin/concepts?lang=zh`。
可分别选择创作与审核模型，填写编辑要求，查看关键论点与依据笔记的对应关系，并按审核反馈重新修改。笔记中不存在的引文标记为待核查，系统不自动读取来源网页。在“媒体与来源”中选择水彩、剪纸或杂志摄影，策划构图、调整提示词，再生成并审核实际图片。可比较最近两张候选图，核查三语说明后采用。修改输入后旧候选图失效；审核失败时仍保留候选图并标明未审核。生成会存储候选图片，采用不会自动保存或发布教材。每张图片按$0.25的明确估算计入预算，并非提供商实际报价；策划与审核的令牌用量另计。
编辑三种语言、四层解释、检查题、来源、媒体链接、前置知识、相关概念和现有测验链接。
保存草稿并预览，检查发布条件、审核内容后手动发布。
草稿修改和历史恢复不会直接改变已发布内容；恢复后仍需手动发布。
可停止发布或归档，原有测验管理与答题流程继续使用。
请用自己的话填写来源依据，起草时至少一条达到40个字符。系统不自动读取来源网页。AI先生成三语教材，再单独审核推理、答案、翻译与依据；最多参考8条已关联的旧测验，旧测验不作为已核实的来源。可选择模型或自动使用已配置的提供商，每个阶段都检查预算并记录用量。
查看建议后再应用到编辑器；修改输入后，旧建议无法覆盖新内容。也可以仅审核当前教材。AI审核仅供参考，编辑者仍需核查来源与答案，手动保存和发布。依据笔记只保留在管理数据中，不传入公开页面。
教学设计包括目标、实例、常见误解、迁移问题及每个选项的解释。旧内容保持兼容，可选引力和等值分数实验。标准内容扩展到宇宙、生命和数学共5个主题，不覆盖已存入数据库的编辑内容。
图片支持 PNG/JPEG/WebP，最大 8MB；视频和音频使用 URL。
JSON 导入将选中的单条内容作为草稿，不直接导入发布状态。
使用现有 Setting 存储与备份，最多 500 个概念，每条保留最近 10 条历史记录。
