/**
 * @fileoverview Meta-progression system for Infinity Dungeon.
 * Manages permanent upgrades, character unlocks, daily challenges, and statistics.
 */
'use strict';

window.Game = window.Game || {};
window.Game.Systems = window.Game.Systems || {};

(function() {

    var UPGRADES = {
        blacksmith: {
            id: 'blacksmith',
            name: '鍛冶屋',
            description: '装備のドロップ率が上昇する',
            maxLevel: 5,
            costs: [100, 300, 600, 1000, 2000],
            effects: [
                { level: 1, description: 'レア装備ドロップ率+5%', value: 0.05 },
                { level: 2, description: 'レア装備ドロップ率+10%', value: 0.10 },
                { level: 3, description: 'レア装備ドロップ率+15%、エピック+3%', value: 0.15, epicBonus: 0.03 },
                { level: 4, description: 'レア装備ドロップ率+20%、エピック+5%', value: 0.20, epicBonus: 0.05 },
                { level: 5, description: 'レア装備ドロップ率+30%、エピック+10%', value: 0.30, epicBonus: 0.10 }
            ]
        },
        potionShop: {
            id: 'potionShop',
            name: '薬屋',
            description: 'ダンジョン開始時にポーションを持って入れる',
            maxLevel: 5,
            costs: [50, 150, 400, 800, 1500],
            effects: [
                { level: 1, description: 'HPポーション1個持ってスタート', startItems: [{ id: 'c001', qty: 1 }] },
                { level: 2, description: 'HPポーション2個持ってスタート', startItems: [{ id: 'c001', qty: 2 }] },
                { level: 3, description: 'HP2個、MP1個持ってスタート', startItems: [{ id: 'c001', qty: 2 }, { id: 'c002', qty: 1 }] },
                { level: 4, description: 'HP3個、MP2個持ってスタート', startItems: [{ id: 'c001', qty: 3 }, { id: 'c002', qty: 2 }] },
                { level: 5, description: 'HP3個、MP2個、エリクサー1個', startItems: [{ id: 'c001', qty: 3 }, { id: 'c002', qty: 2 }, { id: 'c009', qty: 1 }] }
            ]
        },
        trainingGround: {
            id: 'trainingGround',
            name: '訓練場',
            description: '基本ステータスにボーナスが付く',
            maxLevel: 5,
            costs: [200, 500, 1000, 2000, 5000],
            effects: [
                { level: 1, description: '全基本ステータス+5%', value: 0.05 },
                { level: 2, description: '全基本ステータス+10%', value: 0.10 },
                { level: 3, description: '全基本ステータス+15%', value: 0.15 },
                { level: 4, description: '全基本ステータス+20%', value: 0.20 },
                { level: 5, description: '全基本ステータス+25%', value: 0.25 }
            ]
        },
        library: {
            id: 'library',
            name: '図書館',
            description: 'レベルアップ時の追加スキルポイント',
            maxLevel: 3,
            costs: [500, 1500, 4000],
            effects: [
                { level: 1, description: 'レベルアップ時スキルポイント+1', value: 1 },
                { level: 2, description: 'レベルアップ時スキルポイント+2', value: 2 },
                { level: 3, description: 'レベルアップ時スキルポイント+3', value: 3 }
            ]
        }
    };

    var CLASS_UNLOCK_CONDITIONS = {
        warrior: { type: 'free', floor: 0 },
        mage: { type: 'floor', floor: 5, description: '5階に到達で解放' },
        rogue: { type: 'floor', floor: 10, description: '10階に到達で解放' },
        healer: { type: 'floor', floor: 15, description: '15階に到達で解放' }
    };

    /**
     * Progression class tracking all permanent player progress.
     */
    function Progression() {
        // Permanent resources
        this.totalGold = 0;
        this.highestFloor = 0;

        // Upgrade levels
        this.upgrades = {
            blacksmith: 0,
            potionShop: 0,
            trainingGround: 0,
            library: 0
        };

        // Unlocked classes
        this.unlockedClasses = { warrior: true, mage: false, rogue: false, healer: false };

        // Statistics
        this.stats = {
            totalRuns: 0,
            totalKills: 0,
            totalBossKills: 0,
            totalGoldEarned: 0,
            totalItemsFound: 0,
            totalRoomsExplored: 0,
            highestCombo: 0,
            rareItemsFound: 0,
            epicItemsFound: 0,
            legendaryItemsFound: 0,
            setsCompleted: 0,
            noDamageClear: 0,
            totalDeaths: 0,
            fastestBossKill: Infinity,
            longestRun: 0
        };

        // Daily challenge
        this.dailyChallenge = {
            lastDate: null,
            completed: false,
            seed: 0
        };

        // Achievement bonuses (permanent stat bonuses from achievements)
        this.achievementBonuses = { HP: 0, MP: 0, ATK: 0, DEF: 0, SPD: 0, critRate: 0, critDmg: 0 };

        // Titles
        this.titles = [];
        this.activeTitle = null;
    }

    /**
     * Add gold to total.
     * @param {number} amount
     */
    Progression.prototype.addGold = function(amount) {
        this.totalGold += amount;
        this.stats.totalGoldEarned += amount;
    };

    /**
     * Spend gold.
     * @param {number} amount
     * @returns {boolean} True if enough gold
     */
    Progression.prototype.spendGold = function(amount) {
        if (this.totalGold < amount) return false;
        this.totalGold -= amount;
        return true;
    };

    /**
     * Update highest floor reached.
     * @param {number} floor
     * @returns {boolean} True if new record
     */
    Progression.prototype.updateHighestFloor = function(floor) {
        if (floor > this.highestFloor) {
            this.highestFloor = floor;
            this._checkClassUnlocks();
            return true;
        }
        return false;
    };

    /**
     * Purchase an upgrade.
     * @param {string} upgradeId - Upgrade to purchase
     * @returns {object} Result { success, message, newLevel }
     */
    Progression.prototype.purchaseUpgrade = function(upgradeId) {
        var upgrade = UPGRADES[upgradeId];
        if (!upgrade) return { success: false, message: '無効なアップグレード' };

        var currentLevel = this.upgrades[upgradeId];
        if (currentLevel >= upgrade.maxLevel) {
            return { success: false, message: '既に最大レベルです' };
        }

        var cost = upgrade.costs[currentLevel];
        if (this.totalGold < cost) {
            return { success: false, message: 'ゴールドが足りません（必要: ' + cost + 'G）' };
        }

        this.totalGold -= cost;
        this.upgrades[upgradeId] = currentLevel + 1;

        return {
            success: true,
            message: upgrade.name + 'をLv' + (currentLevel + 1) + 'に強化した！',
            newLevel: currentLevel + 1
        };
    };

    /**
     * Get upgrade info for display.
     * @param {string} upgradeId
     * @returns {object} Upgrade display info
     */
    Progression.prototype.getUpgradeInfo = function(upgradeId) {
        var upgrade = UPGRADES[upgradeId];
        if (!upgrade) return null;

        var currentLevel = this.upgrades[upgradeId];
        var isMaxed = currentLevel >= upgrade.maxLevel;
        var nextCost = isMaxed ? null : upgrade.costs[currentLevel];
        var currentEffect = currentLevel > 0 ? upgrade.effects[currentLevel - 1] : null;
        var nextEffect = isMaxed ? null : upgrade.effects[currentLevel];

        return {
            id: upgrade.id,
            name: upgrade.name,
            description: upgrade.description,
            currentLevel: currentLevel,
            maxLevel: upgrade.maxLevel,
            isMaxed: isMaxed,
            nextCost: nextCost,
            currentEffect: currentEffect,
            nextEffect: nextEffect,
            canAfford: nextCost ? this.totalGold >= nextCost : false
        };
    };

    /**
     * Get all upgrade info.
     * @returns {Array}
     */
    Progression.prototype.getAllUpgradeInfo = function() {
        var self = this;
        return Object.keys(UPGRADES).map(function(id) {
            return self.getUpgradeInfo(id);
        });
    };

    /**
     * Get starting items from potion shop level.
     * @returns {Array} Items to add to inventory at run start
     */
    Progression.prototype.getStartingItems = function() {
        var level = this.upgrades.potionShop;
        if (level <= 0) return [];
        return UPGRADES.potionShop.effects[level - 1].startItems || [];
    };

    /**
     * Get stat bonus from training ground.
     * @returns {number} Percentage bonus (0.0 - 0.25)
     */
    Progression.prototype.getTrainingBonus = function() {
        var level = this.upgrades.trainingGround;
        if (level <= 0) return 0;
        return UPGRADES.trainingGround.effects[level - 1].value;
    };

    /**
     * Get loot bonus from blacksmith.
     * @returns {object} { rareBonus, epicBonus }
     */
    Progression.prototype.getLootBonus = function() {
        var level = this.upgrades.blacksmith;
        if (level <= 0) return { rareBonus: 0, epicBonus: 0 };
        var effect = UPGRADES.blacksmith.effects[level - 1];
        return { rareBonus: effect.value, epicBonus: effect.epicBonus || 0 };
    };

    /**
     * Get bonus skill points per level from library.
     * @returns {number}
     */
    Progression.prototype.getLibraryBonus = function() {
        var level = this.upgrades.library;
        if (level <= 0) return 0;
        return UPGRADES.library.effects[level - 1].value;
    };

    /**
     * Check if a class is unlocked.
     * @param {string} classId
     * @returns {boolean}
     */
    Progression.prototype.isClassUnlocked = function(classId) {
        return !!this.unlockedClasses[classId];
    };

    /**
     * Get class unlock status.
     * @returns {Array} Class status array
     */
    Progression.prototype.getClassStatus = function() {
        var self = this;
        return Object.keys(CLASS_UNLOCK_CONDITIONS).map(function(classId) {
            var cond = CLASS_UNLOCK_CONDITIONS[classId];
            return {
                classId: classId,
                unlocked: self.unlockedClasses[classId],
                condition: cond,
                progress: cond.type === 'free' ? 1 : Math.min(1, self.highestFloor / cond.floor)
            };
        });
    };

    /**
     * Generate daily challenge seed.
     * @returns {object} { seed, isNew }
     */
    Progression.prototype.getDailyChallenge = function() {
        var today = new Date().toISOString().split('T')[0];

        if (this.dailyChallenge.lastDate !== today) {
            // New day, new challenge
            var dateNum = parseInt(today.replace(/-/g, ''), 10);
            this.dailyChallenge = {
                lastDate: today,
                completed: false,
                seed: dateNum
            };
            return { seed: dateNum, isNew: true, completed: false };
        }

        return { seed: this.dailyChallenge.seed, isNew: false, completed: this.dailyChallenge.completed };
    };

    /**
     * Complete daily challenge.
     * @returns {number} Bonus gold earned
     */
    Progression.prototype.completeDailyChallenge = function() {
        if (this.dailyChallenge.completed) return 0;
        this.dailyChallenge.completed = true;
        var bonus = 500;
        this.addGold(bonus);
        return bonus;
    };

    /**
     * Record a stat.
     * @param {string} statName
     * @param {number} value
     */
    Progression.prototype.recordStat = function(statName, value) {
        if (!this.stats.hasOwnProperty(statName)) return;

        switch (statName) {
            case 'highestCombo':
            case 'highestFloor':
                this.stats[statName] = Math.max(this.stats[statName], value);
                break;
            case 'fastestBossKill':
                this.stats[statName] = Math.min(this.stats[statName], value);
                break;
            case 'longestRun':
                this.stats[statName] = Math.max(this.stats[statName], value);
                break;
            default:
                this.stats[statName] += value;
                break;
        }
    };

    /**
     * Add an achievement bonus.
     * @param {object} reward - Achievement reward
     */
    Progression.prototype.applyAchievementReward = function(reward) {
        if (reward.type === 'gold') {
            this.addGold(reward.value);
        } else if (reward.type === 'stat') {
            if (this.achievementBonuses.hasOwnProperty(reward.stat)) {
                this.achievementBonuses[reward.stat] += reward.value;
            }
        } else if (reward.type === 'title') {
            if (this.titles.indexOf(reward.title) === -1) {
                this.titles.push(reward.title);
            }
        }
    };

    /**
     * Serialize progression state.
     */
    Progression.prototype.serialize = function() {
        return {
            totalGold: this.totalGold,
            highestFloor: this.highestFloor,
            upgrades: Object.assign({}, this.upgrades),
            unlockedClasses: Object.assign({}, this.unlockedClasses),
            stats: Object.assign({}, this.stats),
            dailyChallenge: Object.assign({}, this.dailyChallenge),
            achievementBonuses: Object.assign({}, this.achievementBonuses),
            titles: this.titles.slice(),
            activeTitle: this.activeTitle
        };
    };

    /**
     * Deserialize progression state.
     */
    Progression.deserialize = function(data) {
        var prog = new Progression();
        if (!data) return prog;

        prog.totalGold = data.totalGold || 0;
        prog.highestFloor = data.highestFloor || 0;
        prog.upgrades = Object.assign(prog.upgrades, data.upgrades || {});
        prog.unlockedClasses = Object.assign(prog.unlockedClasses, data.unlockedClasses || {});
        prog.stats = Object.assign(prog.stats, data.stats || {});
        prog.dailyChallenge = Object.assign(prog.dailyChallenge, data.dailyChallenge || {});
        prog.achievementBonuses = Object.assign(prog.achievementBonuses, data.achievementBonuses || {});
        prog.titles = data.titles ? data.titles.slice() : [];
        prog.activeTitle = data.activeTitle || null;

        return prog;
    };

    // Internal methods

    Progression.prototype._checkClassUnlocks = function() {
        var self = this;
        Object.keys(CLASS_UNLOCK_CONDITIONS).forEach(function(classId) {
            var cond = CLASS_UNLOCK_CONDITIONS[classId];
            if (cond.type === 'free') {
                self.unlockedClasses[classId] = true;
            } else if (cond.type === 'floor' && self.highestFloor >= cond.floor) {
                self.unlockedClasses[classId] = true;
            }
        });
    };

    Game.Systems.Progression = Progression;
    Game.Systems.UPGRADES = UPGRADES;
    Game.Systems.CLASS_UNLOCK_CONDITIONS = CLASS_UNLOCK_CONDITIONS;

})();
