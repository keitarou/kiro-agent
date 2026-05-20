/**
 * @fileoverview Skill tree data for all 4 classes.
 * 4 classes x 3 branches x 5 nodes = 60 total skills.
 * All text in Japanese.
 */
'use strict';

window.Game = window.Game || {};
window.Game.Data = window.Game.Data || {};

(function() {

    var BRANCH = { OFFENSE: 'offense', DEFENSE: 'defense', UTILITY: 'utility' };
    var TYPE = { PASSIVE: 'passive', ACTIVE: 'active' };

    var warriorSkills = [
        // Offense branch
        { id: 'war_off_1', name: '力の覚醒', description: '攻撃力が10%上昇する', branch: BRANCH.OFFENSE, position: 1, type: TYPE.PASSIVE, effect: { stat: 'ATK', value: 0.10, isPercent: true }, mpCost: 0, prerequisite: null, classId: 'warrior' },
        { id: 'war_off_2', name: '渾身の一撃', description: '敵一体に攻撃力の150%のダメージを与える', branch: BRANCH.OFFENSE, position: 2, type: TYPE.ACTIVE, effect: { type: 'damage', multiplier: 1.5, target: 'single' }, mpCost: 12, prerequisite: 'war_off_1', classId: 'warrior' },
        { id: 'war_off_3', name: '筋力増強', description: '攻撃力がさらに15%上昇する', branch: BRANCH.OFFENSE, position: 3, type: TYPE.PASSIVE, effect: { stat: 'ATK', value: 0.15, isPercent: true }, mpCost: 0, prerequisite: 'war_off_2', classId: 'warrior' },
        { id: 'war_off_4', name: '旋風斬', description: '敵全体に攻撃力の80%のダメージを与える', branch: BRANCH.OFFENSE, position: 4, type: TYPE.ACTIVE, effect: { type: 'damage', multiplier: 0.8, target: 'all' }, mpCost: 20, prerequisite: 'war_off_3', classId: 'warrior' },
        { id: 'war_off_5', name: '武神の極意', description: '攻撃力+25%、クリティカル率+5%', branch: BRANCH.OFFENSE, position: 5, type: TYPE.PASSIVE, effect: { stat: 'ATK', value: 0.25, isPercent: true, bonus: { stat: 'critRate', value: 5 } }, mpCost: 0, prerequisite: 'war_off_4', classId: 'warrior' },
        // Defense branch
        { id: 'war_def_1', name: '鉄壁', description: '防御力が10%上昇する', branch: BRANCH.DEFENSE, position: 1, type: TYPE.PASSIVE, effect: { stat: 'DEF', value: 0.10, isPercent: true }, mpCost: 0, prerequisite: null, classId: 'warrior' },
        { id: 'war_def_2', name: 'シールドバッシュ', description: '敵を1ターンスタンさせる', branch: BRANCH.DEFENSE, position: 2, type: TYPE.ACTIVE, effect: { type: 'stun', duration: 1, target: 'single' }, mpCost: 15, prerequisite: 'war_def_1', classId: 'warrior' },
        { id: 'war_def_3', name: '体力増強', description: 'HP上限が20%上昇する', branch: BRANCH.DEFENSE, position: 3, type: TYPE.PASSIVE, effect: { stat: 'HP', value: 0.20, isPercent: true }, mpCost: 0, prerequisite: 'war_def_2', classId: 'warrior' },
        { id: 'war_def_4', name: '挑発', description: '3ターンの間、敵の攻撃を全て自分に引き付ける', branch: BRANCH.DEFENSE, position: 4, type: TYPE.ACTIVE, effect: { type: 'taunt', duration: 3 }, mpCost: 18, prerequisite: 'war_def_3', classId: 'warrior' },
        { id: 'war_def_5', name: '不屈の精神', description: '致死ダメージを受けた時HP1で耐える(1回/戦闘)', branch: BRANCH.DEFENSE, position: 5, type: TYPE.PASSIVE, effect: { type: 'endure', uses: 1 }, mpCost: 0, prerequisite: 'war_def_4', classId: 'warrior' },
        // Utility branch
        { id: 'war_utl_1', name: '威圧', description: '戦闘開始時、敵の攻撃力を5%下げる', branch: BRANCH.UTILITY, position: 1, type: TYPE.PASSIVE, effect: { type: 'debuff', stat: 'ATK', value: 0.05, target: 'allEnemies' }, mpCost: 0, prerequisite: null, classId: 'warrior' },
        { id: 'war_utl_2', name: '戦場の雄叫び', description: '3ターンの間、攻撃力を20%上昇させる', branch: BRANCH.UTILITY, position: 2, type: TYPE.ACTIVE, effect: { type: 'buff', stat: 'ATK', value: 0.20, duration: 3 }, mpCost: 14, prerequisite: 'war_utl_1', classId: 'warrior' },
        { id: 'war_utl_3', name: '金属嗅覚', description: '宝箱の中身のレア度が上がりやすくなる', branch: BRANCH.UTILITY, position: 3, type: TYPE.PASSIVE, effect: { type: 'lootBonus', value: 0.10 }, mpCost: 0, prerequisite: 'war_utl_2', classId: 'warrior' },
        { id: 'war_utl_4', name: '反撃態勢', description: '被ダメージ時、30%の確率で反撃する', branch: BRANCH.UTILITY, position: 4, type: TYPE.PASSIVE, effect: { type: 'counter', chance: 0.30 }, mpCost: 0, prerequisite: 'war_utl_3', classId: 'warrior' },
        { id: 'war_utl_5', name: '覇王の気迫', description: '全ステータス+10%、ゴールド獲得+20%', branch: BRANCH.UTILITY, position: 5, type: TYPE.PASSIVE, effect: { type: 'allStats', value: 0.10, bonus: { type: 'goldBonus', value: 0.20 } }, mpCost: 0, prerequisite: 'war_utl_4', classId: 'warrior' }
    ];

    var mageSkills = [
        // Offense branch
        { id: 'mag_off_1', name: '魔力集中', description: '魔法攻撃力が10%上昇する', branch: BRANCH.OFFENSE, position: 1, type: TYPE.PASSIVE, effect: { stat: 'ATK', value: 0.10, isPercent: true }, mpCost: 0, prerequisite: null, classId: 'mage' },
        { id: 'mag_off_2', name: 'ファイアボール', description: '敵一体に攻撃力の140%の火属性ダメージ', branch: BRANCH.OFFENSE, position: 2, type: TYPE.ACTIVE, effect: { type: 'damage', multiplier: 1.4, target: 'single', element: 'fire' }, mpCost: 15, prerequisite: 'mag_off_1', classId: 'mage' },
        { id: 'mag_off_3', name: '属性熟練', description: '属性ダメージが15%上昇する', branch: BRANCH.OFFENSE, position: 3, type: TYPE.PASSIVE, effect: { type: 'elementDmg', value: 0.15 }, mpCost: 0, prerequisite: 'mag_off_2', classId: 'mage' },
        { id: 'mag_off_4', name: 'メテオ', description: '敵全体に攻撃力の120%の火属性ダメージ', branch: BRANCH.OFFENSE, position: 4, type: TYPE.ACTIVE, effect: { type: 'damage', multiplier: 1.2, target: 'all', element: 'fire' }, mpCost: 25, prerequisite: 'mag_off_3', classId: 'mage' },
        { id: 'mag_off_5', name: '魔導の極致', description: '魔法攻撃+30%、MP消費-10%', branch: BRANCH.OFFENSE, position: 5, type: TYPE.PASSIVE, effect: { stat: 'ATK', value: 0.30, isPercent: true, bonus: { type: 'mpReduction', value: 0.10 } }, mpCost: 0, prerequisite: 'mag_off_4', classId: 'mage' },
        // Defense branch
        { id: 'mag_def_1', name: 'マナシールド', description: 'ダメージの10%をMPで肩代わりする', branch: BRANCH.DEFENSE, position: 1, type: TYPE.PASSIVE, effect: { type: 'manaShield', value: 0.10 }, mpCost: 0, prerequisite: null, classId: 'mage' },
        { id: 'mag_def_2', name: 'アイスウォール', description: '3ターンの間、被ダメージを20%軽減する', branch: BRANCH.DEFENSE, position: 2, type: TYPE.ACTIVE, effect: { type: 'shield', reduction: 0.20, duration: 3 }, mpCost: 18, prerequisite: 'mag_def_1', classId: 'mage' },
        { id: 'mag_def_3', name: '魔力の泉', description: 'MP上限が25%上昇する', branch: BRANCH.DEFENSE, position: 3, type: TYPE.PASSIVE, effect: { stat: 'MP', value: 0.25, isPercent: true }, mpCost: 0, prerequisite: 'mag_def_2', classId: 'mage' },
        { id: 'mag_def_4', name: '時間停止', description: '敵全体を1ターンスタンさせる', branch: BRANCH.DEFENSE, position: 4, type: TYPE.ACTIVE, effect: { type: 'stun', duration: 1, target: 'all' }, mpCost: 30, prerequisite: 'mag_def_3', classId: 'mage' },
        { id: 'mag_def_5', name: '魔力還元', description: 'マッチ時にMP回復量が50%上昇する', branch: BRANCH.DEFENSE, position: 5, type: TYPE.PASSIVE, effect: { type: 'mpRegen', value: 0.50 }, mpCost: 0, prerequisite: 'mag_def_4', classId: 'mage' },
        // Utility branch
        { id: 'mag_utl_1', name: '知識の光', description: '獲得経験値が10%上昇する', branch: BRANCH.UTILITY, position: 1, type: TYPE.PASSIVE, effect: { type: 'xpBonus', value: 0.10 }, mpCost: 0, prerequisite: null, classId: 'mage' },
        { id: 'mag_utl_2', name: 'テレポート', description: '探索済みの部屋に瞬間移動する', branch: BRANCH.UTILITY, position: 2, type: TYPE.ACTIVE, effect: { type: 'teleport' }, mpCost: 10, prerequisite: 'mag_utl_1', classId: 'mage' },
        { id: 'mag_utl_3', name: '鑑定眼', description: '未鑑定アイテムの詳細が見えるようになる', branch: BRANCH.UTILITY, position: 3, type: TYPE.PASSIVE, effect: { type: 'identify' }, mpCost: 0, prerequisite: 'mag_utl_2', classId: 'mage' },
        { id: 'mag_utl_4', name: '属性変換', description: '次の攻撃の属性を変更する', branch: BRANCH.UTILITY, position: 4, type: TYPE.ACTIVE, effect: { type: 'elementShift' }, mpCost: 8, prerequisite: 'mag_utl_3', classId: 'mage' },
        { id: 'mag_utl_5', name: '叡智の結晶', description: '全ステータス+8%、属性ダメージ+20%', branch: BRANCH.UTILITY, position: 5, type: TYPE.PASSIVE, effect: { type: 'allStats', value: 0.08, bonus: { type: 'elementDmg', value: 0.20 } }, mpCost: 0, prerequisite: 'mag_utl_4', classId: 'mage' }
    ];

    var rogueSkills = [
        // Offense branch
        { id: 'rog_off_1', name: '急所狙い', description: 'クリティカル率が5%上昇する', branch: BRANCH.OFFENSE, position: 1, type: TYPE.PASSIVE, effect: { stat: 'critRate', value: 5 }, mpCost: 0, prerequisite: null, classId: 'rogue' },
        { id: 'rog_off_2', name: 'バックスタブ', description: '敵一体に攻撃力の200%のダメージ(クリ率+20%)', branch: BRANCH.OFFENSE, position: 2, type: TYPE.ACTIVE, effect: { type: 'damage', multiplier: 2.0, target: 'single', critBonus: 20 }, mpCost: 16, prerequisite: 'rog_off_1', classId: 'rogue' },
        { id: 'rog_off_3', name: '致命打強化', description: 'クリティカルダメージが25%上昇する', branch: BRANCH.OFFENSE, position: 3, type: TYPE.PASSIVE, effect: { stat: 'critDmg', value: 25 }, mpCost: 0, prerequisite: 'rog_off_2', classId: 'rogue' },
        { id: 'rog_off_4', name: 'アサシネイト', description: '敵一体に攻撃力の300%のダメージ', branch: BRANCH.OFFENSE, position: 4, type: TYPE.ACTIVE, effect: { type: 'damage', multiplier: 3.0, target: 'single' }, mpCost: 20, prerequisite: 'rog_off_3', classId: 'rogue' },
        { id: 'rog_off_5', name: '暗殺者の極意', description: 'クリ率+10%、クリダメ+30%', branch: BRANCH.OFFENSE, position: 5, type: TYPE.PASSIVE, effect: { stat: 'critRate', value: 10, bonus: { stat: 'critDmg', value: 30 } }, mpCost: 0, prerequisite: 'rog_off_4', classId: 'rogue' },
        // Defense branch
        { id: 'rog_def_1', name: '回避本能', description: '被ダメージを5%軽減する', branch: BRANCH.DEFENSE, position: 1, type: TYPE.PASSIVE, effect: { type: 'dodge', value: 0.05 }, mpCost: 0, prerequisite: null, classId: 'rogue' },
        { id: 'rog_def_2', name: '煙幕', description: '2ターンの間、被ダメージを30%軽減する', branch: BRANCH.DEFENSE, position: 2, type: TYPE.ACTIVE, effect: { type: 'shield', reduction: 0.30, duration: 2 }, mpCost: 14, prerequisite: 'rog_def_1', classId: 'rogue' },
        { id: 'rog_def_3', name: '身軽さ', description: '素早さに基づく回避率が10%上昇する', branch: BRANCH.DEFENSE, position: 3, type: TYPE.PASSIVE, effect: { type: 'dodge', value: 0.10 }, mpCost: 0, prerequisite: 'rog_def_2', classId: 'rogue' },
        { id: 'rog_def_4', name: '分身', description: '次の攻撃を完全に回避する', branch: BRANCH.DEFENSE, position: 4, type: TYPE.ACTIVE, effect: { type: 'perfectDodge', uses: 1 }, mpCost: 18, prerequisite: 'rog_def_3', classId: 'rogue' },
        { id: 'rog_def_5', name: '影潜み', description: 'HP50%以下で攻撃力+30%、被ダメージ-15%', branch: BRANCH.DEFENSE, position: 5, type: TYPE.PASSIVE, effect: { type: 'lowHpBonus', hpThreshold: 0.5, atkBonus: 0.30, defBonus: 0.15 }, mpCost: 0, prerequisite: 'rog_def_4', classId: 'rogue' },
        // Utility branch
        { id: 'rog_utl_1', name: '盗みの技術', description: 'ゴールド獲得が15%上昇する', branch: BRANCH.UTILITY, position: 1, type: TYPE.PASSIVE, effect: { type: 'goldBonus', value: 0.15 }, mpCost: 0, prerequisite: null, classId: 'rogue' },
        { id: 'rog_utl_2', name: 'トレジャーハント', description: 'ドロップ率が10%上昇する', branch: BRANCH.UTILITY, position: 2, type: TYPE.PASSIVE, effect: { type: 'lootBonus', value: 0.10 }, mpCost: 0, prerequisite: 'rog_utl_1', classId: 'rogue' },
        { id: 'rog_utl_3', name: '罠感知', description: 'トラップ部屋のダメージを50%軽減する', branch: BRANCH.UTILITY, position: 3, type: TYPE.PASSIVE, effect: { type: 'trapReduction', value: 0.50 }, mpCost: 0, prerequisite: 'rog_utl_2', classId: 'rogue' },
        { id: 'rog_utl_4', name: '毒塗り', description: '攻撃時、30%の確率で毒を付与する', branch: BRANCH.UTILITY, position: 4, type: TYPE.ACTIVE, effect: { type: 'poison', chance: 0.30, damage: 5, duration: 3 }, mpCost: 10, prerequisite: 'rog_utl_3', classId: 'rogue' },
        { id: 'rog_utl_5', name: '盗賊王の威光', description: 'ゴールド+30%、レアドロップ+15%、罠無効', branch: BRANCH.UTILITY, position: 5, type: TYPE.PASSIVE, effect: { type: 'goldBonus', value: 0.30, bonus: { type: 'lootBonus', value: 0.15, extra: { type: 'trapImmune' } } }, mpCost: 0, prerequisite: 'rog_utl_4', classId: 'rogue' }
    ];

    var healerSkills = [
        // Offense branch
        { id: 'hel_off_1', name: '聖なる光', description: '光属性攻撃力が10%上昇する', branch: BRANCH.OFFENSE, position: 1, type: TYPE.PASSIVE, effect: { type: 'elementDmg', element: 'light', value: 0.10 }, mpCost: 0, prerequisite: null, classId: 'healer' },
        { id: 'hel_off_2', name: 'ホーリーレイ', description: '敵一体に攻撃力の130%の光属性ダメージ', branch: BRANCH.OFFENSE, position: 2, type: TYPE.ACTIVE, effect: { type: 'damage', multiplier: 1.3, target: 'single', element: 'light' }, mpCost: 14, prerequisite: 'hel_off_1', classId: 'healer' },
        { id: 'hel_off_3', name: '聖属性強化', description: '光属性ダメージがさらに20%上昇する', branch: BRANCH.OFFENSE, position: 3, type: TYPE.PASSIVE, effect: { type: 'elementDmg', element: 'light', value: 0.20 }, mpCost: 0, prerequisite: 'hel_off_2', classId: 'healer' },
        { id: 'hel_off_4', name: 'ジャッジメント', description: '敵全体に攻撃力の100%の光属性ダメージ', branch: BRANCH.OFFENSE, position: 4, type: TYPE.ACTIVE, effect: { type: 'damage', multiplier: 1.0, target: 'all', element: 'light' }, mpCost: 22, prerequisite: 'hel_off_3', classId: 'healer' },
        { id: 'hel_off_5', name: '神罰', description: '光属性+35%、闇属性の敵への追加ダメージ+50%', branch: BRANCH.OFFENSE, position: 5, type: TYPE.PASSIVE, effect: { type: 'elementDmg', element: 'light', value: 0.35, bonus: { type: 'slayer', element: 'dark', value: 0.50 } }, mpCost: 0, prerequisite: 'hel_off_4', classId: 'healer' },
        // Defense branch
        { id: 'hel_def_1', name: '癒しの手', description: '回復効果が15%上昇する', branch: BRANCH.DEFENSE, position: 1, type: TYPE.PASSIVE, effect: { type: 'healBonus', value: 0.15 }, mpCost: 0, prerequisite: null, classId: 'healer' },
        { id: 'hel_def_2', name: 'ヒール', description: 'HPを最大HPの30%回復する', branch: BRANCH.DEFENSE, position: 2, type: TYPE.ACTIVE, effect: { type: 'heal', value: 0.30, isPercent: true }, mpCost: 20, prerequisite: 'hel_def_1', classId: 'healer' },
        { id: 'hel_def_3', name: '聖なる守り', description: '防御力が15%上昇する', branch: BRANCH.DEFENSE, position: 3, type: TYPE.PASSIVE, effect: { stat: 'DEF', value: 0.15, isPercent: true }, mpCost: 0, prerequisite: 'hel_def_2', classId: 'healer' },
        { id: 'hel_def_4', name: 'リジェネ', description: '5ターンの間、毎ターンHP5%回復する', branch: BRANCH.DEFENSE, position: 4, type: TYPE.ACTIVE, effect: { type: 'regen', value: 0.05, duration: 5 }, mpCost: 16, prerequisite: 'hel_def_3', classId: 'healer' },
        { id: 'hel_def_5', name: '復活の祈り', description: '戦闘不能時、HP50%で復活する(1回/戦闘)', branch: BRANCH.DEFENSE, position: 5, type: TYPE.PASSIVE, effect: { type: 'revive', hpPercent: 0.50, uses: 1 }, mpCost: 0, prerequisite: 'hel_def_4', classId: 'healer' },
        // Utility branch
        { id: 'hel_utl_1', name: '祝福', description: 'パーティ全体の経験値獲得が10%上昇する', branch: BRANCH.UTILITY, position: 1, type: TYPE.PASSIVE, effect: { type: 'xpBonus', value: 0.10 }, mpCost: 0, prerequisite: null, classId: 'healer' },
        { id: 'hel_utl_2', name: '浄化', description: '全ての状態異常を回復する', branch: BRANCH.UTILITY, position: 2, type: TYPE.ACTIVE, effect: { type: 'cure', target: 'all' }, mpCost: 12, prerequisite: 'hel_utl_1', classId: 'healer' },
        { id: 'hel_utl_3', name: '祈りの力', description: 'MP自動回復が毎ターン3増加する', branch: BRANCH.UTILITY, position: 3, type: TYPE.PASSIVE, effect: { type: 'mpRegen', value: 3 }, mpCost: 0, prerequisite: 'hel_utl_2', classId: 'healer' },
        { id: 'hel_utl_4', name: '聖域', description: '3ターンの間、状態異常を無効化する', branch: BRANCH.UTILITY, position: 4, type: TYPE.ACTIVE, effect: { type: 'immunity', duration: 3 }, mpCost: 20, prerequisite: 'hel_utl_3', classId: 'healer' },
        { id: 'hel_utl_5', name: '大司教の恩寵', description: '回復+30%、MP消費-15%、復活CD短縮', branch: BRANCH.UTILITY, position: 5, type: TYPE.PASSIVE, effect: { type: 'healBonus', value: 0.30, bonus: { type: 'mpReduction', value: 0.15 } }, mpCost: 0, prerequisite: 'hel_utl_4', classId: 'healer' }
    ];

    Game.Data.Skills = {
        BRANCH: BRANCH,
        TYPE: TYPE,
        warrior: warriorSkills,
        mage: mageSkills,
        rogue: rogueSkills,
        healer: healerSkills,
        getAllForClass: function(classId) {
            switch (classId) {
                case 'warrior': return warriorSkills;
                case 'mage': return mageSkills;
                case 'rogue': return rogueSkills;
                case 'healer': return healerSkills;
                default: return [];
            }
        },
        getByBranch: function(classId, branch) {
            return this.getAllForClass(classId).filter(function(s) { return s.branch === branch; });
        },
        getById: function(id) {
            var all = warriorSkills.concat(mageSkills).concat(rogueSkills).concat(healerSkills);
            for (var i = 0; i < all.length; i++) {
                if (all[i].id === id) return all[i];
            }
            return null;
        },
        getActiveSkills: function(classId) {
            return this.getAllForClass(classId).filter(function(s) { return s.type === TYPE.ACTIVE; });
        },
        getPassiveSkills: function(classId) {
            return this.getAllForClass(classId).filter(function(s) { return s.type === TYPE.PASSIVE; });
        }
    };

})();
