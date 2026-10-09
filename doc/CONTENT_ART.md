# 教材のビジュアル制作方針

華やかさは、理解を助ける主役のイラスト・図解・操作からつくる。CUEの温かい紙色と明朝体を保ち、教材ごとに意味のある色を加える。文章を画像に埋め込まず、日本語・英語・简体中文で読みやすく表示する。

- 主役となるビジュアルを一つ決め、本文や操作と関係のない装飾を増やさない。
- 数量・面積・軌道などの正確さが必要な図はコードで描く。生成イラストは導入や対象のイメージに使う。
- 操作は、予想→変えてみる→違いを読む、が成立するものを選ぶ。
- 図解の説明にも出典を付け、実測や数値シミュレーションとの違いを明確にする。
- 明暗テーマ、320pxの狭い画面、キーボード操作、動きを減らす設定に対応する。

## 実装済み

[Done] 分数：同じ半径の円で2/3と4/6などを比較。分割数を変えても色の面積は一定。

[Done] 光合成：植物のイラストと、光・水・二酸化炭素の役割を選択する図解。管理画面から選択でき、登録画像でイラストを差し替えられる。説明の参考は [OpenStax Biology 2e §8.2](https://openstax.org/books/biology-2e/pages/8-2-the-light-dependent-reactions-of-photosynthesis)。

[Next] 今後追加する教材でも、学習目標に合う主役の図解を制作する。

## 画像の制作記録

方式：組み込みImageGen。画像は `public/knowledge/photosynthesis-botanical.png` に保存。公開時はNext.js Imageで画面に応じて配信する。イラストは植物の外観を伝えるためのもので、反応の数量・経路を示す図ではない。

最終生成プロンプト：

> Use case illustration-story. Production artwork for CUE warm editorial knowledge website photosynthesis lesson. Single complete illustration, landscape 3:2. A lush young bean plant with 6 distinct healthy green leaves, fine leaf veins, slender stem and visible small root system in a cutaway of warm brown soil at bottom. Radiant flat ochre sun at upper left with a few delicate light rays reaching leaves. Two gentle blue water drops near roots. A welcoming high-end Japanese culture magazine gouache and colored pencil botanical illustration on ivory #f7f2ea paper, subtle paper grain, fresh sage, deep forest green, golden yellow and muted terracotta. Generous negative space around plant. Centered full plant and roots fit comfortably. Scientifically inspired but decorative, no arrows claiming material pathways, no molecule drawings, no text, no labels, no UI, no border, no watermark. Crisp polished painterly detail, joyful and sophisticated, not childish.
