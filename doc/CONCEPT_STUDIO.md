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
出典URLの本文は自動取得されないため、事実と出典は編集者が確認してください。
AI提案は自動保存・自動公開されません。
画像アップロードはPNG・JPEG・WebP、最大8MBです。
動画・音声はURL登録で、生成や任意のシミュレーション作成は含みません。
JSONは全件書き出し、または編集内容の書き出しが可能です。
読み込みは選択した1件を下書きとして扱い、公開状態を直接取り込みません。

既存Settingテーブルの `knowledge:concept:` 名前空間を利用し、スキーマ移行を不要にしています。
既存バックアップに内容・履歴と管理画像を含めます。
最大500件、履歴は直近10件です。
同時更新の競合は上書きせず通知するため、入力を書き出してから再読み込みしてください。

## English

Open Concept Studio from the existing admin screen or `/admin/concepts?lang=en` with an ADMIN account.
Edit all three languages, four explanation depths, checks, sources, media URLs, prerequisites, related concepts, and existing quiz links.
Save a draft, preview it, review publication checks, then publish manually.
Draft edits and history restoration do not change the published snapshot until publication.
Unpublish or archive when needed; existing quiz workflows remain available.
AI proposals use existing provider settings and budgets; source pages are not fetched automatically and proposals are neither saved nor published automatically.
Images accept PNG/JPEG/WebP up to 8MB; video and audio use URLs.
JSON import loads one selected draft without importing publication status.
Storage uses existing Setting records and backups, with up to 500 concepts and 10 history entries each.

## 简体中文

使用 ADMIN 账户，从现有管理页面进入 Concept Studio，或打开 `/admin/concepts?lang=zh`。
编辑三种语言、四层解释、检查题、来源、媒体链接、前置知识、相关概念和现有测验链接。
保存草稿并预览，检查发布条件、审核内容后手动发布。
草稿修改和历史恢复不会直接改变已发布内容；恢复后仍需手动发布。
可停止发布或归档，原有测验管理与答题流程继续使用。
AI 建议使用现有模型设置和预算，不自动抓取来源页面，也不自动保存或发布。
图片支持 PNG/JPEG/WebP，最大 8MB；视频和音频使用 URL。
JSON 导入将选中的单条内容作为草稿，不直接导入发布状态。
使用现有 Setting 存储与备份，最多 500 个概念，每条保留最近 10 条历史记录。
