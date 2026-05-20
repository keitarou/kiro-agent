/**
 * @fileoverview Dungeon theme data for all 5 themes.
 * Each theme defines colors, room descriptions, traps, shop inventories, and generation parameters.
 * All text in Japanese.
 */
'use strict';

window.Game = window.Game || {};
window.Game.Data = window.Game.Data || {};

(function() {

    var themes = {
        cave: {
            id: 'cave',
            name: '洞窟',
            floors: [1, 5],
            description: '暗く湿った洞窟。水滴の音が響く。',
            palette: {
                background: '#1a1a2e',
                walls: '#2d2d44',
                floor: '#3a3a52',
                accent: '#6b5b3d',
                fogOfWar: '#0a0a14',
                visited: '#252538',
                highlight: '#8b7355'
            },
            roomDescriptions: {
                monster: ['暗闇から何かが近づいてくる...', 'コウモリの群れが飛び散った。敵だ！', '足元に骨が散乱している。罠か？いや、敵だ。'],
                treasure: ['壁のくぼみに古い宝箱がある。', '光る鉱石の中に埋まった箱を発見した。'],
                trap: ['地面に不自然な色の石がある。', '天井から何かが滴り落ちている...危険だ。'],
                shop: ['洞窟の奥にドワーフの商人がいた。', '地底の行商人が店を広げている。'],
                rest: ['清らかな泉が湧いている。', '苔むした安全な小部屋を見つけた。'],
                stairs: ['深淵へと続く階段が口を開けている。'],
                boss: ['巨大な空洞に足を踏み入れた。地鳴りがする...']
            },
            traps: [
                { name: '落石トラップ', description: '天井から岩が降ってくる！', damage: 0.15, element: 'earth' },
                { name: '毒ガス', description: '毒のガスが噴き出した！', damage: 0.10, element: 'earth', debuff: 'poison' },
                { name: '落とし穴', description: '足元が崩れた！', damage: 0.20, element: 'none' }
            ],
            shopPool: ['c001', 'c002', 'c004', 'c005', 'w001', 'w002', 'w008', 'a001', 'a002'],
            ambientDescription: '水滴が岩肌を伝い落ちる音が静寂を破る',
            enemyPool: ['slime', 'bat', 'goblin', 'skeleton', 'cave_spider', 'mushroom'],
            generationParams: {
                roomCount: [8, 10],
                corridorComplexity: 0.3,
                monsterChance: 0.50,
                treasureChance: 0.15,
                trapChance: 0.10,
                shopChance: 0.10,
                restChance: 0.10
            }
        },
        forest: {
            id: 'forest',
            name: '森林',
            floors: [6, 10],
            description: '鬱蒼と茂る古代の森。光が届かない。',
            palette: {
                background: '#0f1f0f',
                walls: '#1a3a1a',
                floor: '#2d4a2d',
                accent: '#4a8a4a',
                fogOfWar: '#050f05',
                visited: '#1a2e1a',
                highlight: '#6aba6a'
            },
            roomDescriptions: {
                monster: ['木々の間から赤い目が光っている。', '蔦が不自然に動いている...魔物だ！', '獣の唸り声が聞こえる。'],
                treasure: ['大木のうろに何かが光っている。', '苔に覆われた古い祠に宝が眠っている。'],
                trap: ['地面に覆い隠された根が不自然に配置されている。', '甘い匂いがする花...これは毒だ！'],
                shop: ['森の妖精が小さな店を開いている。', 'エルフの行商人に出会った。'],
                rest: ['大木の下に安全な空間がある。', '精霊の泉を見つけた。身体が癒される。'],
                stairs: ['地面に開いた裂け目から下へ続く道がある。'],
                boss: ['森の中心に巨大な古木がある。何かが棲んでいる...']
            },
            traps: [
                { name: '毒の胞子', description: '巨大キノコから胞子が噴き出した！', damage: 0.12, element: 'earth', debuff: 'poison' },
                { name: '蔦の罠', description: '蔦に絡め取られた！', damage: 0.10, element: 'earth', debuff: 'slow' },
                { name: '落とし穴', description: '落ち葉に隠された穴に落ちた！', damage: 0.18, element: 'none' }
            ],
            shopPool: ['c001', 'c002', 'c004', 'c005', 'c008', 'w003', 'w010', 'a003', 'a004', 'ac004'],
            ambientDescription: '風に揺れる木々の葉音と遠くで鳴く鳥の声',
            enemyPool: ['treant', 'wolf', 'elf_archer', 'forest_spirit', 'giant_spider', 'pixie'],
            generationParams: {
                roomCount: [9, 11],
                corridorComplexity: 0.5,
                monsterChance: 0.50,
                treasureChance: 0.15,
                trapChance: 0.10,
                shopChance: 0.10,
                restChance: 0.10
            }
        },
        castle: {
            id: 'castle',
            name: '城塞',
            floors: [11, 15],
            description: '朽ち果てた古城。亡霊の気配が漂う。',
            palette: {
                background: '#1a1a28',
                walls: '#3a3a50',
                floor: '#4a4a60',
                accent: '#8080a0',
                fogOfWar: '#0a0a14',
                visited: '#2a2a3e',
                highlight: '#a0a0c0'
            },
            roomDescriptions: {
                monster: ['鎧の残骸が動き出した！', '壁の肖像画の目が光った瞬間、亡霊が現れた！', '玉座の間に番人がいる。'],
                treasure: ['崩れかけた王の宝物庫を発見した。', '隠し部屋に古い金庫がある。'],
                trap: ['床のタイルが沈んだ...矢が飛んでくる！', '魔法陣が足元で光った！'],
                shop: ['城に住み着いた商人が闇市を開いている。', '幽霊の商人が取引を持ちかけてきた。'],
                rest: ['安全な客室を見つけた。鍵が内側から掛かる。', '礼拝堂の聖なる力がアンデッドを寄せ付けない。'],
                stairs: ['螺旋階段がさらに深い地下へ続いている。'],
                boss: ['玉座の間。暗黒の王が待ち構えている。']
            },
            traps: [
                { name: '矢の罠', description: '壁から無数の矢が飛んできた！', damage: 0.18, element: 'none' },
                { name: '呪いの魔法陣', description: '床の魔法陣が呪いを放った！', damage: 0.12, element: 'dark', debuff: 'curse' },
                { name: '落下する天井', description: '天井が崩れてきた！', damage: 0.22, element: 'none' }
            ],
            shopPool: ['c001', 'c002', 'c003', 'c006', 'c009', 'w004', 'w005', 'w013', 'a005', 'a006', 'ac007'],
            ambientDescription: '遠くで鎖が揺れる音と風が窓を叩く音',
            enemyPool: ['skeleton_knight', 'ghost', 'gargoyle', 'dark_mage', 'mimic', 'vampire'],
            generationParams: {
                roomCount: [9, 12],
                corridorComplexity: 0.6,
                monsterChance: 0.50,
                treasureChance: 0.12,
                trapChance: 0.13,
                shopChance: 0.10,
                restChance: 0.10
            }
        },
        volcano: {
            id: 'volcano',
            name: '火山',
            floors: [16, 20],
            description: '灼熱の火山地帯。溶岩が流れる危険な場所。',
            palette: {
                background: '#2a0a0a',
                walls: '#4a1a1a',
                floor: '#5a2a1a',
                accent: '#ff4400',
                fogOfWar: '#140505',
                visited: '#3a1515',
                highlight: '#ff6633'
            },
            roomDescriptions: {
                monster: ['溶岩の中から炎の魔物が現れた！', '灼熱の岩場に火竜の子が潜んでいる。', '火山ガスの中から影が近づいてくる。'],
                treasure: ['冷えた溶岩の中にきらめくものがある。', '耐火の宝箱が溶岩流の脇にある。'],
                trap: ['足元の岩が赤く光っている...マグマだ！', '突然噴き出す蒸気！'],
                shop: ['炎に耐性を持つサラマンダーの商人がいる。', '鍛冶場を構えたドワーフの職人がいる。'],
                rest: ['溶岩から離れた冷たい洞穴がある。', '地下水が湧く涼しい場所を見つけた。'],
                stairs: ['溶岩の滝の裏に隠された通路がある。'],
                boss: ['巨大な火口。灼熱の王が炎の玉座に座っている。']
            },
            traps: [
                { name: '溶岩噴出', description: '足元から溶岩が噴き出した！', damage: 0.22, element: 'fire' },
                { name: '火炎放射', description: '壁の穴から炎が噴き出した！', damage: 0.20, element: 'fire' },
                { name: '灼熱の蒸気', description: '高温の蒸気を浴びた！', damage: 0.15, element: 'fire', debuff: 'burn' }
            ],
            shopPool: ['c001', 'c002', 'c007', 'c009', 'c010', 'w006', 'w011', 'w018', 'a007', 'a008', 'ac009'],
            ambientDescription: '溶岩がぐつぐつと煮えたぎる音と遠くの噴火音',
            enemyPool: ['fire_elemental', 'magma_golem', 'fire_dragon', 'salamander', 'ash_wraith', 'volcanic_imp'],
            generationParams: {
                roomCount: [8, 11],
                corridorComplexity: 0.4,
                monsterChance: 0.55,
                treasureChance: 0.10,
                trapChance: 0.15,
                shopChance: 0.08,
                restChance: 0.08
            }
        },
        abyss: {
            id: 'abyss',
            name: '深淵',
            floors: [21, 99],
            description: '全てを飲み込む虚無の深淵。正気を保てるか。',
            palette: {
                background: '#050510',
                walls: '#101025',
                floor: '#1a1a35',
                accent: '#6600cc',
                fogOfWar: '#020208',
                visited: '#0f0f20',
                highlight: '#9933ff'
            },
            roomDescriptions: {
                monster: ['虚無から何かが這い出てきた...', '空間が歪み、異形の存在が現れた。', '闇そのものが意思を持って襲いかかる。'],
                treasure: ['虚空に浮かぶ光の結晶がある。', '闇の中に一筋の光が差す場所に宝がある。'],
                trap: ['空間が歪んでいる...次元の裂け目だ！', '影が足元に纏わりつき、生命力を吸い取る。'],
                shop: ['深淵の商人...正気なのか分からない。', '虚空の隙間に闇市が開かれている。'],
                rest: ['聖なる結界が張られた小さな空間がある。', '光の柱が闇を退ける安息の地。'],
                stairs: ['さらに深い闇へと引きずり込まれるような穴がある。'],
                boss: ['深淵の底。全ての闇が集まるこの場所に、それは居る。']
            },
            traps: [
                { name: '次元の裂け目', description: '空間が歪み身体が引き裂かれる！', damage: 0.25, element: 'dark' },
                { name: '精神攻撃', description: '闇が精神を蝕む！', damage: 0.18, element: 'dark', debuff: 'confusion' },
                { name: '虚無の波動', description: '全てを消し去る波動が襲う！', damage: 0.20, element: 'dark' }
            ],
            shopPool: ['c002', 'c003', 'c007', 'c009', 'c010', 'w006', 'w007', 'w012', 'w015', 'a008', 'a012', 'ac013', 'ac014'],
            ambientDescription: '何も聞こえない。完全な静寂が精神を蝕む',
            enemyPool: ['void_walker', 'shadow_demon', 'eldritch_horror', 'dark_angel', 'abyss_worm', 'chaos_entity'],
            generationParams: {
                roomCount: [10, 12],
                corridorComplexity: 0.7,
                monsterChance: 0.55,
                treasureChance: 0.10,
                trapChance: 0.12,
                shopChance: 0.08,
                restChance: 0.08
            }
        }
    };

    Game.Data.Dungeons = {
        themes: themes,
        getThemeForFloor: function(floor) {
            if (floor <= 5) return themes.cave;
            if (floor <= 10) return themes.forest;
            if (floor <= 15) return themes.castle;
            if (floor <= 20) return themes.volcano;
            return themes.abyss;
        },
        getThemeById: function(id) {
            return themes[id] || null;
        },
        getAllThemes: function() {
            return [themes.cave, themes.forest, themes.castle, themes.volcano, themes.abyss];
        },
        getRoomDescription: function(themeId, roomType) {
            var theme = themes[themeId];
            if (!theme) return '';
            var descriptions = theme.roomDescriptions[roomType];
            if (!descriptions || descriptions.length === 0) return '';
            return descriptions[Math.floor(Math.random() * descriptions.length)];
        },
        getRandomTrap: function(themeId) {
            var theme = themes[themeId];
            if (!theme) return null;
            var traps = theme.traps;
            return traps[Math.floor(Math.random() * traps.length)];
        }
    };

})();
