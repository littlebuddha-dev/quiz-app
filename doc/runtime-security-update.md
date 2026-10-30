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
