# ランタイム・本番VPSのセキュリティ更新記録

## 未解消のCVE：CVE-2026-98432（2026-10-30確認）

**本番VPSはこのCVEの修正適用済みではありません。** 「未適用セキュリティ更新0件」は、配布済みパッケージの更新残数を指します。修正版が未配布の既知脆弱性まで解消したことを意味しません。

- 🟢 [Done] Ubuntu公式CVE情報と、本番の稼働カーネル・導入パッケージ・APT候補を再照合。
- ⭕️ [Pending] Ubuntu公式は24.04 LTSの `linux` を **Vulnerable**、`6.8.0-149.149` で修正作業中と記載。本番は `6.8.0-147-generic`（パッケージ `6.8.0-147.147`）で、APTを更新しても `linux-virtual` の候補は147のまま。149は設定済み配布元から取得できないため、公式修正版待ち。
- 🟠 [Next] 公式の修正済み表示とパッケージ提供を確認できた時点で、修正版カーネルを導入・再起動し、稼働バージョンとHTTP応答を再確認する。
- 🟢 [Done] ユーザーの明示許可に基づき、2026-10-30にこのチャットの定期監視 `cve-2026-98432` を登録。6時間ごとに公式情報とAPT候補を確認し、正式修正版が利用可能になったらバックアップ・本番適用・再起動・動作確認を実施。変化がない間は静かに終了し、完了・問題・対応が必要な変化を報告。修正済み稼働の確認後に監視を停止する。

LinuxカーネルのIPv4処理に関する脆弱性です。Ubuntu優先度はHigh、掲載CVSS 3.1は9.8です。バージョンと公式判定から影響対象として扱いますが、本番での攻撃成立条件の実証はしていません。
先のGit LFS更新やVPS再起動では、このCVEは修正されません。独自カーネルの導入や未検証のネットワーク遮断は実施していません。

根拠：[Ubuntu CVE-2026-98432](https://ubuntu.com/security/CVE-2026-98432)（参照時の最終更新日：2026-10-29）。

English: CVE-2026-98432 remains unresolved on the production VPS. Ubuntu lists noble/linux as vulnerable, with a fix in progress for 6.8.0-149.149; the running kernel and available APT candidate remain 6.8.0-147.147. Zero pending package updates does not mean zero known vulnerabilities. The previous reboot did not fix this CVE.

简体中文：生产VPS上的CVE-2026-98432尚未修复。Ubuntu将noble/linux列为受影响，6.8.0-149.149的修复正在进行；当前内核和APT候选版本仍为6.8.0-147.147。待安装更新为零不代表不存在已知漏洞，此前的重启没有修复该CVE。

## 本番VPSの追加点検・更新（2026-10-30）

- 🟢 [Done] Ubuntu 24.04.4 LTSのAPT情報、Ubuntu Proのセキュリティ状態、NodeSource候補、再起動待ちを確認。
- 🟢 [Done] Git LFSを `3.4.1-1ubuntu0.4` から開発元公式の **3.8.1** へ更新。CVE-2026-69260、CVE-2026-69261、CVE-2026-105802、CVE-2026-105803の修正を適用。
- 🟢 [Done] 公式PackageCloudのUbuntu noble/amd64用APT配布元を追加。専用の `signed-by` 鍵を使用し、APT優先設定でGit LFSだけを許可、同ドメインの他パッケージは優先度-1に制限。
- 🟢 [Done] 配布元公開のSHA-256とパッケージが一致。隔離したローカルリポジトリでLFSのclean/smudge、コミット、fsck、復元内容の一致を確認。
- 🟢 [Done] VPS全体を再起動し、boot IDの変化を確認。古いライブラリを使用していたdbus・systemd-logind・unattended-upgradesの再起動待ちが解消。
- 🟢 [Done] Nginx・PM2・SSHソケットが自動復帰。systemdの失敗ユニット0件、アプリonline、PM2自動再起動回数0。
- 🟢 [Done] `/`、`/?lang=ja`、`/?lang=en`、`/?lang=zh`、`/robots.txt`、`/manifest.webmanifest`、`/sitemap.xml` がHTTPS 200。主要4URLはVPS外部からも200。
- 🟢 [Done] Ubuntuの状態確認で配布済みの通常セキュリティ更新・ESM更新とも未適用0件。これは既知脆弱性0件という意味ではなく、CVE-2026-98432は上記のとおり未解消。Git LFSはUbuntu Pro未契約のため、開発元公式配布に切り替えて修正を取得。
- ⭕️ [Pending] 実ユーザーのログイン、有料AI API、外部LFSサーバーとの送受信は未検証。

Node.jsは22.23.4、カーネルは6.8.0-147-genericで、配布候補と一致していたため更新していません。
通常更新46件は今回のセキュリティ更新対象に含めていません。アプリ本体・依存ライブラリ・DBスキーマの変更もありません。
本番のGit変更一覧、package.json、package-lock.json、.env、稼働ビルドのBUILD_IDは更新前後で一致しました。

バックアップはVPS上の `/var/backups/quiz-security-20261030` に保存しています。アプリ、`/etc`、SQLiteオンラインバックアップ、PM2状態、新旧Git LFSパッケージ、パッケージ一覧、検証記録を含みます。
DBバックアップの整合性検査とアーカイブのSHA-256検証は成功。一時検証用コピーは削除し、復旧用バックアップを保持しています。

Git LFS配布設定は `/etc/apt/sources.list.d/github_git-lfs.list`、専用鍵は `/etc/apt/keyrings/github_git-lfs-archive-keyring.gpg`、優先設定は `/etc/apt/preferences.d/github-git-lfs` です。
今後のGit LFS更新候補はAPTで確認できます。第三者配布元をunattended-upgradesの自動適用対象にする設定は追加していません。

公式根拠: [Git LFS 3.8.1](https://github.com/git-lfs/git-lfs/releases/tag/v3.8.1)、[Ubuntu用公式パッケージ](https://packagecloud.io/github/git-lfs/packages/ubuntu/noble/git-lfs_3.8.1_amd64.deb?distro_version_id=284)。

English: On October 30, production Git LFS was upgraded to upstream 3.8.1 through its official, package-scoped APT repository. The VPS was rebooted; services and public HTTP checks recovered successfully, with no pending standard or ESM security updates reported. Node.js and the kernel were already current in their configured repositories. Application files were preserved and backups retained.

简体中文：10月30日，生产VPS的Git LFS通过仅允许该软件包的官方APT源升级至3.8.1。VPS已重启，服务和公开HTTP检查正常，系统未报告待安装的标准或ESM安全更新。Node.js与内核已是现有软件源提供的最新版本。应用文件保持不变，备份已保留。

## 更新結果（2026-10-22時点）

| 対象 | 更新前 | 更新後 | 状態 |
| --- | --- | --- | --- |
| ローカル Node.js（nvm） | 26.10.0 | 26.12.1 | 🟢 [Done] インストール・nvm既定値・`.nvmrc`を更新 |
| ローカル PHP（Homebrew） | 8.5.11_1 | 8.5.12 | 🟢 [Done] 同じ8.5系で更新 |
| ローカル Node.js（Homebrew） | 26.12.0 | 未更新 | ⭕️ [Pending] 調査時点のHomebrew配布版が26.12.0のため修正版待ち |
| 本番VPS Node.js（NodeSource） | 22.23.1 | 22.23.4 | 🟢 [Done] 同じ22系で更新、PM2とアプリを再起動 |
| 本番VPS PHP | 未導入 | 未導入 | 🟢 [Done] PHP実行環境・サービスがないことを確認、更新対象なし |

本アプリはPHPを使用しません。PHPはローカルに導入されていた実行環境を更新しました。
HomebrewのPHPサービスは更新前から停止しており、起動していません。

通常の開発では `nvm use` を実行してください。既存のターミナルや実行中プロセスは自動で切り替わりません。
`node --version` が `v26.12.1` になることを確認し、開発サーバーを再起動してください。
`/opt/homebrew/bin/node` を直接使う処理や、Homebrew版に依存するmermaid-cli・svgoは修正版への切り替え未確認です。
Homebrewで修正版が配布されたら `brew update`、`brew upgrade node` を実行して確認してください。

## 整合性の検証

- 🟢 [Done] Node.js公式配布物のSHA-256検証。
- 🟢 [Done] インストール済み依存パッケージ524件のNode.js engines要件と26.12.1が一致。
- 🟢 [Done] AIモデル11件、クイズ品質7件、知識コンテンツ22件、サイトマップ4件、計44件のテスト成功。
- 🟢 [Done] `npm run build`、TypeScript検査、73ページの生成成功。サンドボックス内ではコンパイルが進まず、制限外で再実行して成功。
- 🟢 [Done] `next start` で本番モードを起動し、`/manifest.webmanifest` のHTTP 200とJSON内容を確認。検証プロセスは終了済み。
- ⭕️ [Pending] 認証プロキシを通る `/robots.txt` は検証中に応答が返らず中断。認証を含む画面遷移・外部サービス連携は未確認。
- 🟢 [Done] PHPの拡張モジュール一覧・php.iniのSHA-256が更新前と一致。PHP-FPM設定検証、SQLite・JSON・OpenSSL拡張の基本検証成功。
- 🟠 [Next] ESLintは既存の69エラー・31警告で失敗。旧Node.js 26.10.0と更新後26.12.1で診断内容が完全一致することを確認済み。

Next.js、React、Prisma等のアプリ依存バージョンは変更していません。
`package.json` とロックファイルに、今回の修正を含む22系・24系・26系の最低バージョンを記録しました。
enginesは通常のnpm設定では警告であり、古いNode.jsの実行を強制的には防ぎません。
ローカルでは26.12.1、本番VPSでは22.23.4を実行検証しました。24系は未検証です。
ビルド時に依存コードの `module.register()` 非推奨警告が出ますが、ビルドは成功しています。

## 本番VPSへの適用結果（2026-10-22）

対象は `cue.college` を運用するUbuntu 24.04.4 LTSのVPS、アプリは `/var/www/quiz-app`、PM2サービスは `pm2-root` です。
NodeSourceの既存22系リポジトリを維持し、`nodejs 22.23.1-1nodesource1` から `22.23.4-1nodesource1` へ更新しました。npmは更新後10.9.9です。
APTの変更はNode.jsパッケージのみです。PHPの実行ファイル・導入済みパッケージ・稼働サービスはなく、新規導入はしていません。

- 🟢 [Done] 本番の未コミット変更、設定、稼働ビルドをroot専用バックアップ領域へ保存。SQLiteはオンラインバックアップを使用し、`integrity_check` が `ok`。
- 🟢 [Done] 本番コードと依存ファイルの隔離コピーで、Node.js 22.23.4の依存要件528件、テスト44件、ビルド、TypeScript検査、73ページ生成に成功。検証にはバックアップDBを使用。
- 🟢 [Done] PM2の状態を保存し、`pm2-root` を再起動。PM2デーモン・npm・Next.jsの3実プロセスがすべて `/usr/bin/node` の22.23.4を使用していることを `/proc` で確認。
- 🟢 [Done] PM2・Nginxがactive、アプリがonline、再起動後のPM2自動再起動回数は0。Nginx設定検査も成功。
- 🟢 [Done] `/`、`/?lang=ja`、`/?lang=en`、`/?lang=zh`、`/robots.txt`、`/manifest.webmanifest`、`/sitemap.xml` がすべてHTTPS 200。主要4URLはVPS外部からも200を確認。
- 🟢 [Done] 本番のGit変更一覧、`package.json`、`package-lock.json`、`.env`、稼働中の `.next/BUILD_ID` が更新前と一致。隔離ビルドは検証のみで、本番ビルドの置き換えはしていません。
- ⭕️ [Pending] 実ユーザーでのログイン、管理画面操作、有料AI APIの実呼び出しは未検証。

バックアップはVPS上の `/var/backups/quiz-runtime-20261022` に保管しています。
`app-snapshot.tar.gz`、`database.sqlite`、PM2設定、新旧Node.jsの `.deb`、SHA-256一覧、ビルドログ、検証記録を含みます。
隔離検証用コピーと展開済み候補バイナリは検証後に削除済みです。保管バックアップは約299MBで、SHA-256検証も成功しています。
旧Node.jsのパッケージは緊急復旧用です。旧版への復帰は脆弱性を再導入するため、通常運用では使用しません。

PM2サービスの再起動直後、ローカル確認の初回接続だけ失敗し、リトライでHTTP 200へ復帰しました。
本番コードには更新前から未コミット変更が多数存在します。今回のランタイム更新ではそれらを保持しました。

## 公式情報

- [Node.js 2026-10-21 security releases](https://nodejs.org/en/blog/vulnerability/october-2026-security-releases)
- [PHP 8.5.12 release announcement](https://www.php.net/releases/8_5_12.php)

## English

Local nvm Node.js was updated to 26.12.1 and Homebrew PHP to 8.5.12. Production Node.js was updated from 22.23.1 to 22.23.4, including a PM2 service restart. PHP is not installed on the VPS. All 44 tests and the isolated production build passed; live processes use 22.23.4 and public HTTP checks passed. Production code and configuration were preserved. Existing local lint findings are unchanged. Homebrew Node.js remains at 26.12.0 pending package availability. Run `nvm use` locally and restart existing development processes.

## 简体中文

本地 nvm Node.js 已更新至26.12.1，Homebrew PHP 已更新至8.5.12。生产VPS的Node.js已从22.23.1更新至22.23.4，并已重启PM2服务；VPS未安装PHP。44项测试和隔离生产构建均通过，实际运行进程使用22.23.4，公开HTTP检查通过，生产代码与配置保持不变。原有的本地 lint 问题没有增加。Homebrew Node.js仍为26.12.0，等待修复版本发布。请在本地运行 `nvm use` 并重启现有开发进程。

## 本番VPS通常更新（2026-11-04）

- 🟢 [Done] 通常更新46件を適用。シミュレーションは46更新、新規導入0、削除0。Netplan・Nginx・SSH設定検査成功。
- 🟢 [Done] `/var/backups/quiz-normal-20261104-001952` に未コミット変更を含むアプリ、/etc、PM2状態、パッケージ一覧、SQLiteオンラインバックアップを保存。SQLite integrity_checkとSHA-256検証成功。
- 🟢 [Done] 古いライブラリを使用するsystemd・ネットワーク関連サービスを解消するためVPSを再起動。boot ID変化を確認。Nginx・PM2・SSHが自動復帰、quiz-app online、再起動回数0。失敗ユニット0、dpkg異常なし、needrestartのサービス再起動待ちなし。
- 🟢 [Done] 主要7URLすべてHTTPS 200、主要4URLはVPS外からも200。アプリ設定・依存ファイル・BUILD_IDのハッシュとGit変更一覧が更新前と一致。APT更新候補0件。
- ⭕️ [Pending] 実ユーザー認証と有料API呼び出しは未検証。カーネルは6.8.0-147-genericで、CVE-2026-98432の正式修正版監視を継続。

English: All 46 normal Ubuntu updates were installed after verified backups. Reboot, service recovery and seven public URLs passed. Four main URLs also returned HTTP 200 externally. Production app files were preserved. CVE-2026-98432 remains pending.

简体中文：完成备份验证后，已安装46项Ubuntu常规更新。重启、服务恢复及7个公开URL检查通过，4个主要URL从外部访问也返回HTTP 200。生产应用文件已保留，CVE-2026-98432仍等待正式修复。

## CVE-2026-98432対応完了（2026-11-11）

- 🟢 [Done] Ubuntu公式CVEページがnoble/linuxを6.8.0-149.149で修正済みと判定。設定済み署名検証付きnoble-updatesから取得し、カーネル関連12パッケージのみ適用、削除0。旧カーネルを保持。
- 🟢 [Done] `/var/backups/quiz-cve-20261111-210100` にアプリの未コミット変更、/etc、PM2、起動情報、パッケージ一覧とSQLiteオンラインバックアップを保存。integrity_checkおよびSHA256検証成功。
- 🟢 [Done] initramfs/GRUB生成、nginx/sshd検査後に再起動。boot ID変化と実行中6.8.0-149-generic（6.8.0-149.149）を確認。Nginx・PM2・SSH自動復帰、quiz-app online、再起動回数0、失敗ユニット0、dpkg異常なし、needrestart待ちなし。
- 🟢 [Done] 主要7URLがHTTP 200、主要4URLはVPS外からも200。アプリ設定・依存ファイル・BUILD_IDとGit変更一覧が更新前と一致。
- ⭕️ [Pending] 関連USN本文の取得はUbuntu側HTTP 503で失敗。適用根拠は公式CVEページの明示的な修正済み判定と安定APT候補。実ユーザー認証・有料API呼び出しは未検証。

根拠 https://ubuntu.com/security/CVE-2026-98432 。過去の未解消記載は各確認時点の履歴です。今回、修正済みカーネルでの正常復帰を確認しました。

English: CVE-2026-98432 was remediated with Ubuntu kernel 6.8.0-149.149. Verified backups, reboot, running kernel, service recovery and HTTP checks passed. Linked USN pages returned 503; the official CVE tracker explicitly confirmed the fix.

简体中文：已通过Ubuntu内核6.8.0-149.149修复CVE-2026-98432。备份验证、重启、运行内核、服务恢复及HTTP检查均通过。相关USN页面返回503，官方CVE页面已明确标记修复。

## 依存更新・強化（2026-11-18、ローカル検証済み・本番適用保留）

- 🟢 [Done] Next.js / eslint-config-nextを16.4.6、Clerk Next.jsを6.39.9、Google GenAIを1.52.0、adm-zipを0.6.1、KaTeXを0.19.1、Wranglerを4.164.0へ更新。その他は既存semver範囲内でロックファイルを更新。
- 🟢 [Done] npm auditは57件（critical 4）から25件（critical 0、high 23、moderate 2）へ減少。Clerk認証保護・ZIP処理の指摘を解消。
- 🟢 [Done] nosniff・strict-origin-when-cross-originヘッダー追加、powered-byヘッダー無効化。本番変更の自動stashを廃止しdirty treeでデプロイを停止、復旧スクリプトのDATABASE_URL出力を除去。
- 🟢 [Done] 既存44テスト、本番ビルド（型検査含む）、ZIP→HTTP→復元、KaTeX描画確認に成功。ZIPレスポンスのBufferをUint8Arrayへ明示変換して互換性を維持。
- 🟠 [Next] 残る25件はPrisma設定・Cloudflareビルド・ESLint系推移依存に集中。メジャー移行や推移依存の互換性調査が必要で、未解消。
- ⭕️ [Pending] 本番SSHは3回タイムアウトし、OS/Node/PM2の最新状態・APT更新候補と本番適用は未完了。外部HTTPSは200。本番接続復旧後、バックアップ・本番差分保持・隔離ビルド・更新・サービス/HTTP確認が必要。
- ⭕️ [Pending] 実ユーザー認証、管理画面操作、Cloudflareデプロイ、有料API実呼び出しは未検証。SQLite運用スクリプトのオンラインバックアップ化も未実施。

English: Local dependencies and response/operations hardening were updated and build plus 44 existing tests passed. Audit findings decreased from 57 to 25, with zero critical findings. Production deployment and OS updates remain pending because SSH timed out. Remaining transitive vulnerabilities require compatibility work.

简体中文：已更新本地依赖并强化响应头及运维脚本，构建与44项现有测试通过。审计问题从57项降至25项，严重问题为零。SSH超时导致生产部署和系统更新仍待处理，剩余间接依赖漏洞需要兼容性评估。

## 残存脆弱性の追加修正（2026-11-18）

- 🟢 [Done] Prisma 6.19.2の設定依存を限定overrideし、Effect 3.22.4・deepmerge-ts 8.0.2へ更新。Prisma Client生成・スキーマ検証・設定API検査成功。
- 🟢 [Done] Cloudflareアダプター配下のglobを14.0.6、glob配下のminimatchを11.0.9へ更新。同期・非同期glob API一致確認、本番ビルドと既存44テスト成功。
- 🟢 [Done] npm auditは25件から19件へ減少。重大0、高19、中0、低0。残る19件はすべてpicomatchのReDoS（GHSA-fc5q-39xc-vjpf）から依存元に波及した指摘。
- ⭕️ [Pending] npm公式のpicomatch最新タグは4.0.7で、公開版はすべて修正前の対象範囲。修正版が未公開のため19件は未解消。監査抑制や独自改変は実施していない。
- ⭕️ [Pending] 本番SSH再試行3回はすべてタイムアウト。本番へのバックアップ・ライブラリ適用・OS更新・再起動は未実施。接続復旧後に本番独自変更を保持して隔離検証・適用する必要がある。

English: Scoped dependency overrides resolved six more findings, reducing the audit count from 25 to 19. Prisma generation/config validation, glob API checks, 44 existing tests and the production build passed. All remaining findings derive from picomatch, whose latest published version 4.0.7 remains affected. Production rollout is blocked by SSH timeouts.

简体中文：通过限定范围的依赖覆盖再修复6项，审计剩余19项。Prisma生成与配置验证、glob API检查、44项测试及生产构建均通过。剩余问题全部源于picomatch，其最新发布版4.0.7仍受影响。SSH超时导致生产更新尚未执行。

## 本番への依存更新適用・SSH診断（2026-11-18）

- 🟢 [Done] SSH公開鍵認証で接続復旧。過去のエラーはTCP接続時のタイムアウト。現在のUFWは無効、fail2banなし、MaxStartups遮断・OOM記録なし。経路上の一時的遮断を疑うが原因は未確定。SSH設定は変更せず接続成功。
- 🟢 [Done] `/var/backups/quiz-libraries-20261118-081612` に本番アプリ・設定・PM2・SQLiteオンラインバックアップ・パッケージ/起動情報を保存。integrity_check/SHA256成功。旧node_modulesと.nextも保持。
- 🟢 [Done] 本番独自変更60件を含む隔離コピーでnpm ci、Prisma生成、既存44テスト、本番ビルド成功。Node 22.23.5でも再ビルド成功。依存定義と最小パッチのみ適用し、隔離検証したソースとの一致を確認。
- 🟢 [Done] OS更新はlibsqlite3-0、sqlite3、needrestart、Node.js 22.23.5の4件。段階配布中のdistro-info/python3-distro-info/snapdはAPT標準の延期を尊重。
- 🟢 [Done] VPS再起動、boot ID変化、Nginx/PM2/SSH自動復帰、quiz-app online（再起動回数0）を確認。失敗ユニット0、dpkg正常、needrestart待ちなし。カーネル6.8.0-149-generic、Next.js 16.4.6。
- 🟢 [Done] 主要7URLと外部の主要4URLは200。nosniff・Referrer-Policy、powered-by非表示を確認。
- 🟢 [Done] picomatch修正版の日次監視 `picomatch` を本チャットに登録。正式版提供時は互換性検証、バックアップ、本番適用、必要な再起動と動作確認を実施。
- ⭕️ [Pending] 本番npm auditは高19件、すべて未修正版picomatch由来。実ユーザー認証・有料API・Cloudflareデプロイは未検証。

English: Production dependency updates and four OS updates were applied after verified backups and production-derived isolated tests/builds. Reboot, services, source preservation and HTTP/header checks passed. SSH recovered, but the historical TCP timeouts could not be conclusively attributed. Daily picomatch fix monitoring is active; 19 related findings remain pending upstream.

简体中文：完成备份及生产代码隔离测试/构建后，已部署依赖更新和4项系统更新。重启、服务恢复、源码保留及HTTP/响应头检查通过。SSH已恢复，历史TCP超时原因尚未确定。已启用picomatch每日修复监控，剩余19项问题等待上游修复。

## picomatchアドバイザリ撤回（2026-11-19確認）

GHSA-fc5q-39xc-vjpfは2026-11-18T15:38:56Zに撤回されました。開発元は任意の信頼できないglobパターンの入力を制限すべきとして脆弱性分類に異議を表明しています。npm最新は4.0.7のままです。ローカルnpm auditは19件から0件になりました。修正版適用による解消ではなく、アドバイザリ撤回による監査結果の変更です。この問題専用の定期監視を終了します。

根拠 https://github.com/advisories/GHSA-fc5q-39xc-vjpf 、https://github.com/micromatch/picomatch/pull/235#issuecomment-6315749381 。

English: The advisory was withdrawn. npm audit now reports zero local findings, without a picomatch version change. The specific monitor is ending because the advisory was withdrawn, not because a patched release was deployed.

简体中文：该安全公告已撤回。picomatch版本保持不变，本地npm审计为零项。本次结束专用监控的原因是公告撤回，而非部署了修复版本。

## 本番OS更新（2026-11-19）

- 🟢 [Done] Nginx/nginx-common 1.24.0-2ubuntu7.20、libgstreamer1.0-0 1.24.2-1ubuntu0.2のセキュリティ更新とdistro-info/python3-distro-info 1.7ubuntu0.1の計5件を適用。新規導入・削除0件。
- 🟢 [Done] `/var/backups/quiz-os-20261119-104556` にアプリ・/etc・PM2・SQLiteオンラインバックアップ・パッケージ/起動情報を保存。integrity_checkとSHA256成功。
- 🟢 [Done] 設定検査後VPS再起動、boot ID変化とNginx/PM2/SSH自動復帰を確認。quiz-app online・再起動回数0、失敗ユニット0、dpkg正常、needrestart待ちなし。
- 🟢 [Done] 主要7URLと外部4URLがHTTP200。アプリ依存・.env・BUILD_IDのハッシュとGit変更一覧が更新前と一致。
- ⭕️ [Pending] snapd 2.78はUbuntu段階配布で延期。実ユーザー認証と有料API呼び出しは未検証。

English: Five OS updates, including Nginx and GStreamer security updates, were installed after verified backups. Reboot, service recovery and HTTP checks passed. snapd remains deferred by Ubuntu phasing.

简体中文：完成备份验证后已安装5项系统更新，包括Nginx和GStreamer安全更新。重启、服务恢复及HTTP检查通过。snapd因Ubuntu分阶段发布而延期。

## snapd段階配布後の更新完了（2026-11-21）

- 🟢 [Done] 段階配布制限の消失と通常APTシミュレーションで適用対象を確認し、snapdを2.77.1+ubuntu24.04から2.78+ubuntu24.04へ更新。snapdのみ、新規導入・削除0。
- 🟢 [Done] `/var/backups/quiz-snapd-20261120-221242` にアプリ・設定・PM2・snap状態・パッケージ/起動情報・SQLiteオンラインバックアップを保存。integrity_check/SHA256成功。
- 🟢 [Done] snap version/list正常（導入snapなし）、snapd.socket active。snapdデーモンはアイドル時に停止するソケット起動状態。VPS再起動要求・needrestart待ちがなく再起動不要、boot ID一致。
- 🟢 [Done] Nginx/PM2/SSH正常、quiz-app online・再起動回数0、失敗ユニット0、dpkg正常。主要7URLと外部4URLはHTTP200、アプリハッシュとGit変更一覧一致。このsnapd更新専用の監視を終了。

English: snapd 2.78 was installed after phasing restrictions disappeared and verified backups completed. No VPS reboot was needed. Snap socket, application services and HTTP checks passed; the monitor is complete.

简体中文：分阶段发布限制解除并完成备份验证后，已安装snapd 2.78。无需重启VPS，snap套接字、应用服务及HTTP检查均通过，专用监控结束。

## 本番VPS更新（2026-12-22）

- 🟢 [Done] バックアップのSQLite整合性・SHA-256を検証後、APT更新35件を適用。Node.js 22.24.0に更新。再起動後は6.8.0-155-genericで稼働。
- 🟢 [Done] Nginx・PM2・SSHが自動復帰。起動途中の502はアプリ待受開始後に解消し、VPS内外の主要7 URLでHTTP 200。APT更新候補0件、失敗ユニット0件。
- 🟢 [Done] バックアップ先は `/var/backups/quiz-maint-20261222-072243-yQ8b6N`。SSHは再試行で復旧し、過去のタイムアウト原因は未特定。

English: Applied 35 production updates after verifying backups. Reboot and seven public checks passed. The previous SSH timeout cause remains undetermined.

简体中文：验证备份后，已应用35项生产更新。重启和7个公开URL检查通过。此前SSH超时的原因仍未确定。
