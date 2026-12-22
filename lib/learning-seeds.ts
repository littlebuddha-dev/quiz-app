import type { KnowledgeConcept, LearningDesign } from './knowledge-model';
import type { Localized } from './concepts';
const l = (ja: string, en: string, zh: string): Localized => ({ ja, en, zh });
export const starterLearning: Record<string, LearningDesign> = {
  gravity: {
    objective: l('質量と距離の変化から、重力の強さを予測する。', 'Predict how mass and distance change gravity.', '根据质量与距离的变化预测引力。'),
    example: l('地球の半径を固定して質量だけ2倍にすると、同じ物への力は2倍。中心からの距離を2倍にすると、力は1/4になります。', 'At fixed Earth radius, doubling Earth’s mass doubles the force on an object. Doubling the distance from the center instead reduces the force to one quarter.', '地球半径不变、质量加倍时，对同一物体的引力加倍。若中心间距离加倍，引力则变为四分之一。'),
    misconception: l('「宇宙には重力がない」は誤解です。軌道上にも重力があり、衛星の進む向きを曲げています。', 'Space is not free of gravity. Gravity still bends a satellite’s path in orbit.', '太空并非没有引力。引力持续改变轨道上卫星的运动方向。'),
    transfer: l('中心からの距離も質量も2倍にしたら、引力は元の何倍になるでしょう？', 'What happens to the force if both central mass and distance double?', '若中心天体质量与中心间距离都加倍，引力如何变化？'),
    answerExplanations: [l('g = GM/r²。Gとrが一定なので、Mが2倍ならgも2倍です。', 'In g = GM/r², G and r stay fixed, so doubling M doubles g.', 'g = GM/r²中，G与r不变，M加倍则g加倍。'), l('同じ半径でも、天体の質量が変わるとgは変わります。', 'A fixed radius does not keep g fixed when the planet’s mass changes.', '半径不变不代表g不变；天体质量也会影响g。'), l('質量が増えると引力は強くなります。距離を変える場合と区別しましょう。', 'More central mass strengthens gravity. Distinguish this from increasing distance.', '中心质量增加使引力增强，要与距离增加的情形区分。')],
  },
  mass: {
    objective: l('質量と重さを、単位と場所の違いから説明する。', 'Explain mass and weight using units and location.', '结合单位与地点解释质量和重量的区别。'),
    example: l('質量2 kgの荷物は、gを9.8 m/s²とする地球で約19.6 N、1.6 m/s²とする月で約3.2 N。どちらでも質量は2 kgです。', 'A 2 kg bag weighs about 19.6 N at g = 9.8 m/s² and 3.2 N at g = 1.6 m/s². Its mass remains 2 kg.', '2 kg行李在g = 9.8 m/s²处重约19.6 N，在g = 1.6 m/s²处重约3.2 N，质量仍为2 kg。'),
    misconception: l('体重計のkg表示は重さと質量を混同させます。物理での重さは力で、単位はNです。', 'A scale’s kg display can obscure the distinction. In physics, weight is a force measured in N.', '体重秤显示kg容易造成混淆。物理中的重量是力，单位为N。'),
    transfer: l('月で重さが小さくなった荷物は、横向きに加速させるときも同じ割合で動かしやすくなるでしょうか？', 'On the Moon, is a lighter-feeling bag proportionally easier to accelerate sideways?', '行李在月球上更轻了，横向加速它也会按同样比例更容易吗？'),
    answerExplanations: [l('重さはW = mg。場所が変わってgが変わると、重さも変わります。', 'Weight is W = mg, so a change in local g changes weight.', '重量W = mg，当当地g改变时重量也改变。'), l('物体を失ったり加えたりしなければ、移動しても質量は同じです。', 'Moving the object without adding or removing matter leaves its mass unchanged.', '不增减物体中的物质，只改变地点，质量不变。'), l('地球と月では重力加速度が異なります。物体固有の性質ではありません。', 'Earth and the Moon have different gravitational accelerations; g is not an intrinsic property of the object.', '地球和月球的重力加速度不同，g不是物体自身的性质。')],
  },
  orbits: {
    objective: l('円軌道で、中心質量・半径・速さの関係を説明する。', 'Explain the relation between central mass, radius and circular orbital speed.', '解释圆轨道中中心质量、半径与速度的关系。'),
    example: l('同じ半径の円軌道なら、中心質量が4倍になると必要な速度は√4 = 2倍。質量の倍率を、そのまま速度の倍率にはできません。', 'At a fixed circular orbit radius, four times the central mass requires √4 = twice the speed.', '圆轨道半径不变，中心质量变为四倍，所需速度变为√4 = 两倍。'),
    misconception: l('衛星は「落ちない」のではなく、落ちながら横へ進んでいます。この式は円軌道の条件で、楕円軌道の全地点にはそのまま使えません。', 'A satellite is continuously falling while moving sideways. This equation describes circular orbits, not every point of an ellipse.', '卫星在横向移动的同时持续下落。该公式适用于圆轨道，不能直接用于椭圆轨道的每一点。'),
    transfer: l('中心質量を固定して円軌道の半径を4倍にすると、必要な速さはどう変わりますか？', 'At fixed central mass, how does circular speed change when the orbit radius quadruples?', '中心质量不变，圆轨道半径变为四倍，所需速度如何变化？'),
    answerExplanations: [l('速度は質量そのものではなく、その平方根に比例します。', 'Speed scales with the square root of central mass, not mass itself.', '速度与中心质量的平方根成正比，而非质量本身。'), l('同じ半径で中心質量が大きくなると、必要な速さは増えます。', 'More central mass requires greater speed at the same radius.', '同一半径下，中心质量越大，所需速度越大。'), l('v = √(GM/r)より、Mを2倍にするとvは√2 ≈ 1.41倍です。', 'From v = √(GM/r), doubling M multiplies v by √2 ≈ 1.41.', '由v = √(GM/r)，M加倍使v变为√2 ≈ 1.41倍。')],
  },
};
export const additionalConcepts: KnowledgeConcept[] = [
  {
    slug: 'photosynthesis', domain: 'life', sortOrder: 3, featured: false,
    title: l('光合成', 'Photosynthesis', '光合作用'),
    hook: l('木の体は、何からできている？', 'What is a tree made from?', '树的身体由什么构成？'),
    summary: l('葉は光を使って、二酸化炭素と水から糖を作ります。空気と生命をつなぐ仕組みです。', 'Leaves use light to build sugars from carbon dioxide and water, connecting air and life.', '叶片利用光，将二氧化碳和水转化为糖，把空气与生命联系起来。'),
    levels: [l('葉は、小さな食べ物工場のようなもの。光を受け取り、植物が育つための糖を作ります。工場というのはたとえです。', 'A leaf is like a tiny food factory: light helps it make sugars for growth. The factory is an analogy.', '叶片像小小的食物工厂，借助光制造供植物生长的糖。“工厂”只是比喻。'), l('植物は気孔から二酸化炭素を取り入れ、根から水を吸収します。葉緑体で光エネルギーを使い、糖などの有機物を作ります。', 'Plants take in carbon dioxide through stomata and water through roots. Chloroplasts use light energy to help build organic molecules such as sugars.', '植物通过气孔吸收二氧化碳，经根吸收水。叶绿体利用光能合成糖等有机物。'), l('炭素原子に注目すると、糖の炭素は二酸化炭素に由来します。光は材料となる原子ではなく、反応を進めるエネルギーを供給します。', 'Track the carbon atoms: carbon in the sugar comes from carbon dioxide. Light provides energy, not the material atoms.', '追踪碳原子：糖中的碳来自二氧化碳。光提供能量，而不是构成糖的原子。'), l('光に依存する反応と炭素固定は役割が異なります。下の式は正味の収支を簡略化したもので、1段階の反応ではありません。植物は呼吸も行います。', 'Light-dependent reactions and carbon fixation have different roles. The equation below summarizes net inputs and outputs, not a single reaction. Plants also respire.', '光反应与碳固定各有作用。下式是简化的净收支，并非一步反应。植物也进行呼吸。')],
    formula: '6 CO₂ + 6 H₂O + light → C₆H₁₂O₆ + 6 O₂',
    question: l('植物が作った糖に含まれる炭素は、主にどこから来た？', 'Where does the carbon in a plant’s newly made sugar come from?', '植物新合成的糖中的碳来自哪里？'),
    answers: [l('二酸化炭素', 'Carbon dioxide', '二氧化碳'), l('光そのもの', 'Light itself', '光本身'), l('水', 'Water', '水')], correct: 0,
    learning: { objective: l('物質の材料とエネルギーを区別して、光合成を説明する。', 'Distinguish material inputs from energy in photosynthesis.', '区分光合作用中的物质原料与能量。'), example: l('CO₂にはC（炭素）があり、H₂Oにはありません。糖の式にあるCをたどると、空気中のCO₂につながります。', 'CO₂ contains carbon; H₂O does not. Tracing the C in sugar leads back to atmospheric CO₂.', 'CO₂含有碳，H₂O没有。追踪糖中的C，可找到空气中的CO₂。'), misconception: l('「肥料が植物の食べ物のすべて」ではありません。無機栄養素も必要ですが、糖の炭素はCO₂から得ます。', 'Fertilizer is not all of a plant’s food. Mineral nutrients matter, but sugar’s carbon comes from CO₂.', '肥料并非植物食物的全部。矿质营养很重要，但糖中的碳来自CO₂。'), transfer: l('光と水が十分でも、CO₂を取り込めなくなった葉は、新しい糖を作り続けられるでしょうか？', 'With light and water available, could a leaf keep making new sugar without taking in CO₂?', '即使光和水充足，叶片若无法吸收CO₂，还能持续制造新的糖吗？'), answerExplanations: [l('CO₂の炭素が有機物に取り込まれます。これが炭素固定です。', 'Carbon from CO₂ becomes part of organic molecules through carbon fixation.', 'CO₂中的碳通过碳固定进入有机物。'), l('光が与えるのはエネルギーです。炭素原子を運んでくるわけではありません。', 'Light supplies energy, not carbon atoms.', '光提供能量，不提供碳原子。'), l('水は必要な材料ですが、H₂Oには炭素原子がありません。', 'Water is needed, but H₂O has no carbon atoms.', '水是必需原料，但H₂O不含碳原子。')] },
    sources: [{ label: 'OpenStax · Biology 2e · Overview of Photosynthesis', url: 'https://openstax.org/books/biology-2e/pages/8-1-overview-of-photosynthesis', evidence: 'Plants use light energy to make carbohydrates from carbon dioxide and water. Photosynthesis involves light-dependent reactions and the Calvin cycle. Carbon in carbohydrates comes from carbon dioxide; light supplies energy.' }],
    prerequisiteSlugs: [], relatedSlugs: ['mass'], quizIds: [], imageUrl: '', videoUrl: '', audioUrl: '', simulation: 'photosynthesis',
  },
  {
    slug: 'equivalent-fractions', domain: 'math', sortOrder: 4, featured: false,
    title: l('同じ大きさの分数', 'Equivalent fractions', '等值分数'), hook: l('1/2と2/4、どちらが大きい？', 'Which is larger: 1/2 or 2/4?', '1/2和2/4，哪个更大？'),
    summary: l('切り分け方を変えても、量が変わらないことがあります。同じ「全体」で比べてみましょう。', 'Changing how something is divided need not change its amount. Compare fractions of the same whole.', '分法改变，数量可以不变。用同一个整体来比较分数。'),
    levels: [l('同じ大きさのパンを半分にした1切れと、4等分した2切れ。どちらもパンの半分です。', 'One of two equal pieces of bread and two of four equal pieces each cover half of the same loaf.', '同样大的面包，二等分取一块、四等分取两块，都是一半。'), l('分母は全体をいくつに等分したか、分子はいくつ分を取るかを表します。比べる「全体」の大きさをそろえることが大切です。', 'The denominator counts equal parts of the whole; the numerator counts selected parts. Keep the size of the whole fixed.', '分母表示整体被等分成多少份，分子表示取多少份。比较时要保持整体大小一致。'), l('各部分をさらに3等分すると、分母も分子も3倍になります。1/2 = 3/6。取り分も全体も同じ倍率で数え直すので、割合は同じです。', 'Split every part into three: numerator and denominator both triple. Thus 1/2 = 3/6; the share stays the same.', '每份再三等分，分子分母都乘3：1/2 = 3/6。重新分份并不改变占比。'), l('b ≠ 0、k ≠ 0なら a/b = (ka)/(kb)。正の整数の等分図から、有理数の等値へ一般化できます。分母だけを変えると通常は値が変わります。', 'For b ≠ 0 and k ≠ 0, a/b = (ka)/(kb). Equal-part pictures generalize to rational-number equivalence. Changing only the denominator usually changes the value.', 'b ≠ 0、k ≠ 0时，a/b = (ka)/(kb)。等分图可推广到有理数的等值关系。只改变分母通常会改变数值。')],
    formula: 'a/b = (a × k)/(b × k), b ≠ 0, k ≠ 0',
    question: l('同じ大きさのケーキの2/3と等しい取り分は？', 'Which share equals 2/3 of the same cake?', '同样大小的蛋糕，哪一份与2/3相等？'), answers: [l('2/6', '2/6', '2/6'), l('4/6', '4/6', '4/6'), l('4/3', '4/3', '4/3')], correct: 1,
    learning: { objective: l('分子と分母を同じ倍率で変える理由を、図で説明する。', 'Use a diagram to explain why numerator and denominator scale together.', '用图说明为什么分子分母要同时按相同比例改变。'), example: l('3等分の2つ分を色で塗り、各部分を2等分します。全体は6つ分、色は4つ分。色の面積は変わりません。', 'Shade two of three equal parts, then split each part in two. Four of six parts are shaded, with no change in area.', '将三等份中的两份涂色，再将每份二等分。涂色变为六份中的四份，面积不变。'), misconception: l('分母が大きいほど分数が大きい、とは限りません。分子が同じなら、細かく分けるほど1つ分は小さくなります。', 'A larger denominator does not necessarily mean a larger fraction. With the same numerator, smaller pieces give a smaller share.', '分母越大，分数不一定越大。分子相同时，每份越小，所占比例越小。'), transfer: l('小さなピザの1/2と大きなピザの1/2は、同じ量でしょうか？「全体」の条件を説明してみましょう。', 'Are half of a small pizza and half of a large pizza the same amount? Explain the role of the whole.', '小披萨的一半和大披萨的一半是同样的量吗？请说明整体的作用。'), answerExplanations: [l('分母だけが2倍になっています。2/6は1/3なので、2/3より小さいです。', 'Only the denominator doubled. 2/6 = 1/3, less than 2/3.', '只有分母加倍。2/6 = 1/3，小于2/3。'), l('分子も分母も2倍。全体と取り分を同じ細かさで数え直しています。', 'Both numerator and denominator doubled, counting the same share in smaller parts.', '分子分母都加倍，只是用更小的份数表示同一比例。'), l('分子だけが2倍なので、取り分そのものが2倍になっています。', 'Only the numerator doubled, so the share itself doubled.', '只有分子加倍，所取数量本身变成了两倍。')] },
    sources: [{ label: 'OpenStax · Prealgebra 2e · Visualize Fractions', url: 'https://openstax.org/books/prealgebra-2e/pages/4-1-visualize-fractions', evidence: 'A fraction describes equal parts of a whole. The denominator is the total number of equal parts and the numerator counts selected parts. Equivalent fractions represent the same value; multiplying numerator and denominator by the same nonzero number preserves the value.' }],
    prerequisiteSlugs: [], relatedSlugs: [], quizIds: [], imageUrl: '', videoUrl: '', audioUrl: '', simulation: 'fractions',
  },
  {
    slug: 'dice-probability', domain: 'math', sortOrder: 5, featured: false,
    title: l('サイコロの確率', 'Dice and probability', '骰子与概率'),
    hook: l('合計が7と12、どちらが出やすい？', 'Would you pick a sum of 7 or 12?', '你会选点数之和为7还是12？'),
    summary: l('赤と青のサイコロを振って、合計に出やすさの差が生まれる理由を探ろう。', 'Explore why some sums come up more often when you roll a red die and a blue die.', '掷一红一蓝两枚骰子，看看为什么有些点数之和更常出现。'),
    levels: [
      l('12が出るのは両方が6のときだけ。7なら、赤がどの目でも、ぴったりの青い目が一つあります。', 'Only two sixes make 12. For 7, every red face has a blue partner.', '只有两个6才能凑成12。要凑成7，红骰子的每个点数都能找到一个蓝色搭档。'),
      l('赤の目が1なら、青は1から6までの6通り。赤が2でも同じです。表の6行に6マスずつ、全部で36通りです。', 'For a red 1, blue can show any of six faces. The same goes for a red 2. Six rows of six cells give 36 pairs.', '红骰子为1时，蓝骰子有6种可能。红骰子为2时也一样。表中6行，每行6格，共36种结果。'),
      l('公平なサイコロを独立に振ると、各マスの確率は1/36。合計が7のマスは6個なので、確率は6/36、約分すると1/6です。', 'With independent rolls of fair dice, each cell has probability 1/36. Six cells give 7, so its probability is 6/36, or 1/6.', '独立掷两枚均匀的骰子，每格的概率是1/36。和为7的有6格，概率为6/36，约分后是1/6。'),
      l('合計が2から7まで増えると、斜めに並ぶマスが一つずつ増えます。8からは赤の1に対応する青の目がなくなり、以後一つずつ減ります。合計をsとすると、組の数は6と、7からの距離との差です。', 'Each diagonal gains one cell as the sum rises from 2 to 7. At 8, a red 1 would need a blue 7. Each step beyond 7 loses one pair, so subtract the distance from 7 from six.', '和从2增到7时，斜线每次多一格。到8时，红色的1需要蓝色的7，已经无法配对。此后每次少一格，因此用6减去和与7的距离即可。'),
    ],
    formula: 'P(S = s) = (6 − |s − 7|) / 36,  s ∈ {2, …, 12}',
    question: l('合計が10になる確率は？', 'What is the probability of a sum of 10?', '点数之和为10的概率是多少？'),
    answers: [l('1/11','1/11','1/11'), l('2/36','2/36','2/36'), l('3/36','3/36','3/36')], correct: 2,
    learning: {
      objective: l('同じ確率で起こる組を数えて、合計の確率を求めよう。', 'Count equally likely pairs to find the probability of a sum.', '数出等可能的组合，求点数之和的概率。'),
      example: l('合計を4に合わせよう。赤と青の順に読むと、(1,3)、(2,2)、(3,1)。36マスのうち3マスです。', 'Set the sum to 4. Reading red first gives (1,3), (2,2) and (3,1). That covers three of the 36 cells.', '把和调到4。先读红色，再读蓝色，得到(1,3)、(2,2)、(3,1)，共占36格中的3格。'),
      misconception: l('確率が1/6でも、6回ごとに必ず1回出るわけではありません。次の一振りの確率は前の結果に左右されません。', 'A probability of 1/6 does not guarantee one hit every six rolls. Earlier rolls do not change the odds on the next independent roll.', '概率为1/6，并不保证每掷6次就出现一次。前面的结果不会改变下一次独立投掷的概率。'),
      answerExplanations: [
        l('合計は11種類。でも、その合計を作る組の数はそれぞれ違います。', 'There are eleven sums, but different numbers of pairs make each one.', '和有11种，但每种和对应的组合数不同。'),
        l('赤4・青6と赤6・青4は、表の別々のマスです。5と5も忘れずに。', 'Red 4 with blue 6 and red 6 with blue 4 occupy different cells. Count the two fives too.', '红4蓝6和红6蓝4分占两格。别忘了还有两个5。'),
        l('赤が4、5、6のとき、青は順に6、5、4。3通りなので3/36、つまり1/12です。', 'Red 4, 5 and 6 pair with blue 6, 5 and 4 respectively. Three pairs give 3/36, or 1/12.', '红色为4、5、6时，蓝色分别为6、5、4。共3种，概率是3/36，即1/12。'),
      ],
      transfer: l('1から4の数字が同じ確率で出るルーレットを独立に2回回します。4行4列の表を描いて、最も出やすい合計を探そう。', 'Spin a fair spinner numbered 1 to 4 twice independently. Draw a four-by-four grid. Which sum occurs most often in your grid?', '独立转动标有1到4的均匀转盘两次。画一张四行四列的表，哪种和出现得最多？'),
    },
    sources: [{ label: 'Math is Fun · An Experiment with Dice', url: 'https://www.mathsisfun.com/activity/dice-experiment-2.html', evidence: 'Two fair independent dice yield 36 equally likely pairs. Six pairs sum to seven and three sum to ten.' }],
    prerequisiteSlugs: [], relatedSlugs: ['equivalent-fractions'], quizIds: [], imageUrl: '', videoUrl: '', audioUrl: '', simulation: 'dice',
  },
];
