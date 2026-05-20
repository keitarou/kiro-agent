/**
 * @fileoverview Complete Enemy Database.
 * Contains 30+ enemies across 5 dungeon themes with stats,
 * attack patterns, drops, and procedural sprite data.
 */
'use strict';

window.Game = window.Game || {};
window.Game.Data = window.Game.Data || {};

(function() {
    /**
     * Enemy database organized by theme.
     * Themes: cave (floors 1-5), forest (floors 6-10),
     * castle (floors 11-15), volcano (floors 16-20), abyss (floors 21+)
     */
    var enemies = [
        // ========================================
        // CAVE THEME (Floors 1-5) - Weakest
        // ========================================
        {
            id: 'cave_slime',
            name: 'スライム',
            theme: 'cave',
            element: 'water',
            baseHP: 30,
            baseATK: 5,
            baseDEF: 2,
            speed: 0.8,
            patterns: [
                { type: 'basic_attack', weight: 5 },
                { type: 'buff_self', weight: 1 }
            ],
            drops: [
                { itemId: 'slime_gel', rate: 0.4 },
                { itemId: 'potion_small', rate: 0.2 }
            ],
            description: '洞窟に生息する青いスライム',
            spriteData: { color: '#4488cc', shape: 'circle', accentColor: '#88ccff' }
        },
        {
            id: 'cave_bat',
            name: 'コウモリ',
            theme: 'cave',
            element: 'dark',
            baseHP: 22,
            baseATK: 7,
            baseDEF: 1,
            speed: 1.3,
            patterns: [
                { type: 'basic_attack', weight: 4 },
                { type: 'elemental_attack', weight: 2 }
            ],
            drops: [
                { itemId: 'bat_wing', rate: 0.3 },
                { itemId: 'potion_small', rate: 0.15 }
            ],
            description: '暗闇を飛び回る黒いコウモリ',
            spriteData: { color: '#332244', shape: 'triangle', accentColor: '#664488' }
        },
        {
            id: 'cave_goblin',
            name: 'ゴブリン',
            theme: 'cave',
            element: 'earth',
            baseHP: 35,
            baseATK: 8,
            baseDEF: 3,
            speed: 1.0,
            patterns: [
                { type: 'basic_attack', weight: 4 },
                { type: 'heavy_attack', weight: 1 },
                { type: 'buff_self', weight: 1 }
            ],
            drops: [
                { itemId: 'goblin_ear', rate: 0.3 },
                { itemId: 'iron_dagger', rate: 0.1 },
                { itemId: 'gold_pouch_small', rate: 0.2 }
            ],
            description: '小さくずる賢い緑の小鬼',
            spriteData: { color: '#448844', shape: 'circle', accentColor: '#88cc88' }
        },
        {
            id: 'cave_rat',
            name: '洞窟ネズミ',
            theme: 'cave',
            element: 'earth',
            baseHP: 18,
            baseATK: 6,
            baseDEF: 1,
            speed: 1.5,
            patterns: [
                { type: 'basic_attack', weight: 6 },
                { type: 'debuff_player', weight: 1 }
            ],
            drops: [
                { itemId: 'rat_tail', rate: 0.4 },
                { itemId: 'cheese', rate: 0.1 }
            ],
            description: '巨大化した洞窟のネズミ',
            spriteData: { color: '#887766', shape: 'circle', accentColor: '#aa9988' }
        },
        {
            id: 'cave_skeleton',
            name: 'スケルトン',
            theme: 'cave',
            element: 'dark',
            baseHP: 40,
            baseATK: 9,
            baseDEF: 4,
            speed: 0.9,
            patterns: [
                { type: 'basic_attack', weight: 3 },
                { type: 'heavy_attack', weight: 2 },
                { type: 'buff_self', weight: 1 }
            ],
            drops: [
                { itemId: 'bone', rate: 0.5 },
                { itemId: 'old_sword', rate: 0.1 },
                { itemId: 'potion_small', rate: 0.15 }
            ],
            description: '朽ちた剣を持つ骸骨戦士',
            spriteData: { color: '#ccccaa', shape: 'square', accentColor: '#ffffff' }
        },
        {
            id: 'cave_spider',
            name: '大蜘蛛',
            theme: 'cave',
            element: 'dark',
            baseHP: 28,
            baseATK: 7,
            baseDEF: 2,
            speed: 1.2,
            patterns: [
                { type: 'basic_attack', weight: 3 },
                { type: 'debuff_player', weight: 3 },
                { type: 'elemental_attack', weight: 1 }
            ],
            drops: [
                { itemId: 'spider_silk', rate: 0.4 },
                { itemId: 'poison_fang', rate: 0.15 }
            ],
            description: '毒を持つ洞窟の大蜘蛛',
            spriteData: { color: '#442244', shape: 'hexagon', accentColor: '#884488' }
        },

        // ========================================
        // FOREST THEME (Floors 6-10)
        // ========================================
        {
            id: 'forest_wolf',
            name: 'ダイアウルフ',
            theme: 'forest',
            element: 'earth',
            baseHP: 55,
            baseATK: 14,
            baseDEF: 5,
            speed: 1.4,
            patterns: [
                { type: 'basic_attack', weight: 4 },
                { type: 'heavy_attack', weight: 2 },
                { type: 'buff_self', weight: 1 }
            ],
            drops: [
                { itemId: 'wolf_pelt', rate: 0.35 },
                { itemId: 'fang_necklace', rate: 0.1 }
            ],
            description: '森に生息する巨大な狼',
            spriteData: { color: '#666688', shape: 'triangle', accentColor: '#aaaacc' }
        },
        {
            id: 'forest_treant',
            name: 'トレント',
            theme: 'forest',
            element: 'earth',
            baseHP: 80,
            baseATK: 12,
            baseDEF: 10,
            speed: 0.5,
            patterns: [
                { type: 'basic_attack', weight: 3 },
                { type: 'heavy_attack', weight: 2 },
                { type: 'heal_self', weight: 2 },
                { type: 'buff_self', weight: 1 }
            ],
            drops: [
                { itemId: 'ancient_bark', rate: 0.3 },
                { itemId: 'nature_gem', rate: 0.1 },
                { itemId: 'potion_medium', rate: 0.2 }
            ],
            description: '意思を持つ巨大な古木',
            spriteData: { color: '#446633', shape: 'square', accentColor: '#88aa66' }
        },
        {
            id: 'forest_fairy',
            name: 'ダークフェアリー',
            theme: 'forest',
            element: 'light',
            baseHP: 40,
            baseATK: 16,
            baseDEF: 3,
            speed: 1.6,
            patterns: [
                { type: 'elemental_attack', weight: 4 },
                { type: 'debuff_player', weight: 2 },
                { type: 'heal_self', weight: 1 }
            ],
            drops: [
                { itemId: 'fairy_dust', rate: 0.3 },
                { itemId: 'light_shard', rate: 0.15 }
            ],
            description: '闇に堕ちた妖精',
            spriteData: { color: '#cc88ff', shape: 'diamond', accentColor: '#ffccff' }
        },
        {
            id: 'forest_mushroom',
            name: 'キノコ戦士',
            theme: 'forest',
            element: 'earth',
            baseHP: 50,
            baseATK: 10,
            baseDEF: 7,
            speed: 0.8,
            patterns: [
                { type: 'basic_attack', weight: 3 },
                { type: 'debuff_player', weight: 3 },
                { type: 'heal_self', weight: 2 }
            ],
            drops: [
                { itemId: 'mushroom_cap', rate: 0.4 },
                { itemId: 'spore_bomb', rate: 0.15 }
            ],
            description: '毒胞子を撒き散らすキノコの怪物',
            spriteData: { color: '#aa4444', shape: 'circle', accentColor: '#ffcccc' }
        },
        {
            id: 'forest_bear',
            name: '魔熊',
            theme: 'forest',
            element: 'earth',
            baseHP: 75,
            baseATK: 16,
            baseDEF: 8,
            speed: 0.9,
            patterns: [
                { type: 'basic_attack', weight: 3 },
                { type: 'heavy_attack', weight: 3 },
                { type: 'buff_self', weight: 2 }
            ],
            drops: [
                { itemId: 'bear_claw', rate: 0.3 },
                { itemId: 'thick_hide', rate: 0.2 },
                { itemId: 'potion_medium', rate: 0.15 }
            ],
            description: '魔力を帯びた凶暴な熊',
            spriteData: { color: '#664422', shape: 'square', accentColor: '#aa7744' }
        },
        {
            id: 'forest_wisp',
            name: 'ウィスプ',
            theme: 'forest',
            element: 'light',
            baseHP: 35,
            baseATK: 18,
            baseDEF: 2,
            speed: 1.8,
            patterns: [
                { type: 'elemental_attack', weight: 5 },
                { type: 'basic_attack', weight: 2 },
                { type: 'heal_self', weight: 1 }
            ],
            drops: [
                { itemId: 'wisp_essence', rate: 0.35 },
                { itemId: 'light_crystal', rate: 0.08 }
            ],
            description: '森を漂う光の精霊',
            spriteData: { color: '#ffffaa', shape: 'circle', accentColor: '#ffffff' }
        },

        // ========================================
        // CASTLE THEME (Floors 11-15)
        // ========================================
        {
            id: 'castle_knight',
            name: '亡霊騎士',
            theme: 'castle',
            element: 'dark',
            baseHP: 90,
            baseATK: 20,
            baseDEF: 14,
            speed: 0.9,
            patterns: [
                { type: 'basic_attack', weight: 3 },
                { type: 'heavy_attack', weight: 3 },
                { type: 'buff_self', weight: 2 }
            ],
            drops: [
                { itemId: 'cursed_helm', rate: 0.15 },
                { itemId: 'knight_medal', rate: 0.25 },
                { itemId: 'dark_shard', rate: 0.1 }
            ],
            description: '呪われた鎧に縛られた亡霊の騎士',
            spriteData: { color: '#334455', shape: 'square', accentColor: '#667788' }
        },
        {
            id: 'castle_mage',
            name: '暗黒魔術師',
            theme: 'castle',
            element: 'dark',
            baseHP: 60,
            baseATK: 25,
            baseDEF: 6,
            speed: 1.1,
            patterns: [
                { type: 'elemental_attack', weight: 4 },
                { type: 'debuff_player', weight: 3 },
                { type: 'buff_self', weight: 1 },
                { type: 'heal_self', weight: 1 }
            ],
            drops: [
                { itemId: 'dark_tome', rate: 0.15 },
                { itemId: 'mana_crystal', rate: 0.2 },
                { itemId: 'potion_large', rate: 0.1 }
            ],
            description: '禁忌の魔術を操る魔術師',
            spriteData: { color: '#220044', shape: 'triangle', accentColor: '#8844cc' }
        },
        {
            id: 'castle_gargoyle',
            name: 'ガーゴイル',
            theme: 'castle',
            element: 'earth',
            baseHP: 100,
            baseATK: 18,
            baseDEF: 16,
            speed: 0.7,
            patterns: [
                { type: 'basic_attack', weight: 3 },
                { type: 'heavy_attack', weight: 3 },
                { type: 'buff_self', weight: 2 }
            ],
            drops: [
                { itemId: 'stone_fragment', rate: 0.3 },
                { itemId: 'gargoyle_wing', rate: 0.15 }
            ],
            description: '石像から覚醒した守護者',
            spriteData: { color: '#667788', shape: 'hexagon', accentColor: '#99aabb' }
        },
        {
            id: 'castle_wraith',
            name: 'レイス',
            theme: 'castle',
            element: 'dark',
            baseHP: 70,
            baseATK: 22,
            baseDEF: 4,
            speed: 1.3,
            patterns: [
                { type: 'elemental_attack', weight: 4 },
                { type: 'debuff_player', weight: 3 },
                { type: 'basic_attack', weight: 2 }
            ],
            drops: [
                { itemId: 'wraith_cloth', rate: 0.25 },
                { itemId: 'soul_gem', rate: 0.08 }
            ],
            description: '実体を持たない怨霊',
            spriteData: { color: '#224466', shape: 'diamond', accentColor: '#4488aa' }
        },
        {
            id: 'castle_mimic',
            name: 'ミミック',
            theme: 'castle',
            element: 'dark',
            baseHP: 85,
            baseATK: 24,
            baseDEF: 10,
            speed: 1.0,
            patterns: [
                { type: 'heavy_attack', weight: 4 },
                { type: 'basic_attack', weight: 3 },
                { type: 'debuff_player', weight: 1 }
            ],
            drops: [
                { itemId: 'mimic_tooth', rate: 0.3 },
                { itemId: 'treasure_box', rate: 0.5 },
                { itemId: 'rare_gem', rate: 0.1 }
            ],
            description: '宝箱に擬態した凶悪な魔物',
            spriteData: { color: '#886622', shape: 'square', accentColor: '#ccaa44' }
        },
        {
            id: 'castle_vampire',
            name: 'ヴァンパイア',
            theme: 'castle',
            element: 'dark',
            baseHP: 95,
            baseATK: 21,
            baseDEF: 8,
            speed: 1.2,
            patterns: [
                { type: 'basic_attack', weight: 3 },
                { type: 'elemental_attack', weight: 2 },
                { type: 'heal_self', weight: 3 },
                { type: 'debuff_player', weight: 2 }
            ],
            drops: [
                { itemId: 'vampire_fang', rate: 0.25 },
                { itemId: 'blood_vial', rate: 0.2 },
                { itemId: 'dark_cape', rate: 0.08 }
            ],
            description: '闇夜に潜む吸血鬼',
            spriteData: { color: '#440022', shape: 'diamond', accentColor: '#cc0044' }
        },

        // ========================================
        // VOLCANO THEME (Floors 16-20)
        // ========================================
        {
            id: 'volcano_salamander',
            name: 'サラマンダー',
            theme: 'volcano',
            element: 'fire',
            baseHP: 110,
            baseATK: 26,
            baseDEF: 10,
            speed: 1.1,
            patterns: [
                { type: 'elemental_attack', weight: 4 },
                { type: 'basic_attack', weight: 3 },
                { type: 'buff_self', weight: 1 }
            ],
            drops: [
                { itemId: 'fire_scale', rate: 0.3 },
                { itemId: 'flame_essence', rate: 0.15 }
            ],
            description: '溶岩の中に住む火トカゲ',
            spriteData: { color: '#cc4400', shape: 'diamond', accentColor: '#ff8844' }
        },
        {
            id: 'volcano_golem',
            name: '溶岩ゴーレム',
            theme: 'volcano',
            element: 'fire',
            baseHP: 150,
            baseATK: 22,
            baseDEF: 18,
            speed: 0.5,
            patterns: [
                { type: 'heavy_attack', weight: 4 },
                { type: 'basic_attack', weight: 2 },
                { type: 'buff_self', weight: 2 }
            ],
            drops: [
                { itemId: 'lava_core', rate: 0.2 },
                { itemId: 'obsidian_shard', rate: 0.3 },
                { itemId: 'fire_crystal', rate: 0.08 }
            ],
            description: '溶岩で構成された灼熱のゴーレム',
            spriteData: { color: '#882200', shape: 'square', accentColor: '#ff4400' }
        },
        {
            id: 'volcano_phoenix_chick',
            name: '火の鳥の雛',
            theme: 'volcano',
            element: 'fire',
            baseHP: 80,
            baseATK: 28,
            baseDEF: 6,
            speed: 1.5,
            patterns: [
                { type: 'elemental_attack', weight: 5 },
                { type: 'basic_attack', weight: 2 },
                { type: 'heal_self', weight: 2 }
            ],
            drops: [
                { itemId: 'small_feather', rate: 0.3 },
                { itemId: 'fire_gem', rate: 0.1 }
            ],
            description: '不死鳥の幼体',
            spriteData: { color: '#ff6600', shape: 'triangle', accentColor: '#ffcc00' }
        },
        {
            id: 'volcano_demon',
            name: '炎魔',
            theme: 'volcano',
            element: 'fire',
            baseHP: 120,
            baseATK: 30,
            baseDEF: 12,
            speed: 1.0,
            patterns: [
                { type: 'elemental_attack', weight: 3 },
                { type: 'heavy_attack', weight: 3 },
                { type: 'buff_self', weight: 2 },
                { type: 'debuff_player', weight: 1 }
            ],
            drops: [
                { itemId: 'demon_horn', rate: 0.2 },
                { itemId: 'hellfire_gem', rate: 0.08 },
                { itemId: 'potion_large', rate: 0.15 }
            ],
            description: '地獄の炎を操る魔族',
            spriteData: { color: '#660000', shape: 'hexagon', accentColor: '#ff2200' }
        },
        {
            id: 'volcano_wyrm',
            name: 'ファイアワーム',
            theme: 'volcano',
            element: 'fire',
            baseHP: 130,
            baseATK: 25,
            baseDEF: 14,
            speed: 0.8,
            patterns: [
                { type: 'heavy_attack', weight: 3 },
                { type: 'elemental_attack', weight: 3 },
                { type: 'basic_attack', weight: 2 }
            ],
            drops: [
                { itemId: 'wyrm_scale', rate: 0.25 },
                { itemId: 'fire_breath_gem', rate: 0.1 }
            ],
            description: '火山に潜む巨大な竜蛇',
            spriteData: { color: '#aa2200', shape: 'diamond', accentColor: '#ff6644' }
        },
        {
            id: 'volcano_ifrit',
            name: 'イフリート',
            theme: 'volcano',
            element: 'fire',
            baseHP: 140,
            baseATK: 32,
            baseDEF: 8,
            speed: 1.2,
            patterns: [
                { type: 'elemental_attack', weight: 4 },
                { type: 'heavy_attack', weight: 2 },
                { type: 'buff_self', weight: 2 },
                { type: 'debuff_player', weight: 1 }
            ],
            drops: [
                { itemId: 'ifrit_ember', rate: 0.2 },
                { itemId: 'legendary_flame', rate: 0.03 },
                { itemId: 'fire_crystal', rate: 0.12 }
            ],
            description: '炎の精霊王の眷属',
            spriteData: { color: '#ff2200', shape: 'triangle', accentColor: '#ffaa00' }
        },

        // ========================================
        // ABYSS THEME (Floors 21+) - Strongest
        // ========================================
        {
            id: 'abyss_void_walker',
            name: 'ヴォイドウォーカー',
            theme: 'abyss',
            element: 'dark',
            baseHP: 160,
            baseATK: 34,
            baseDEF: 14,
            speed: 1.3,
            patterns: [
                { type: 'elemental_attack', weight: 4 },
                { type: 'heavy_attack', weight: 3 },
                { type: 'debuff_player', weight: 2 }
            ],
            drops: [
                { itemId: 'void_shard', rate: 0.2 },
                { itemId: 'dark_crystal', rate: 0.1 }
            ],
            description: '虚無から現れた影の住人',
            spriteData: { color: '#110022', shape: 'hexagon', accentColor: '#4400aa' }
        },
        {
            id: 'abyss_elder_eye',
            name: '古のまなこ',
            theme: 'abyss',
            element: 'dark',
            baseHP: 120,
            baseATK: 38,
            baseDEF: 8,
            speed: 1.0,
            patterns: [
                { type: 'elemental_attack', weight: 5 },
                { type: 'debuff_player', weight: 3 },
                { type: 'heavy_attack', weight: 2 }
            ],
            drops: [
                { itemId: 'all_seeing_lens', rate: 0.12 },
                { itemId: 'forbidden_tome', rate: 0.05 }
            ],
            description: '全てを見通す太古の目',
            spriteData: { color: '#440044', shape: 'circle', accentColor: '#ff00ff' }
        },
        {
            id: 'abyss_chaos_knight',
            name: '混沌の騎士',
            theme: 'abyss',
            element: 'dark',
            baseHP: 200,
            baseATK: 32,
            baseDEF: 20,
            speed: 0.8,
            patterns: [
                { type: 'heavy_attack', weight: 4 },
                { type: 'basic_attack', weight: 2 },
                { type: 'buff_self', weight: 3 },
                { type: 'debuff_player', weight: 1 }
            ],
            drops: [
                { itemId: 'chaos_blade_shard', rate: 0.1 },
                { itemId: 'dark_plate', rate: 0.12 },
                { itemId: 'potion_max', rate: 0.1 }
            ],
            description: '混沌の力に飲み込まれた最強の騎士',
            spriteData: { color: '#220033', shape: 'square', accentColor: '#cc00ff' }
        },
        {
            id: 'abyss_lich',
            name: 'リッチ',
            theme: 'abyss',
            element: 'dark',
            baseHP: 150,
            baseATK: 36,
            baseDEF: 10,
            speed: 1.1,
            patterns: [
                { type: 'elemental_attack', weight: 4 },
                { type: 'debuff_player', weight: 3 },
                { type: 'heal_self', weight: 2 },
                { type: 'heavy_attack', weight: 2 }
            ],
            drops: [
                { itemId: 'lich_phylactery', rate: 0.08 },
                { itemId: 'necro_staff', rate: 0.05 },
                { itemId: 'dark_crystal', rate: 0.15 }
            ],
            description: '死を超越した大魔術師',
            spriteData: { color: '#003322', shape: 'triangle', accentColor: '#00ff88' }
        },
        {
            id: 'abyss_behemoth',
            name: 'ベヒーモス',
            theme: 'abyss',
            element: 'earth',
            baseHP: 250,
            baseATK: 30,
            baseDEF: 22,
            speed: 0.5,
            patterns: [
                { type: 'heavy_attack', weight: 5 },
                { type: 'basic_attack', weight: 2 },
                { type: 'buff_self', weight: 3 }
            ],
            drops: [
                { itemId: 'behemoth_hide', rate: 0.15 },
                { itemId: 'titan_bone', rate: 0.08 },
                { itemId: 'earth_crystal', rate: 0.12 }
            ],
            description: '深淵に棲む太古の巨獣',
            spriteData: { color: '#443322', shape: 'square', accentColor: '#886644' }
        },
        {
            id: 'abyss_seraph',
            name: '堕天使',
            theme: 'abyss',
            element: 'light',
            baseHP: 180,
            baseATK: 35,
            baseDEF: 12,
            speed: 1.4,
            patterns: [
                { type: 'elemental_attack', weight: 4 },
                { type: 'heavy_attack', weight: 3 },
                { type: 'heal_self', weight: 2 },
                { type: 'buff_self', weight: 2 }
            ],
            drops: [
                { itemId: 'fallen_feather', rate: 0.12 },
                { itemId: 'holy_fragment', rate: 0.06 },
                { itemId: 'legendary_halo', rate: 0.02 }
            ],
            description: '天界から追放された堕ちた天使',
            spriteData: { color: '#ddddff', shape: 'diamond', accentColor: '#ffffff' }
        }
    ];

    /**
     * Predefined encounter groups (which enemies appear together).
     */
    var encounterGroups = {
        cave: [
            ['cave_slime', 'cave_slime'],
            ['cave_slime', 'cave_rat'],
            ['cave_bat', 'cave_bat', 'cave_bat'],
            ['cave_goblin'],
            ['cave_goblin', 'cave_rat'],
            ['cave_skeleton'],
            ['cave_spider', 'cave_spider'],
            ['cave_skeleton', 'cave_bat']
        ],
        forest: [
            ['forest_wolf', 'forest_wolf'],
            ['forest_treant'],
            ['forest_fairy', 'forest_wisp'],
            ['forest_mushroom', 'forest_mushroom'],
            ['forest_bear'],
            ['forest_wolf', 'forest_bear'],
            ['forest_wisp', 'forest_wisp', 'forest_fairy']
        ],
        castle: [
            ['castle_knight'],
            ['castle_knight', 'castle_mage'],
            ['castle_gargoyle'],
            ['castle_wraith', 'castle_wraith'],
            ['castle_mimic'],
            ['castle_vampire'],
            ['castle_mage', 'castle_wraith']
        ],
        volcano: [
            ['volcano_salamander', 'volcano_salamander'],
            ['volcano_golem'],
            ['volcano_phoenix_chick', 'volcano_phoenix_chick'],
            ['volcano_demon'],
            ['volcano_wyrm'],
            ['volcano_ifrit'],
            ['volcano_demon', 'volcano_salamander']
        ],
        abyss: [
            ['abyss_void_walker'],
            ['abyss_elder_eye', 'abyss_void_walker'],
            ['abyss_chaos_knight'],
            ['abyss_lich'],
            ['abyss_behemoth'],
            ['abyss_seraph'],
            ['abyss_lich', 'abyss_void_walker']
        ]
    };

    /**
     * Get enemy data by ID.
     * @param {string} id - Enemy ID
     * @returns {Object|null}
     */
    function getEnemyById(id) {
        for (var i = 0; i < enemies.length; i++) {
            if (enemies[i].id === id) return enemies[i];
        }
        return null;
    }

    /**
     * Get enemies for a specific theme.
     * @param {string} theme
     * @returns {Array}
     */
    function getEnemiesByTheme(theme) {
        var result = [];
        for (var i = 0; i < enemies.length; i++) {
            if (enemies[i].theme === theme) result.push(enemies[i]);
        }
        return result;
    }

    /**
     * Get a random encounter group for a theme.
     * @param {string} theme
     * @returns {Array} Array of enemy data objects
     */
    function getRandomEncounter(theme) {
        var groups = encounterGroups[theme];
        if (!groups || groups.length === 0) {
            groups = encounterGroups.cave;
        }
        var group = groups[Math.floor(Math.random() * groups.length)];
        var result = [];
        for (var i = 0; i < group.length; i++) {
            var data = getEnemyById(group[i]);
            if (data) result.push(data);
        }
        return result;
    }

    /**
     * Get all enemies scaled for a specific floor.
     * @param {string} theme
     * @param {number} floor
     * @returns {Array}
     */
    function getScaledEncounter(theme, floor) {
        var encounter = getRandomEncounter(theme);
        var scaleFactor = 1 + (floor - 1) * 0.12;
        var scaled = [];
        for (var i = 0; i < encounter.length; i++) {
            var e = {};
            for (var key in encounter[i]) {
                if (encounter[i].hasOwnProperty(key)) {
                    e[key] = encounter[i][key];
                }
            }
            e.baseHP = Math.floor(e.baseHP * scaleFactor);
            e.baseATK = Math.floor(e.baseATK * scaleFactor);
            e.baseDEF = Math.floor(e.baseDEF * scaleFactor);
            scaled.push(e);
        }
        return scaled;
    }

    // Export to namespace
    window.Game.Data.Enemies = {
        enemies: enemies,
        encounterGroups: encounterGroups,
        getEnemyById: getEnemyById,
        getEnemiesByTheme: getEnemiesByTheme,
        getRandomEncounter: getRandomEncounter,
        getScaledEncounter: getScaledEncounter
    };
})();
