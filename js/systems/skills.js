/**
 * @fileoverview Skill tree system for Infinity Dungeon.
 * Manages skill unlocking, passive bonuses, and active skill usage.
 */
'use strict';

window.Game = window.Game || {};
window.Game.Systems = window.Game.Systems || {};

(function() {

    /**
     * SkillTree class manages a character's skill progression.
     * @param {string} classId - Character class ID
     */
    function SkillTree(classId) {
        this.classId = classId;
        this.unlockedSkills = {};
        this.activeSkillSlots = [null, null, null]; // 3 active skill slots
        this._cachedPassives = null;
    }

    /**
     * Get all available skills for this class.
     * @returns {Array}
     */
    SkillTree.prototype.getAllSkills = function() {
        if (!Game.Data || !Game.Data.Skills) return [];
        return Game.Data.Skills.getAllForClass(this.classId);
    };

    /**
     * Get skills organized by branch.
     * @returns {object} { offense: [...], defense: [...], utility: [...] }
     */
    SkillTree.prototype.getSkillsByBranch = function() {
        var skills = this.getAllSkills();
        var branches = { offense: [], defense: [], utility: [] };

        skills.forEach(function(skill) {
            if (branches[skill.branch]) {
                branches[skill.branch].push(skill);
            }
        });

        // Sort by position
        for (var branch in branches) {
            branches[branch].sort(function(a, b) { return a.position - b.position; });
        }

        return branches;
    };

    /**
     * Check if a skill can be unlocked.
     * @param {string} skillId - Skill to check
     * @param {number} availablePoints - Skill points available
     * @returns {boolean}
     */
    SkillTree.prototype.canUnlock = function(skillId, availablePoints) {
        if (availablePoints <= 0) return false;
        if (this.unlockedSkills[skillId]) return false;

        var skillData = this._getSkillData(skillId);
        if (!skillData) return false;

        // Check prerequisite
        if (skillData.prerequisite) {
            if (!this.unlockedSkills[skillData.prerequisite]) return false;
        }

        return true;
    };

    /**
     * Unlock a skill.
     * @param {string} skillId - Skill to unlock
     * @returns {boolean} True if successful
     */
    SkillTree.prototype.unlock = function(skillId) {
        var skillData = this._getSkillData(skillId);
        if (!skillData) return false;

        this.unlockedSkills[skillId] = true;
        this._invalidateCache();

        // If it's an active skill, auto-assign to first empty slot
        if (skillData.type === 'active') {
            for (var i = 0; i < this.activeSkillSlots.length; i++) {
                if (!this.activeSkillSlots[i]) {
                    this.activeSkillSlots[i] = skillId;
                    break;
                }
            }
        }

        return true;
    };

    /**
     * Check if a skill is unlocked.
     * @param {string} skillId
     * @returns {boolean}
     */
    SkillTree.prototype.isUnlocked = function(skillId) {
        return !!this.unlockedSkills[skillId];
    };

    /**
     * Get total passive stat bonuses from unlocked passive skills.
     * @returns {object} Stat bonuses
     */
    SkillTree.prototype.getPassiveBonuses = function() {
        if (this._cachedPassives) return this._cachedPassives;

        var bonuses = { HP: 0, MP: 0, ATK: 0, DEF: 0, SPD: 0, critRate: 0, critDmg: 0 };
        var self = this;

        this.getAllSkills().forEach(function(skill) {
            if (skill.type !== 'passive') return;
            if (!self.unlockedSkills[skill.id]) return;

            var effect = skill.effect;
            if (effect.stat && effect.isPercent) {
                // Percentage bonuses are stored as multipliers, applied later
                bonuses[effect.stat] = (bonuses[effect.stat] || 0) + effect.value;
            } else if (effect.stat) {
                bonuses[effect.stat] = (bonuses[effect.stat] || 0) + effect.value;
            }

            // Handle bonus sub-effects
            if (effect.bonus && effect.bonus.stat) {
                bonuses[effect.bonus.stat] = (bonuses[effect.bonus.stat] || 0) + effect.bonus.value;
            }
        });

        this._cachedPassives = bonuses;
        return bonuses;
    };

    /**
     * Get unlocked active skills.
     * @returns {Array} Active skill data
     */
    SkillTree.prototype.getActiveSkills = function() {
        var self = this;
        var actives = [];

        this.getAllSkills().forEach(function(skill) {
            if (skill.type === 'active' && self.unlockedSkills[skill.id]) {
                actives.push(skill);
            }
        });

        return actives;
    };

    /**
     * Get skills assigned to active slots.
     * @returns {Array} Slotted active skills (may contain nulls)
     */
    SkillTree.prototype.getSlottedSkills = function() {
        var self = this;
        return this.activeSkillSlots.map(function(skillId) {
            if (!skillId) return null;
            return self._getSkillData(skillId);
        });
    };

    /**
     * Assign an active skill to a slot.
     * @param {string} skillId - Skill ID
     * @param {number} slotIndex - Slot index (0-2)
     * @returns {boolean} True if successful
     */
    SkillTree.prototype.assignToSlot = function(skillId, slotIndex) {
        if (slotIndex < 0 || slotIndex >= this.activeSkillSlots.length) return false;

        var skillData = this._getSkillData(skillId);
        if (!skillData || skillData.type !== 'active') return false;
        if (!this.unlockedSkills[skillId]) return false;

        // Remove from other slot if already assigned
        for (var i = 0; i < this.activeSkillSlots.length; i++) {
            if (this.activeSkillSlots[i] === skillId) {
                this.activeSkillSlots[i] = null;
            }
        }

        this.activeSkillSlots[slotIndex] = skillId;
        return true;
    };

    /**
     * Get total number of unlocked skills.
     * @returns {number}
     */
    SkillTree.prototype.getUnlockedCount = function() {
        return Object.keys(this.unlockedSkills).length;
    };

    /**
     * Check if a branch is fully completed.
     * @param {string} branch - Branch name
     * @returns {boolean}
     */
    SkillTree.prototype.isBranchComplete = function(branch) {
        var branchSkills = this.getSkillsByBranch()[branch];
        if (!branchSkills) return false;

        var self = this;
        return branchSkills.every(function(skill) {
            return self.unlockedSkills[skill.id];
        });
    };

    /**
     * Get special passive effects (non-stat passives like counter, lifesteal, etc).
     * @returns {Array}
     */
    SkillTree.prototype.getSpecialPassives = function() {
        var specials = [];
        var self = this;

        this.getAllSkills().forEach(function(skill) {
            if (skill.type !== 'passive') return;
            if (!self.unlockedSkills[skill.id]) return;

            var effect = skill.effect;
            if (effect.type && effect.type !== 'stat') {
                specials.push({ skillId: skill.id, name: skill.name, effect: effect });
            }
        });

        return specials;
    };

    /**
     * Serialize skill tree state.
     */
    SkillTree.prototype.serialize = function() {
        return {
            classId: this.classId,
            unlockedSkills: Object.assign({}, this.unlockedSkills),
            activeSkillSlots: this.activeSkillSlots.slice()
        };
    };

    /**
     * Deserialize skill tree state.
     */
    SkillTree.deserialize = function(data) {
        var tree = new SkillTree(data.classId);
        tree.unlockedSkills = Object.assign({}, data.unlockedSkills || {});
        tree.activeSkillSlots = data.activeSkillSlots ? data.activeSkillSlots.slice() : [null, null, null];
        return tree;
    };

    // Internal methods

    SkillTree.prototype._getSkillData = function(skillId) {
        if (!Game.Data || !Game.Data.Skills) return null;
        return Game.Data.Skills.getById(skillId);
    };

    SkillTree.prototype._invalidateCache = function() {
        this._cachedPassives = null;
    };

    Game.Systems.SkillTree = SkillTree;

})();
