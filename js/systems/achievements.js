/**
 * @fileoverview Achievement system for Infinity Dungeon.
 * Tracks milestones, checks conditions, and triggers notifications.
 */
'use strict';

window.Game = window.Game || {};
window.Game.Systems = window.Game.Systems || {};

(function() {

    /**
     * Achievement manager class.
     * @param {Progression} progression - Reference to progression system
     */
    function Achievements(progression) {
        this.progression = progression;
        this.unlocked = {};
        this.pendingNotifications = [];
        this._listeners = [];
    }

    /**
     * Check all achievements against current stats.
     * @returns {Array} Newly unlocked achievements
     */
    Achievements.prototype.checkAll = function() {
        if (!Game.Data || !Game.Data.Achievements) return [];

        var newly = [];
        var allAchievements = Game.Data.Achievements.getAll();
        var self = this;

        allAchievements.forEach(function(ach) {
            if (self.unlocked[ach.id]) return;
            if (self._checkCondition(ach.condition)) {
                self._unlock(ach);
                newly.push(ach);
            }
        });

        return newly;
    };

    /**
     * Check specific achievement condition.
     * @param {string} eventType - Event that occurred (e.g., 'kills', 'floor', etc.)
     * @param {*} value - Current value for the event
     * @returns {Array} Newly unlocked achievements
     */
    Achievements.prototype.checkEvent = function(eventType, value) {
        if (!Game.Data || !Game.Data.Achievements) return [];

        var newly = [];
        var allAchievements = Game.Data.Achievements.getAll();
        var self = this;

        allAchievements.forEach(function(ach) {
            if (self.unlocked[ach.id]) return;
            if (ach.condition.type === eventType && self._checkCondition(ach.condition)) {
                self._unlock(ach);
                newly.push(ach);
            }
        });

        return newly;
    };

    /**
     * Check if an achievement is unlocked.
     * @param {string} achievementId
     * @returns {boolean}
     */
    Achievements.prototype.isUnlocked = function(achievementId) {
        return !!this.unlocked[achievementId];
    };

    /**
     * Get all unlocked achievements.
     * @returns {Array}
     */
    Achievements.prototype.getUnlocked = function() {
        var self = this;
        if (!Game.Data || !Game.Data.Achievements) return [];
        return Game.Data.Achievements.getAll().filter(function(ach) {
            return self.unlocked[ach.id];
        });
    };

    /**
     * Get all achievements with unlock status.
     * @returns {Array}
     */
    Achievements.prototype.getAllWithStatus = function() {
        var self = this;
        if (!Game.Data || !Game.Data.Achievements) return [];
        return Game.Data.Achievements.getAll().map(function(ach) {
            return {
                achievement: ach,
                unlocked: !!self.unlocked[ach.id],
                progress: self._getProgress(ach.condition)
            };
        });
    };

    /**
     * Get completion percentage.
     * @returns {number} 0-100
     */
    Achievements.prototype.getCompletionPercent = function() {
        if (!Game.Data || !Game.Data.Achievements) return 0;
        var total = Game.Data.Achievements.getCount();
        if (total === 0) return 0;
        return Math.round((Object.keys(this.unlocked).length / total) * 100);
    };

    /**
     * Get pending notification (pop from queue).
     * @returns {object|null} Achievement to show notification for
     */
    Achievements.prototype.getNextNotification = function() {
        return this.pendingNotifications.shift() || null;
    };

    /**
     * Check if there are pending notifications.
     * @returns {boolean}
     */
    Achievements.prototype.hasNotifications = function() {
        return this.pendingNotifications.length > 0;
    };

    /**
     * Register a listener for unlock events.
     * @param {function} callback - Called with achievement data on unlock
     */
    Achievements.prototype.onUnlock = function(callback) {
        this._listeners.push(callback);
    };

    /**
     * Serialize achievement state.
     */
    Achievements.prototype.serialize = function() {
        return {
            unlocked: Object.assign({}, this.unlocked)
        };
    };

    /**
     * Deserialize achievement state.
     */
    Achievements.deserialize = function(data, progression) {
        var ach = new Achievements(progression);
        if (data && data.unlocked) {
            ach.unlocked = Object.assign({}, data.unlocked);
        }
        return ach;
    };

    // Internal methods

    Achievements.prototype._unlock = function(achievement) {
        this.unlocked[achievement.id] = {
            unlockedAt: Date.now()
        };

        // Apply reward
        if (this.progression && achievement.reward) {
            this.progression.applyAchievementReward(achievement.reward);
        }

        // Queue notification
        this.pendingNotifications.push(achievement);

        // Notify listeners
        var listeners = this._listeners;
        for (var i = 0; i < listeners.length; i++) {
            listeners[i](achievement);
        }
    };

    Achievements.prototype._checkCondition = function(condition) {
        if (!this.progression) return false;
        var stats = this.progression.stats;

        switch (condition.type) {
            case 'kills':
                return stats.totalKills >= condition.value;
            case 'bossKills':
                return stats.totalBossKills >= condition.value;
            case 'maxCombo':
                return stats.highestCombo >= condition.value;
            case 'noDamageClear':
                return stats.noDamageClear >= condition.value;
            case 'highestFloor':
                return this.progression.highestFloor >= condition.value;
            case 'totalRuns':
                return stats.totalRuns >= condition.value;
            case 'totalRoomsExplored':
                return stats.totalRoomsExplored >= condition.value;
            case 'totalItemsFound':
                return stats.totalItemsFound >= condition.value;
            case 'rareItemsFound':
                return stats.rareItemsFound >= condition.value;
            case 'epicItemsFound':
                return stats.epicItemsFound >= condition.value;
            case 'legendaryItemsFound':
                return stats.legendaryItemsFound >= condition.value;
            case 'setsCompleted':
                return stats.setsCompleted >= condition.value;
            case 'totalGoldEarned':
                return stats.totalGoldEarned >= condition.value;
            case 'level':
                // This checks against the character level, passed externally
                return (stats._currentLevel || 0) >= condition.value;
            case 'branchCompleted':
                return (stats._branchesCompleted || 0) >= condition.value;
            case 'allSkillsUnlocked':
                return !!stats._allSkillsUnlocked;
            case 'upgradeMax':
                return this.progression.upgrades[condition.upgrade] >= (Game.Systems.UPGRADES[condition.upgrade] ? Game.Systems.UPGRADES[condition.upgrade].maxLevel : 99);
            case 'allClassesUnlocked':
                var classes = this.progression.unlockedClasses;
                return classes.warrior && classes.mage && classes.rogue && classes.healer;
            case 'allUpgradesMax':
                var upgrades = this.progression.upgrades;
                return Object.keys(Game.Systems.UPGRADES).every(function(id) {
                    return upgrades[id] >= Game.Systems.UPGRADES[id].maxLevel;
                });
            case 'allAchievements':
                if (!Game.Data || !Game.Data.Achievements) return false;
                var total = Game.Data.Achievements.getCount();
                // Exclude this achievement itself
                return Object.keys(this.unlocked).length >= total - 1;
            default:
                return false;
        }
    };

    Achievements.prototype._getProgress = function(condition) {
        if (!this.progression) return 0;
        var stats = this.progression.stats;
        var current = 0;
        var target = condition.value || 1;

        switch (condition.type) {
            case 'kills': current = stats.totalKills; break;
            case 'bossKills': current = stats.totalBossKills; break;
            case 'maxCombo': current = stats.highestCombo; break;
            case 'noDamageClear': current = stats.noDamageClear; break;
            case 'highestFloor': current = this.progression.highestFloor; break;
            case 'totalRuns': current = stats.totalRuns; break;
            case 'totalRoomsExplored': current = stats.totalRoomsExplored; break;
            case 'totalItemsFound': current = stats.totalItemsFound; break;
            case 'rareItemsFound': current = stats.rareItemsFound; break;
            case 'epicItemsFound': current = stats.epicItemsFound; break;
            case 'legendaryItemsFound': current = stats.legendaryItemsFound; break;
            case 'totalGoldEarned': current = stats.totalGoldEarned; break;
            default: return 0;
        }

        return Math.min(1, current / target);
    };

    Game.Systems.Achievements = Achievements;

})();
