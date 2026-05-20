/**
 * @fileoverview Achievement definitions for Infinity Dungeon.
 * 30+ achievements across 4 categories.
 * All text in Japanese.
 */
'use strict';

window.Game = window.Game || {};
window.Game.Data = window.Game.Data || {};

(function() {

    var CATEGORY = { COMBAT: 'combat', EXPLORATION: 'exploration', COLLECTION: 'collection', MASTERY: 'mastery' };

    var achievements = [
        // Combat achievements
        { id: 'ach_combat_01', name: '初めての勝利', description: '初めて敵を倒した', category: CATEGORY.COMBAT, condition: { type: 'kills', value: 1 }, reward: { type: 'gold', value: 50 } },
        { id: 'ach_combat_02', name: '戦士の目覚め', description: '敵を10体倒した', category: CATEGORY.COMBAT, condition: { type: 'kills', value: 10 }, reward: { type: 'gold', value: 100 } },
        { id: 'ach_combat_03', name: '百戦錬磨', description: '敵を100体倒した', category: CATEGORY.COMBAT, condition: { type: 'kills', value: 100 }, reward: { type: 'gold', value: 500 } },
        { id: 'ach_combat_04', name: '殲滅者', description: '敵を500体倒した', category: CATEGORY.COMBAT, condition: { type: 'kills', value: 500 }, reward: { type: 'stat', stat: 'ATK', value: 5 } },
        { id: 'ach_combat_05', name: '死神', description: '敵を1000体倒した', category: CATEGORY.COMBAT, condition: { type: 'kills', value: 1000 }, reward: { type: 'stat', stat: 'ATK', value: 10 } },
        { id: 'ach_combat_06', name: 'コンボマスター', description: '10連鎖を達成した', category: CATEGORY.COMBAT, condition: { type: 'maxCombo', value: 10 }, reward: { type: 'gold', value: 300 } },
        { id: 'ach_combat_07', name: '連鎖の極み', description: '20連鎖を達成した', category: CATEGORY.COMBAT, condition: { type: 'maxCombo', value: 20 }, reward: { type: 'stat', stat: 'MP', value: 10 } },
        { id: 'ach_combat_08', name: 'ボスハンター', description: '初めてボスを倒した', category: CATEGORY.COMBAT, condition: { type: 'bossKills', value: 1 }, reward: { type: 'gold', value: 200 } },
        { id: 'ach_combat_09', name: '竜殺し', description: 'ボスを5体倒した', category: CATEGORY.COMBAT, condition: { type: 'bossKills', value: 5 }, reward: { type: 'gold', value: 1000 } },
        { id: 'ach_combat_10', name: '無傷の勝利', description: 'ダメージを受けずに戦闘に勝利した', category: CATEGORY.COMBAT, condition: { type: 'noDamageClear', value: 1 }, reward: { type: 'gold', value: 200 } },

        // Exploration achievements
        { id: 'ach_explore_01', name: '冒険の始まり', description: '初めてダンジョンに入った', category: CATEGORY.EXPLORATION, condition: { type: 'totalRuns', value: 1 }, reward: { type: 'gold', value: 50 } },
        { id: 'ach_explore_02', name: '洞窟踏破', description: '5階に到達した', category: CATEGORY.EXPLORATION, condition: { type: 'highestFloor', value: 5 }, reward: { type: 'gold', value: 200 } },
        { id: 'ach_explore_03', name: '森林踏破', description: '10階に到達した', category: CATEGORY.EXPLORATION, condition: { type: 'highestFloor', value: 10 }, reward: { type: 'gold', value: 500 } },
        { id: 'ach_explore_04', name: '城塞踏破', description: '15階に到達した', category: CATEGORY.EXPLORATION, condition: { type: 'highestFloor', value: 15 }, reward: { type: 'gold', value: 1000 } },
        { id: 'ach_explore_05', name: '火山踏破', description: '20階に到達した', category: CATEGORY.EXPLORATION, condition: { type: 'highestFloor', value: 20 }, reward: { type: 'stat', stat: 'HP', value: 20 } },
        { id: 'ach_explore_06', name: '深淵到達', description: '25階に到達した', category: CATEGORY.EXPLORATION, condition: { type: 'highestFloor', value: 25 }, reward: { type: 'stat', stat: 'HP', value: 50 } },
        { id: 'ach_explore_07', name: '探索者', description: '合計50部屋を探索した', category: CATEGORY.EXPLORATION, condition: { type: 'totalRoomsExplored', value: 50 }, reward: { type: 'gold', value: 150 } },
        { id: 'ach_explore_08', name: '大探検家', description: '合計200部屋を探索した', category: CATEGORY.EXPLORATION, condition: { type: 'totalRoomsExplored', value: 200 }, reward: { type: 'gold', value: 500 } },
        { id: 'ach_explore_09', name: '不屈の挑戦者', description: '10回ダンジョンに挑戦した', category: CATEGORY.EXPLORATION, condition: { type: 'totalRuns', value: 10 }, reward: { type: 'gold', value: 300 } },
        { id: 'ach_explore_10', name: '永遠の探究者', description: '50回ダンジョンに挑戦した', category: CATEGORY.EXPLORATION, condition: { type: 'totalRuns', value: 50 }, reward: { type: 'stat', stat: 'DEF', value: 10 } },

        // Collection achievements
        { id: 'ach_collect_01', name: '初めての装備', description: '装備品を1つ入手した', category: CATEGORY.COLLECTION, condition: { type: 'totalItemsFound', value: 1 }, reward: { type: 'gold', value: 50 } },
        { id: 'ach_collect_02', name: 'コレクター', description: '装備品を20個入手した', category: CATEGORY.COLLECTION, condition: { type: 'totalItemsFound', value: 20 }, reward: { type: 'gold', value: 200 } },
        { id: 'ach_collect_03', name: '財宝収集家', description: '装備品を50個入手した', category: CATEGORY.COLLECTION, condition: { type: 'totalItemsFound', value: 50 }, reward: { type: 'gold', value: 500 } },
        { id: 'ach_collect_04', name: 'レアハンター', description: 'レア以上の装備を10個入手した', category: CATEGORY.COLLECTION, condition: { type: 'rareItemsFound', value: 10 }, reward: { type: 'gold', value: 400 } },
        { id: 'ach_collect_05', name: 'エピックコレクター', description: 'エピック以上の装備を5個入手した', category: CATEGORY.COLLECTION, condition: { type: 'epicItemsFound', value: 5 }, reward: { type: 'gold', value: 800 } },
        { id: 'ach_collect_06', name: '伝説の発見者', description: 'レジェンダリー装備を入手した', category: CATEGORY.COLLECTION, condition: { type: 'legendaryItemsFound', value: 1 }, reward: { type: 'gold', value: 2000 } },
        { id: 'ach_collect_07', name: 'セット完成', description: 'セット装備を完成させた', category: CATEGORY.COLLECTION, condition: { type: 'setsCompleted', value: 1 }, reward: { type: 'stat', stat: 'ATK', value: 5 } },
        { id: 'ach_collect_08', name: '金持ち', description: '合計10000ゴールドを獲得した', category: CATEGORY.COLLECTION, condition: { type: 'totalGoldEarned', value: 10000 }, reward: { type: 'gold', value: 1000 } },

        // Mastery achievements
        { id: 'ach_mastery_01', name: 'レベル10', description: 'レベル10に到達した', category: CATEGORY.MASTERY, condition: { type: 'level', value: 10 }, reward: { type: 'gold', value: 200 } },
        { id: 'ach_mastery_02', name: 'レベル20', description: 'レベル20に到達した', category: CATEGORY.MASTERY, condition: { type: 'level', value: 20 }, reward: { type: 'stat', stat: 'HP', value: 30 } },
        { id: 'ach_mastery_03', name: 'スキルマスター', description: 'スキルツリーの1つのブランチを全て解放した', category: CATEGORY.MASTERY, condition: { type: 'branchCompleted', value: 1 }, reward: { type: 'gold', value: 500 } },
        { id: 'ach_mastery_04', name: '全スキル解放', description: '全てのスキルを解放した', category: CATEGORY.MASTERY, condition: { type: 'allSkillsUnlocked', value: 1 }, reward: { type: 'stat', stat: 'MP', value: 20 } },
        { id: 'ach_mastery_05', name: '鍛冶屋マスター', description: '鍛冶屋を最大レベルにした', category: CATEGORY.MASTERY, condition: { type: 'upgradeMax', upgrade: 'blacksmith' }, reward: { type: 'gold', value: 1000 } },
        { id: 'ach_mastery_06', name: '全クラス解放', description: '全てのクラスを解放した', category: CATEGORY.MASTERY, condition: { type: 'allClassesUnlocked', value: 1 }, reward: { type: 'stat', stat: 'ATK', value: 10 } },
        { id: 'ach_mastery_07', name: '施設王', description: '全ての施設を最大レベルにした', category: CATEGORY.MASTERY, condition: { type: 'allUpgradesMax', value: 1 }, reward: { type: 'title', title: '施設王' } },
        { id: 'ach_mastery_08', name: '完全制覇', description: '全ての実績を達成した', category: CATEGORY.MASTERY, condition: { type: 'allAchievements', value: 1 }, reward: { type: 'title', title: '無限の覇者' } }
    ];

    Game.Data.Achievements = {
        CATEGORY: CATEGORY,
        list: achievements,
        getById: function(id) {
            for (var i = 0; i < achievements.length; i++) {
                if (achievements[i].id === id) return achievements[i];
            }
            return null;
        },
        getByCategory: function(category) {
            return achievements.filter(function(a) { return a.category === category; });
        },
        getAll: function() {
            return achievements.slice();
        },
        getCount: function() {
            return achievements.length;
        }
    };

})();
