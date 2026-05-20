/**
 * @fileoverview Character and class system for Infinity Dungeon.
 * Manages character stats, classes, leveling, and stat allocation.
 */
'use strict';

window.Game = window.Game || {};
window.Game.Systems = window.Game.Systems || {};

(function() {

    var CLASS_DATA = {
        warrior: {
            id: 'warrior',
            name: '戦士',
            description: '高いHPと攻撃力を持つ前衛職。シールドバッシュで敵をスタンさせる。',
            baseStats: { HP: 120, MP: 30, ATK: 15, DEF: 12, SPD: 8, critRate: 5, critDmg: 150 },
            growth: { HP: 15, MP: 3, ATK: 3, DEF: 2, SPD: 1, critRate: 0.2, critDmg: 2 },
            skill: { id: 'shield_bash', name: 'シールドバッシュ', description: '敵を1ターンスタンさせる', mpCost: 15, effect: { type: 'stun', duration: 1, target: 'single', damage: 0.8 } }
        },
        mage: {
            id: 'mage',
            name: '魔法使い',
            description: '高いMPと魔法攻撃力を持つ後衛職。メテオで全体攻撃。',
            baseStats: { HP: 70, MP: 80, ATK: 18, DEF: 6, SPD: 9, critRate: 4, critDmg: 160 },
            growth: { HP: 8, MP: 8, ATK: 4, DEF: 1, SPD: 1, critRate: 0.3, critDmg: 3 },
            skill: { id: 'meteor', name: 'メテオ', description: '敵全体に大ダメージを与える', mpCost: 25, effect: { type: 'damage', multiplier: 1.2, target: 'all', element: 'fire' } }
        },
        rogue: {
            id: 'rogue',
            name: '盗賊',
            description: '高い素早さとクリティカル率を持つ。アサシネイトで3倍ダメージ。',
            baseStats: { HP: 85, MP: 50, ATK: 14, DEF: 8, SPD: 15, critRate: 12, critDmg: 180 },
            growth: { HP: 10, MP: 5, ATK: 3, DEF: 1, SPD: 2, critRate: 0.5, critDmg: 4 },
            skill: { id: 'assassinate', name: 'アサシネイト', description: '敵一体に3倍のダメージを与える', mpCost: 20, effect: { type: 'damage', multiplier: 3.0, target: 'single' } }
        },
        healer: {
            id: 'healer',
            name: '僧侶',
            description: 'バランスの取れたステータスと高い回復力。ヒールでHP30%回復。',
            baseStats: { HP: 100, MP: 60, ATK: 10, DEF: 10, SPD: 10, critRate: 3, critDmg: 140 },
            growth: { HP: 12, MP: 6, ATK: 2, DEF: 2, SPD: 1, critRate: 0.2, critDmg: 2 },
            skill: { id: 'heal', name: 'ヒール', description: 'HPを最大HPの30%回復する', mpCost: 20, effect: { type: 'heal', value: 0.30, isPercent: true, target: 'self' } }
        }
    };

    /**
     * Character class representing the player character.
     * @param {string} classId - One of: warrior, mage, rogue, healer
     */
    function Character(classId) {
        var classData = CLASS_DATA[classId];
        if (!classData) {
            classData = CLASS_DATA.warrior;
            classId = 'warrior';
        }

        this.classId = classId;
        this.className = classData.name;
        this.classDescription = classData.description;
        this.classSkill = classData.skill;

        // Level and XP
        this.level = 1;
        this.xp = 0;
        this.xpToNext = 100;
        this.skillPoints = 0;
        this.statPoints = 0;

        // Base stats (from class)
        this.baseStats = {
            HP: classData.baseStats.HP,
            MP: classData.baseStats.MP,
            ATK: classData.baseStats.ATK,
            DEF: classData.baseStats.DEF,
            SPD: classData.baseStats.SPD,
            critRate: classData.baseStats.critRate,
            critDmg: classData.baseStats.critDmg
        };

        // Bonus stats (from equipment, skills, buffs)
        this.bonusStats = { HP: 0, MP: 0, ATK: 0, DEF: 0, SPD: 0, critRate: 0, critDmg: 0 };

        // Allocated stat points
        this.allocatedStats = { HP: 0, MP: 0, ATK: 0, DEF: 0, SPD: 0, critRate: 0, critDmg: 0 };

        // Current values
        this.hp = this.getMaxHP();
        this.mp = this.getMaxMP();

        // Unlocked skills
        this.unlockedSkills = [];
        this.activeSkills = [];

        // Buffs and debuffs
        this.buffs = [];
        this.debuffs = [];

        // Growth reference
        this._growth = classData.growth;
    }

    /**
     * Get effective stat value (base + allocated + bonus).
     */
    Character.prototype.getStat = function(stat) {
        return (this.baseStats[stat] || 0) + (this.allocatedStats[stat] || 0) + (this.bonusStats[stat] || 0);
    };

    Character.prototype.getMaxHP = function() {
        return this.getStat('HP');
    };

    Character.prototype.getMaxMP = function() {
        return this.getStat('MP');
    };

    Character.prototype.getATK = function() {
        return this.getStat('ATK');
    };

    Character.prototype.getDEF = function() {
        return this.getStat('DEF');
    };

    Character.prototype.getSPD = function() {
        return this.getStat('SPD');
    };

    Character.prototype.getCritRate = function() {
        return this.getStat('critRate');
    };

    Character.prototype.getCritDmg = function() {
        return this.getStat('critDmg');
    };

    /**
     * Add XP and check for level up.
     * @param {number} amount - XP to add
     * @returns {boolean} True if leveled up
     */
    Character.prototype.addXP = function(amount) {
        this.xp += amount;
        var leveledUp = false;

        while (this.xp >= this.xpToNext) {
            this.xp -= this.xpToNext;
            this.levelUp();
            leveledUp = true;
        }

        return leveledUp;
    };

    /**
     * Level up: increase stats by growth rate, give skill/stat points.
     */
    Character.prototype.levelUp = function() {
        this.level++;
        this.xpToNext = this.level * 100;
        this.skillPoints++;
        this.statPoints += 3;

        // Auto growth
        this.baseStats.HP += this._growth.HP;
        this.baseStats.MP += this._growth.MP;
        this.baseStats.ATK += this._growth.ATK;
        this.baseStats.DEF += this._growth.DEF;
        this.baseStats.SPD += this._growth.SPD;
        this.baseStats.critRate += this._growth.critRate;
        this.baseStats.critDmg += this._growth.critDmg;

        // Restore HP and MP on level up
        this.hp = this.getMaxHP();
        this.mp = this.getMaxMP();
    };

    /**
     * Allocate a stat point.
     * @param {string} stat - Stat to allocate to
     * @returns {boolean} True if successful
     */
    Character.prototype.allocateStat = function(stat) {
        if (this.statPoints <= 0) return false;
        if (!this.allocatedStats.hasOwnProperty(stat)) return false;

        var increment = 1;
        if (stat === 'HP') increment = 10;
        else if (stat === 'MP') increment = 5;

        this.allocatedStats[stat] += increment;
        this.statPoints--;

        // Update current HP/MP if max changed
        if (stat === 'HP') this.hp = Math.min(this.hp + increment, this.getMaxHP());
        if (stat === 'MP') this.mp = Math.min(this.mp + increment, this.getMaxMP());

        return true;
    };

    /**
     * Take damage.
     * @param {number} amount - Raw damage amount
     * @returns {object} Damage result
     */
    Character.prototype.takeDamage = function(amount) {
        var actualDamage = Math.max(1, Math.round(amount - this.getDEF() * 0.5));
        this.hp = Math.max(0, this.hp - actualDamage);

        return {
            damage: actualDamage,
            currentHP: this.hp,
            maxHP: this.getMaxHP(),
            isDead: this.hp <= 0
        };
    };

    /**
     * Heal HP.
     * @param {number} amount - Amount to heal (or percent if isPercent)
     * @param {boolean} [isPercent] - If true, amount is a percentage of max HP
     * @returns {number} Actual amount healed
     */
    Character.prototype.heal = function(amount, isPercent) {
        var healAmount = isPercent ? Math.round(this.getMaxHP() * amount) : amount;
        var oldHP = this.hp;
        this.hp = Math.min(this.getMaxHP(), this.hp + healAmount);
        return this.hp - oldHP;
    };

    /**
     * Spend MP.
     * @param {number} amount - MP to spend
     * @returns {boolean} True if enough MP
     */
    Character.prototype.spendMP = function(amount) {
        if (this.mp < amount) return false;
        this.mp -= amount;
        return true;
    };

    /**
     * Restore MP.
     * @param {number} amount - Amount to restore
     */
    Character.prototype.restoreMP = function(amount) {
        this.mp = Math.min(this.getMaxMP(), this.mp + amount);
    };

    /**
     * Use class skill.
     * @returns {object|null} Skill effect or null if not enough MP
     */
    Character.prototype.useClassSkill = function() {
        if (!this.spendMP(this.classSkill.mpCost)) return null;
        return {
            skill: this.classSkill,
            effect: this.classSkill.effect,
            atk: this.getATK()
        };
    };

    /**
     * Recalculate bonus stats (called after equipment changes).
     * @param {object} equipmentBonuses - Bonus stats from equipment
     * @param {object} skillBonuses - Bonus stats from passive skills
     */
    Character.prototype.recalculateBonus = function(equipmentBonuses, skillBonuses) {
        var self = this;
        var stats = ['HP', 'MP', 'ATK', 'DEF', 'SPD', 'critRate', 'critDmg'];

        stats.forEach(function(stat) {
            self.bonusStats[stat] = (equipmentBonuses[stat] || 0) + (skillBonuses[stat] || 0);
        });

        // Ensure current HP/MP don't exceed new max
        this.hp = Math.min(this.hp, this.getMaxHP());
        this.mp = Math.min(this.mp, this.getMaxMP());
    };

    /**
     * Add a buff.
     */
    Character.prototype.addBuff = function(buff) {
        this.buffs.push({
            id: buff.id || 'buff_' + Date.now(),
            name: buff.name,
            stat: buff.stat,
            value: buff.value,
            duration: buff.duration,
            turnsRemaining: buff.duration
        });
    };

    /**
     * Tick buffs/debuffs (call at end of turn).
     */
    Character.prototype.tickBuffs = function() {
        this.buffs = this.buffs.filter(function(b) {
            b.turnsRemaining--;
            return b.turnsRemaining > 0;
        });
        this.debuffs = this.debuffs.filter(function(d) {
            d.turnsRemaining--;
            return d.turnsRemaining > 0;
        });
    };

    /**
     * Check if character is alive.
     */
    Character.prototype.isAlive = function() {
        return this.hp > 0;
    };

    /**
     * Full heal (for rest rooms).
     */
    Character.prototype.fullHeal = function() {
        this.hp = this.getMaxHP();
        this.mp = this.getMaxMP();
        this.buffs = [];
        this.debuffs = [];
    };

    /**
     * Rest heal (partial, for rest rooms).
     */
    Character.prototype.restHeal = function() {
        this.hp = Math.min(this.getMaxHP(), this.hp + Math.round(this.getMaxHP() * 0.5));
        this.mp = Math.min(this.getMaxMP(), this.mp + Math.round(this.getMaxMP() * 0.3));
    };

    /**
     * Serialize character for saving.
     */
    Character.prototype.serialize = function() {
        return {
            classId: this.classId,
            level: this.level,
            xp: this.xp,
            xpToNext: this.xpToNext,
            skillPoints: this.skillPoints,
            statPoints: this.statPoints,
            baseStats: Object.assign({}, this.baseStats),
            bonusStats: Object.assign({}, this.bonusStats),
            allocatedStats: Object.assign({}, this.allocatedStats),
            hp: this.hp,
            mp: this.mp,
            unlockedSkills: this.unlockedSkills.slice(),
            activeSkills: this.activeSkills.slice()
        };
    };

    /**
     * Deserialize character from save data.
     */
    Character.deserialize = function(data) {
        var char = new Character(data.classId);
        char.level = data.level;
        char.xp = data.xp;
        char.xpToNext = data.xpToNext;
        char.skillPoints = data.skillPoints;
        char.statPoints = data.statPoints;
        char.baseStats = Object.assign({}, data.baseStats);
        char.bonusStats = Object.assign({}, data.bonusStats);
        char.allocatedStats = Object.assign({}, data.allocatedStats);
        char.hp = data.hp;
        char.mp = data.mp;
        char.unlockedSkills = data.unlockedSkills ? data.unlockedSkills.slice() : [];
        char.activeSkills = data.activeSkills ? data.activeSkills.slice() : [];
        return char;
    };

    /**
     * Get all class data.
     */
    Character.getClassData = function(classId) {
        return CLASS_DATA[classId] || null;
    };

    Character.getAllClasses = function() {
        return Object.keys(CLASS_DATA).map(function(id) {
            return { id: id, name: CLASS_DATA[id].name, description: CLASS_DATA[id].description };
        });
    };

    Game.Systems.Character = Character;
    Game.Systems.CLASS_DATA = CLASS_DATA;

})();
