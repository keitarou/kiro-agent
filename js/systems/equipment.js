/**
 * @fileoverview Equipment system for Infinity Dungeon.
 * Manages equipment slots, stat bonuses, set bonuses, and equip/unequip operations.
 */
'use strict';

window.Game = window.Game || {};
window.Game.Systems = window.Game.Systems || {};

(function() {

    var SLOTS = { WEAPON: 'weapon', ARMOR: 'armor', ACCESSORY1: 'accessory1', ACCESSORY2: 'accessory2' };

    var RARITY_MULTIPLIERS = {
        common: 1.0,
        uncommon: 1.3,
        rare: 1.6,
        epic: 2.0,
        legendary: 2.8
    };

    var STAT_VARIANCE = 0.15; // +/- 15% random variance on stats

    /**
     * Equipment manager class.
     * @param {Character} character - The character this equipment belongs to
     */
    function Equipment(character) {
        this.character = character;
        this.slots = {
            weapon: null,
            armor: null,
            accessory1: null,
            accessory2: null
        };
        this._cachedBonuses = null;
    }

    /**
     * Generate a random equipment item from a base template.
     * @param {object} baseItem - Base item from Game.Data.Items
     * @param {number} floorLevel - Current dungeon floor (affects stat scaling)
     * @returns {object} Generated equipment instance
     */
    Equipment.generateItem = function(baseItem, floorLevel) {
        var levelMult = 1 + (floorLevel - 1) * 0.08;
        var rarityMult = RARITY_MULTIPLIERS[baseItem.rarity] || 1.0;

        var stats = {};
        var baseStats = baseItem.stats;

        for (var stat in baseStats) {
            if (baseStats.hasOwnProperty(stat) && baseStats[stat] !== 0) {
                var baseValue = baseStats[stat];
                var scaledValue = baseValue * levelMult * rarityMult;
                var variance = 1 + (Math.random() * 2 - 1) * STAT_VARIANCE;
                stats[stat] = Math.round(scaledValue * variance);
            } else {
                stats[stat] = baseStats[stat];
            }
        }

        return {
            instanceId: 'eq_' + Date.now() + '_' + Math.floor(Math.random() * 10000),
            baseId: baseItem.id,
            name: baseItem.name,
            description: baseItem.description,
            slot: baseItem.slot,
            rarity: baseItem.rarity,
            stats: stats,
            element: baseItem.element || 'none',
            set: baseItem.set || null,
            floorFound: floorLevel,
            isEquipped: false
        };
    };

    /**
     * Equip an item to the appropriate slot.
     * @param {object} item - Equipment instance to equip
     * @param {string} [slotOverride] - For accessories, specify which slot
     * @returns {object|null} Previously equipped item (if any), or null
     */
    Equipment.prototype.equip = function(item, slotOverride) {
        var slot = slotOverride || this._getSlotForItem(item);
        if (!slot) return null;

        var previousItem = this.slots[slot];
        if (previousItem) {
            previousItem.isEquipped = false;
        }

        item.isEquipped = true;
        this.slots[slot] = item;

        this._invalidateCache();
        this._applyBonuses();

        return previousItem;
    };

    /**
     * Unequip an item from a slot.
     * @param {string} slot - Slot to unequip from
     * @returns {object|null} The unequipped item or null
     */
    Equipment.prototype.unequip = function(slot) {
        var item = this.slots[slot];
        if (!item) return null;

        item.isEquipped = false;
        this.slots[slot] = null;

        this._invalidateCache();
        this._applyBonuses();

        return item;
    };

    /**
     * Get total stat bonuses from all equipped items + set bonuses.
     * @returns {object} Combined stat bonuses
     */
    Equipment.prototype.getTotalBonuses = function() {
        if (this._cachedBonuses) return this._cachedBonuses;

        var bonuses = { HP: 0, MP: 0, ATK: 0, DEF: 0, SPD: 0, critRate: 0, critDmg: 0 };

        // Sum individual item stats
        for (var slot in this.slots) {
            if (this.slots[slot]) {
                var itemStats = this.slots[slot].stats;
                for (var stat in itemStats) {
                    if (bonuses.hasOwnProperty(stat)) {
                        bonuses[stat] += itemStats[stat];
                    }
                }
            }
        }

        // Apply set bonuses
        var setBonus = this._calculateSetBonuses();
        for (var stat2 in setBonus) {
            if (bonuses.hasOwnProperty(stat2)) {
                bonuses[stat2] += setBonus[stat2];
            }
        }

        this._cachedBonuses = bonuses;
        return bonuses;
    };

    /**
     * Compare an item with currently equipped item in same slot.
     * @param {object} newItem - Item to compare
     * @returns {object} Stat differences (positive = new is better)
     */
    Equipment.prototype.compare = function(newItem) {
        var slot = this._getSlotForItem(newItem);
        var currentItem = this.slots[slot];

        var diff = {};
        var stats = ['ATK', 'DEF', 'HP', 'MP', 'critRate', 'critDmg'];

        stats.forEach(function(stat) {
            var newVal = newItem.stats[stat] || 0;
            var curVal = currentItem ? (currentItem.stats[stat] || 0) : 0;
            diff[stat] = newVal - curVal;
        });

        return diff;
    };

    /**
     * Get all active set bonuses.
     * @returns {Array} Active set bonus descriptions
     */
    Equipment.prototype.getActiveSetBonuses = function() {
        var setCounts = this._countSetPieces();
        var activeBonuses = [];

        for (var setId in setCounts) {
            var setData = Game.Data.Items.sets[setId];
            if (!setData) continue;

            for (var i = 0; i < setData.bonuses.length; i++) {
                if (setCounts[setId] >= setData.bonuses[i].count) {
                    activeBonuses.push({
                        setName: setData.name,
                        description: setData.bonuses[i].description,
                        effect: setData.bonuses[i].effect
                    });
                }
            }
        }

        return activeBonuses;
    };

    /**
     * Get equipped item for a slot.
     * @param {string} slot
     * @returns {object|null}
     */
    Equipment.prototype.getEquipped = function(slot) {
        return this.slots[slot] || null;
    };

    /**
     * Get all equipped items.
     * @returns {Array} Array of equipped items
     */
    Equipment.prototype.getAllEquipped = function() {
        var items = [];
        for (var slot in this.slots) {
            if (this.slots[slot]) items.push(this.slots[slot]);
        }
        return items;
    };

    /**
     * Serialize equipment state.
     */
    Equipment.prototype.serialize = function() {
        return {
            weapon: this.slots.weapon,
            armor: this.slots.armor,
            accessory1: this.slots.accessory1,
            accessory2: this.slots.accessory2
        };
    };

    /**
     * Deserialize equipment state.
     */
    Equipment.prototype.deserialize = function(data) {
        if (!data) return;
        this.slots.weapon = data.weapon || null;
        this.slots.armor = data.armor || null;
        this.slots.accessory1 = data.accessory1 || null;
        this.slots.accessory2 = data.accessory2 || null;
        this._invalidateCache();
        this._applyBonuses();
    };

    // Internal methods

    Equipment.prototype._getSlotForItem = function(item) {
        if (!item || !item.slot) return null;
        if (item.slot === 'weapon') return 'weapon';
        if (item.slot === 'armor') return 'armor';
        if (item.slot === 'accessory') {
            // Use empty slot first, or accessory1 by default
            if (!this.slots.accessory1) return 'accessory1';
            if (!this.slots.accessory2) return 'accessory2';
            return 'accessory1';
        }
        return null;
    };

    Equipment.prototype._invalidateCache = function() {
        this._cachedBonuses = null;
    };

    Equipment.prototype._applyBonuses = function() {
        if (this.character) {
            var bonuses = this.getTotalBonuses();
            // Pass equipment bonuses to character (skills handled separately)
            var skillBonuses = { HP: 0, MP: 0, ATK: 0, DEF: 0, SPD: 0, critRate: 0, critDmg: 0 };
            this.character.recalculateBonus(bonuses, skillBonuses);
        }
    };

    Equipment.prototype._countSetPieces = function() {
        var counts = {};
        for (var slot in this.slots) {
            var item = this.slots[slot];
            if (item && item.set) {
                counts[item.set] = (counts[item.set] || 0) + 1;
            }
        }
        return counts;
    };

    Equipment.prototype._calculateSetBonuses = function() {
        var bonuses = { HP: 0, MP: 0, ATK: 0, DEF: 0, SPD: 0, critRate: 0, critDmg: 0 };
        var setCounts = this._countSetPieces();

        for (var setId in setCounts) {
            var setData = Game.Data.Items.sets[setId];
            if (!setData) continue;

            for (var i = 0; i < setData.bonuses.length; i++) {
                var bonus = setData.bonuses[i];
                if (setCounts[setId] >= bonus.count) {
                    var effect = bonus.effect;
                    if (effect.type === 'allStats') {
                        var baseChar = this.character;
                        if (baseChar) {
                            bonuses.HP += Math.round(baseChar.baseStats.HP * effect.value);
                            bonuses.MP += Math.round(baseChar.baseStats.MP * effect.value);
                            bonuses.ATK += Math.round(baseChar.baseStats.ATK * effect.value);
                            bonuses.DEF += Math.round(baseChar.baseStats.DEF * effect.value);
                            bonuses.SPD += Math.round(baseChar.baseStats.SPD * effect.value);
                        }
                    }
                    if (effect.extra && effect.extra.type === 'critRate') {
                        bonuses.critRate += effect.extra.value;
                    }
                }
            }
        }

        return bonuses;
    };

    /**
     * Get rarity display name in Japanese.
     */
    Equipment.getRarityName = function(rarity) {
        var names = {
            common: 'コモン',
            uncommon: 'アンコモン',
            rare: 'レア',
            epic: 'エピック',
            legendary: 'レジェンダリー'
        };
        return names[rarity] || rarity;
    };

    /**
     * Get rarity color.
     */
    Equipment.getRarityColor = function(rarity) {
        var colors = {
            common: '#aaaaaa',
            uncommon: '#55cc55',
            rare: '#5555ff',
            epic: '#aa55aa',
            legendary: '#ffaa00'
        };
        return colors[rarity] || '#ffffff';
    };

    Game.Systems.Equipment = Equipment;
    Game.Systems.EQUIPMENT_SLOTS = SLOTS;

})();
