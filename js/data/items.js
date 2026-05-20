/**
 * @fileoverview Complete item database for Infinity Dungeon.
 * All item names and descriptions in Japanese.
 */
'use strict';

window.Game = window.Game || {};
window.Game.Data = window.Game.Data || {};

(function() {

    var RARITY = { COMMON: 'common', UNCOMMON: 'uncommon', RARE: 'rare', EPIC: 'epic', LEGENDARY: 'legendary' };
    var SLOT = { WEAPON: 'weapon', ARMOR: 'armor', ACCESSORY: 'accessory' };
    var ELEMENT = { FIRE: 'fire', WATER: 'water', EARTH: 'earth', LIGHTNING: 'lightning', LIGHT: 'light', DARK: 'dark', NONE: 'none' };

    var weapons = [
        { id: 'w001', name: '錆びた剣', description: '長い間使われていなかった剣', slot: SLOT.WEAPON, rarity: RARITY.COMMON, stats: { ATK: 5, DEF: 0, HP: 0, MP: 0, critRate: 0, critDmg: 0 }, element: ELEMENT.NONE, set: null },
        { id: 'w002', name: '鉄の剣', description: '鍛冶屋で作られた標準的な剣', slot: SLOT.WEAPON, rarity: RARITY.COMMON, stats: { ATK: 8, DEF: 0, HP: 0, MP: 0, critRate: 0, critDmg: 0 }, element: ELEMENT.NONE, set: null },
        { id: 'w003', name: '鋼の剣', description: '良質な鋼で鍛えられた剣', slot: SLOT.WEAPON, rarity: RARITY.UNCOMMON, stats: { ATK: 14, DEF: 0, HP: 0, MP: 0, critRate: 2, critDmg: 0 }, element: ELEMENT.NONE, set: null },
        { id: 'w004', name: '炎の剣', description: '刀身に炎を宿す魔法の剣', slot: SLOT.WEAPON, rarity: RARITY.RARE, stats: { ATK: 22, DEF: 0, HP: 0, MP: 5, critRate: 3, critDmg: 10 }, element: ELEMENT.FIRE, set: null },
        { id: 'w005', name: '氷結の剣', description: '触れるだけで凍りつく冷気の剣', slot: SLOT.WEAPON, rarity: RARITY.RARE, stats: { ATK: 20, DEF: 2, HP: 0, MP: 5, critRate: 5, critDmg: 5 }, element: ELEMENT.WATER, set: null },
        { id: 'w006', name: '雷神の剣', description: '雷を纏う伝説の剣', slot: SLOT.WEAPON, rarity: RARITY.EPIC, stats: { ATK: 35, DEF: 0, HP: 0, MP: 10, critRate: 8, critDmg: 20 }, element: ELEMENT.LIGHTNING, set: null },
        { id: 'w007', name: '天叢雲剣', description: '神話に登場する三種の神器の一つ', slot: SLOT.WEAPON, rarity: RARITY.LEGENDARY, stats: { ATK: 50, DEF: 5, HP: 50, MP: 20, critRate: 10, critDmg: 30 }, element: ELEMENT.LIGHT, set: null },
        { id: 'w008', name: '木の杖', description: '魔法の初歩を学ぶための杖', slot: SLOT.WEAPON, rarity: RARITY.COMMON, stats: { ATK: 3, DEF: 0, HP: 0, MP: 10, critRate: 0, critDmg: 0 }, element: ELEMENT.NONE, set: null },
        { id: 'w009', name: '魔法の杖', description: '魔力を増幅する杖', slot: SLOT.WEAPON, rarity: RARITY.COMMON, stats: { ATK: 5, DEF: 0, HP: 0, MP: 15, critRate: 0, critDmg: 0 }, element: ELEMENT.NONE, set: null },
        { id: 'w010', name: '賢者の杖', description: '古代の賢者が使ったとされる杖', slot: SLOT.WEAPON, rarity: RARITY.UNCOMMON, stats: { ATK: 8, DEF: 0, HP: 0, MP: 25, critRate: 2, critDmg: 5 }, element: ELEMENT.NONE, set: null },
        { id: 'w011', name: '炎獄の杖', description: '地獄の炎を操る禁断の杖', slot: SLOT.WEAPON, rarity: RARITY.RARE, stats: { ATK: 15, DEF: 0, HP: 0, MP: 35, critRate: 5, critDmg: 15 }, element: ELEMENT.FIRE, set: null },
        { id: 'w012', name: '星降りの杖', description: '星の力を宿す神秘的な杖', slot: SLOT.WEAPON, rarity: RARITY.EPIC, stats: { ATK: 25, DEF: 0, HP: 20, MP: 50, critRate: 8, critDmg: 20 }, element: ELEMENT.LIGHT, set: null },
        { id: 'w013', name: '闇の短剣', description: '影に溶け込む暗殺者の短剣', slot: SLOT.WEAPON, rarity: RARITY.UNCOMMON, stats: { ATK: 12, DEF: 0, HP: 0, MP: 0, critRate: 8, critDmg: 15 }, element: ELEMENT.DARK, set: null },
        { id: 'w014', name: '疾風の短剣', description: '風のように素早く切りつける短剣', slot: SLOT.WEAPON, rarity: RARITY.RARE, stats: { ATK: 18, DEF: 0, HP: 0, MP: 5, critRate: 12, critDmg: 25 }, element: ELEMENT.NONE, set: null },
        { id: 'w015', name: '毒蛇の牙', description: '猛毒を帯びた暗殺用の短剣', slot: SLOT.WEAPON, rarity: RARITY.EPIC, stats: { ATK: 28, DEF: 0, HP: 0, MP: 10, critRate: 15, critDmg: 35 }, element: ELEMENT.EARTH, set: null },
        { id: 'w016', name: '聖なるメイス', description: '聖職者のための祝福された鎚', slot: SLOT.WEAPON, rarity: RARITY.COMMON, stats: { ATK: 6, DEF: 2, HP: 10, MP: 5, critRate: 0, critDmg: 0 }, element: ELEMENT.LIGHT, set: null },
        { id: 'w017', name: '裁きの鎚', description: '不浄を打ち砕く聖なる力を持つ鎚', slot: SLOT.WEAPON, rarity: RARITY.UNCOMMON, stats: { ATK: 10, DEF: 3, HP: 20, MP: 10, critRate: 2, critDmg: 5 }, element: ELEMENT.LIGHT, set: null },
        { id: 'w018', name: '大地の鎚', description: '大地の力を込めた重厚な鎚', slot: SLOT.WEAPON, rarity: RARITY.RARE, stats: { ATK: 18, DEF: 5, HP: 30, MP: 15, critRate: 3, critDmg: 10 }, element: ELEMENT.EARTH, set: null },
        { id: 'w019', name: '森霊の弓', description: '森の精霊が宿る神聖な弓', slot: SLOT.WEAPON, rarity: RARITY.EPIC, stats: { ATK: 30, DEF: 0, HP: 0, MP: 15, critRate: 10, critDmg: 25 }, element: ELEMENT.EARTH, set: 'forest' },
        { id: 'w020', name: '竜殺しの大剣', description: '竜をも斬る伝説の大剣', slot: SLOT.WEAPON, rarity: RARITY.EPIC, stats: { ATK: 40, DEF: 3, HP: 30, MP: 0, critRate: 5, critDmg: 20 }, element: ELEMENT.FIRE, set: 'dragon' },
        { id: 'w021', name: '影縫いの短剣', description: '影を縫い付け動きを封じる短剣', slot: SLOT.WEAPON, rarity: RARITY.EPIC, stats: { ATK: 32, DEF: 0, HP: 0, MP: 10, critRate: 15, critDmg: 30 }, element: ELEMENT.DARK, set: 'shadow' },
        { id: 'w022', name: '虚無の杖', description: '全てを飲み込む虚無の力を持つ杖', slot: SLOT.WEAPON, rarity: RARITY.LEGENDARY, stats: { ATK: 45, DEF: 0, HP: 0, MP: 60, critRate: 10, critDmg: 25 }, element: ELEMENT.DARK, set: null }
    ];

    var armors = [
        { id: 'a001', name: '布の服', description: '一般的な旅人の服', slot: SLOT.ARMOR, rarity: RARITY.COMMON, stats: { ATK: 0, DEF: 3, HP: 10, MP: 0, critRate: 0, critDmg: 0 }, element: ELEMENT.NONE, set: null },
        { id: 'a002', name: '革の鎧', description: '軽くて動きやすい革製の鎧', slot: SLOT.ARMOR, rarity: RARITY.COMMON, stats: { ATK: 0, DEF: 6, HP: 20, MP: 0, critRate: 0, critDmg: 0 }, element: ELEMENT.NONE, set: null },
        { id: 'a003', name: '鉄の鎧', description: '鉄板で補強された重い鎧', slot: SLOT.ARMOR, rarity: RARITY.UNCOMMON, stats: { ATK: 0, DEF: 12, HP: 40, MP: 0, critRate: 0, critDmg: 0 }, element: ELEMENT.NONE, set: null },
        { id: 'a004', name: '魔法のローブ', description: '魔力を高める特殊な布で織られたローブ', slot: SLOT.ARMOR, rarity: RARITY.UNCOMMON, stats: { ATK: 3, DEF: 5, HP: 10, MP: 30, critRate: 0, critDmg: 0 }, element: ELEMENT.NONE, set: null },
        { id: 'a005', name: '炎竜の鎧', description: '炎竜の鱗で作られた耐火の鎧', slot: SLOT.ARMOR, rarity: RARITY.RARE, stats: { ATK: 0, DEF: 20, HP: 60, MP: 0, critRate: 0, critDmg: 0 }, element: ELEMENT.FIRE, set: null },
        { id: 'a006', name: '氷結の鎧', description: '永久凍土から掘り出された氷の鎧', slot: SLOT.ARMOR, rarity: RARITY.RARE, stats: { ATK: 0, DEF: 18, HP: 50, MP: 10, critRate: 2, critDmg: 0 }, element: ELEMENT.WATER, set: null },
        { id: 'a007', name: '闇夜のローブ', description: '影に溶け込む暗殺者のローブ', slot: SLOT.ARMOR, rarity: RARITY.RARE, stats: { ATK: 5, DEF: 8, HP: 20, MP: 20, critRate: 5, critDmg: 10 }, element: ELEMENT.DARK, set: null },
        { id: 'a008', name: '聖騎士の鎧', description: '聖なる力で守護された白銀の鎧', slot: SLOT.ARMOR, rarity: RARITY.EPIC, stats: { ATK: 0, DEF: 30, HP: 100, MP: 20, critRate: 0, critDmg: 0 }, element: ELEMENT.LIGHT, set: null },
        { id: 'a009', name: '大地の守り', description: '大地の精霊が守護する鎧', slot: SLOT.ARMOR, rarity: RARITY.EPIC, stats: { ATK: 0, DEF: 25, HP: 80, MP: 10, critRate: 3, critDmg: 0 }, element: ELEMENT.EARTH, set: 'forest' },
        { id: 'a010', name: '竜鱗の鎧', description: '古竜の鱗を集めて鍛えた最強の鎧', slot: SLOT.ARMOR, rarity: RARITY.EPIC, stats: { ATK: 5, DEF: 35, HP: 120, MP: 0, critRate: 0, critDmg: 0 }, element: ELEMENT.FIRE, set: 'dragon' },
        { id: 'a011', name: '影纏いの衣', description: '影そのものを纏う暗殺者の衣', slot: SLOT.ARMOR, rarity: RARITY.EPIC, stats: { ATK: 8, DEF: 15, HP: 40, MP: 20, critRate: 10, critDmg: 15 }, element: ELEMENT.DARK, set: 'shadow' },
        { id: 'a012', name: '天衣無縫の法衣', description: '神が織ったとされる究極の法衣', slot: SLOT.ARMOR, rarity: RARITY.LEGENDARY, stats: { ATK: 10, DEF: 40, HP: 150, MP: 50, critRate: 5, critDmg: 10 }, element: ELEMENT.LIGHT, set: null },
        { id: 'a013', name: '忍びの装束', description: '音を立てず動ける特殊な装束', slot: SLOT.ARMOR, rarity: RARITY.UNCOMMON, stats: { ATK: 2, DEF: 7, HP: 15, MP: 5, critRate: 5, critDmg: 5 }, element: ELEMENT.NONE, set: null },
        { id: 'a014', name: '雷神の羽衣', description: '雷を纏う神秘的な羽衣', slot: SLOT.ARMOR, rarity: RARITY.RARE, stats: { ATK: 5, DEF: 14, HP: 30, MP: 25, critRate: 4, critDmg: 10 }, element: ELEMENT.LIGHTNING, set: null },
        { id: 'a015', name: '魔王の外套', description: '魔王が纏っていたとされる漆黒の外套', slot: SLOT.ARMOR, rarity: RARITY.LEGENDARY, stats: { ATK: 15, DEF: 35, HP: 100, MP: 40, critRate: 8, critDmg: 20 }, element: ELEMENT.DARK, set: null }
    ];

    var accessories = [
        { id: 'ac001', name: '銅の指輪', description: '特に効果のない銅の指輪', slot: SLOT.ACCESSORY, rarity: RARITY.COMMON, stats: { ATK: 2, DEF: 2, HP: 5, MP: 5, critRate: 0, critDmg: 0 }, element: ELEMENT.NONE, set: null },
        { id: 'ac002', name: '体力の指輪', description: 'HPを少し増加させる指輪', slot: SLOT.ACCESSORY, rarity: RARITY.COMMON, stats: { ATK: 0, DEF: 0, HP: 30, MP: 0, critRate: 0, critDmg: 0 }, element: ELEMENT.NONE, set: null },
        { id: 'ac003', name: '魔力の指輪', description: 'MPを少し増加させる指輪', slot: SLOT.ACCESSORY, rarity: RARITY.COMMON, stats: { ATK: 0, DEF: 0, HP: 0, MP: 20, critRate: 0, critDmg: 0 }, element: ELEMENT.NONE, set: null },
        { id: 'ac004', name: '力の腕輪', description: '攻撃力を高める腕輪', slot: SLOT.ACCESSORY, rarity: RARITY.UNCOMMON, stats: { ATK: 8, DEF: 0, HP: 0, MP: 0, critRate: 2, critDmg: 5 }, element: ELEMENT.NONE, set: null },
        { id: 'ac005', name: '守りのお守り', description: '防御力を高める護符', slot: SLOT.ACCESSORY, rarity: RARITY.UNCOMMON, stats: { ATK: 0, DEF: 8, HP: 20, MP: 0, critRate: 0, critDmg: 0 }, element: ELEMENT.NONE, set: null },
        { id: 'ac006', name: '疾風のブーツ', description: '素早さと回避を高めるブーツ', slot: SLOT.ACCESSORY, rarity: RARITY.UNCOMMON, stats: { ATK: 3, DEF: 3, HP: 0, MP: 0, critRate: 5, critDmg: 5 }, element: ELEMENT.NONE, set: null },
        { id: 'ac007', name: '炎のペンダント', description: '炎の力を宿すペンダント', slot: SLOT.ACCESSORY, rarity: RARITY.RARE, stats: { ATK: 10, DEF: 0, HP: 0, MP: 10, critRate: 3, critDmg: 10 }, element: ELEMENT.FIRE, set: null },
        { id: 'ac008', name: '氷の耳飾り', description: '冷気を操る力を与える耳飾り', slot: SLOT.ACCESSORY, rarity: RARITY.RARE, stats: { ATK: 8, DEF: 5, HP: 20, MP: 15, critRate: 3, critDmg: 8 }, element: ELEMENT.WATER, set: null },
        { id: 'ac009', name: '雷神の指輪', description: '雷の力を秘めた古代の指輪', slot: SLOT.ACCESSORY, rarity: RARITY.RARE, stats: { ATK: 12, DEF: 0, HP: 0, MP: 10, critRate: 5, critDmg: 15 }, element: ELEMENT.LIGHTNING, set: null },
        { id: 'ac010', name: '森精の首飾り', description: '森の精霊の祝福を受けた首飾り', slot: SLOT.ACCESSORY, rarity: RARITY.EPIC, stats: { ATK: 8, DEF: 8, HP: 40, MP: 20, critRate: 5, critDmg: 10 }, element: ELEMENT.EARTH, set: 'forest' },
        { id: 'ac011', name: '竜の心臓', description: '古竜の心臓を加工したペンダント', slot: SLOT.ACCESSORY, rarity: RARITY.EPIC, stats: { ATK: 15, DEF: 10, HP: 60, MP: 10, critRate: 5, critDmg: 15 }, element: ELEMENT.FIRE, set: 'dragon' },
        { id: 'ac012', name: '影の指輪', description: '影の世界と繋がる呪われた指輪', slot: SLOT.ACCESSORY, rarity: RARITY.EPIC, stats: { ATK: 12, DEF: 5, HP: 20, MP: 15, critRate: 10, critDmg: 20 }, element: ELEMENT.DARK, set: 'shadow' },
        { id: 'ac013', name: '生命の宝珠', description: '命の力が凝縮された宝珠', slot: SLOT.ACCESSORY, rarity: RARITY.EPIC, stats: { ATK: 0, DEF: 10, HP: 100, MP: 30, critRate: 0, critDmg: 0 }, element: ELEMENT.LIGHT, set: null },
        { id: 'ac014', name: '全知の瞳', description: '全てを見通す伝説の宝玉', slot: SLOT.ACCESSORY, rarity: RARITY.LEGENDARY, stats: { ATK: 20, DEF: 15, HP: 80, MP: 40, critRate: 10, critDmg: 25 }, element: ELEMENT.LIGHT, set: null },
        { id: 'ac015', name: '破滅の指輪', description: '圧倒的な力を与える代わりに命を蝕む指輪', slot: SLOT.ACCESSORY, rarity: RARITY.LEGENDARY, stats: { ATK: 30, DEF: 0, HP: -50, MP: 20, critRate: 15, critDmg: 40 }, element: ELEMENT.DARK, set: null }
    ];

    var consumables = [
        { id: 'c001', name: 'HPポーション', description: 'HPを30%回復する', type: 'consumable', subtype: 'potion', rarity: RARITY.COMMON, effect: { type: 'heal', target: 'hp', value: 0.3, isPercent: true }, stackMax: 5, buyPrice: 50 },
        { id: 'c002', name: 'MPポーション', description: 'MPを50%回復する', type: 'consumable', subtype: 'potion', rarity: RARITY.COMMON, effect: { type: 'heal', target: 'mp', value: 0.5, isPercent: true }, stackMax: 5, buyPrice: 80 },
        { id: 'c003', name: '火炎の巻物', description: '敵全体に火属性ダメージを与える', type: 'consumable', subtype: 'scroll', rarity: RARITY.UNCOMMON, effect: { type: 'damage', target: 'allEnemies', value: 50, element: 'fire' }, stackMax: 5, buyPrice: 150 },
        { id: 'c004', name: '解毒薬', description: '状態異常を一つ回復する', type: 'consumable', subtype: 'potion', rarity: RARITY.COMMON, effect: { type: 'cure', target: 'self', value: 1 }, stackMax: 5, buyPrice: 40 },
        { id: 'c005', name: '干し肉', description: 'ダンジョン探索中にHPを徐々に回復する', type: 'consumable', subtype: 'food', rarity: RARITY.COMMON, effect: { type: 'regen', target: 'hp', value: 5, duration: 10 }, stackMax: 5, buyPrice: 30 },
        { id: 'c006', name: '雷撃の巻物', description: '敵一体に大きな雷属性ダメージを与える', type: 'consumable', subtype: 'scroll', rarity: RARITY.UNCOMMON, effect: { type: 'damage', target: 'single', value: 80, element: 'lightning' }, stackMax: 5, buyPrice: 120 },
        { id: 'c007', name: '氷結の巻物', description: '敵全体に氷属性ダメージを与え速度を下げる', type: 'consumable', subtype: 'scroll', rarity: RARITY.RARE, effect: { type: 'damage', target: 'allEnemies', value: 60, element: 'water', debuff: 'slow' }, stackMax: 5, buyPrice: 200 },
        { id: 'c008', name: '高級干し肉', description: 'HPとMPを少しずつ回復する', type: 'consumable', subtype: 'food', rarity: RARITY.UNCOMMON, effect: { type: 'regen', target: 'both', value: 8, duration: 10 }, stackMax: 5, buyPrice: 80 },
        { id: 'c009', name: 'エリクサー', description: 'HPとMPを完全に回復する', type: 'consumable', subtype: 'potion', rarity: RARITY.RARE, effect: { type: 'heal', target: 'both', value: 1.0, isPercent: true }, stackMax: 5, buyPrice: 500 },
        { id: 'c010', name: '宴会料理', description: '次の戦闘中、全ステータスが10%上昇する', type: 'consumable', subtype: 'food', rarity: RARITY.RARE, effect: { type: 'buff', target: 'self', value: 0.1, duration: 1 }, stackMax: 5, buyPrice: 300 }
    ];

    var sets = {
        forest: {
            name: '森精シリーズ',
            description: '森の精霊の力を宿した装備セット',
            pieces: ['w019', 'a009', 'ac010'],
            bonuses: [
                { count: 2, description: '地属性ダメージ+15%', effect: { type: 'elementDmg', element: 'earth', value: 0.15 } },
                { count: 3, description: '地属性ダメージ+30%、HP自動回復', effect: { type: 'elementDmg', element: 'earth', value: 0.30, extra: { type: 'regen', value: 2 } } }
            ]
        },
        dragon: {
            name: '竜殺しシリーズ',
            description: '古竜を討伐した証の装備セット',
            pieces: ['w020', 'a010', 'ac011'],
            bonuses: [
                { count: 2, description: '全ステータス+10%', effect: { type: 'allStats', value: 0.10 } },
                { count: 3, description: '全ステータス+20%、攻撃時に追加火炎ダメージ', effect: { type: 'allStats', value: 0.20, extra: { type: 'bonusDmg', element: 'fire', value: 15 } } }
            ]
        },
        shadow: {
            name: '影シリーズ',
            description: '闇に潜む暗殺者の装備セット',
            pieces: ['w021', 'a011', 'ac012'],
            bonuses: [
                { count: 2, description: 'ライフスティール5%', effect: { type: 'lifesteal', value: 0.05 } },
                { count: 3, description: 'ライフスティール10%、クリティカル率+10%', effect: { type: 'lifesteal', value: 0.10, extra: { type: 'critRate', value: 10 } } }
            ]
        }
    };

    Game.Data.Items = {
        RARITY: RARITY,
        SLOT: SLOT,
        ELEMENT: ELEMENT,
        weapons: weapons,
        armors: armors,
        accessories: accessories,
        consumables: consumables,
        sets: sets,
        getAllEquipment: function() {
            return weapons.concat(armors).concat(accessories);
        },
        getByRarity: function(rarity) {
            return this.getAllEquipment().filter(function(item) { return item.rarity === rarity; });
        },
        getById: function(id) {
            var all = this.getAllEquipment().concat(consumables);
            for (var i = 0; i < all.length; i++) {
                if (all[i].id === id) return all[i];
            }
            return null;
        },
        getBySlot: function(slot) {
            return this.getAllEquipment().filter(function(item) { return item.slot === slot; });
        },
        getSetPieces: function(setId) {
            var s = sets[setId];
            if (!s) return [];
            return s.pieces.map(function(pid) { return Game.Data.Items.getById(pid); });
        },
        getConsumablesBySubtype: function(subtype) {
            return consumables.filter(function(item) { return item.subtype === subtype; });
        }
    };

})();
