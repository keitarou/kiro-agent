/**
 * @fileoverview Loot generation system for Infinity Dungeon.
 * Handles drop tables, rarity rolls, and floor-scaled rewards.
 */
'use strict';

window.Game = window.Game || {};

(function() {

    var RARITY_WEIGHTS = {
        common: 60,
        uncommon: 25,
        rare: 10,
        epic: 4,
        legendary: 1
    };

    var GOLD_BASE = { min: 10, max: 30 };

    /**
     * LootTable class for generating drops.
     */
    function LootTable() {
        this._rarityPool = this._buildRarityPool(RARITY_WEIGHTS);
    }

    /**
     * Generate loot from a source.
     * @param {number} floorLevel - Current dungeon floor
     * @param {string} source - Source: 'monster', 'boss', 'treasure', 'shop'
     * @param {object} [bonuses] - Loot bonuses from progression/skills
     * @returns {object} Loot result { gold, items }
     */
    LootTable.prototype.generateLoot = function(floorLevel, source, bonuses) {
        bonuses = bonuses || { rareBonus: 0, epicBonus: 0 };

        var result = { gold: 0, items: [] };

        // Gold generation
        result.gold = this._generateGold(floorLevel, source);

        // Item generation
        var itemCount = this._getItemCount(source);
        for (var i = 0; i < itemCount; i++) {
            var rarity = this._rollRarity(source, bonuses);
            var item = this._generateItem(rarity, floorLevel, source);
            if (item) result.items.push(item);
        }

        return result;
    };

    /**
     * Generate gold drop.
     * @param {number} floorLevel
     * @param {string} source
     * @returns {number}
     */
    LootTable.prototype._generateGold = function(floorLevel, source) {
        var base = GOLD_BASE.min + Math.floor(Math.random() * (GOLD_BASE.max - GOLD_BASE.min + 1));
        var floorMult = 1 + (floorLevel - 1) * 0.15;
        var sourceMult = 1;

        switch (source) {
            case 'boss': sourceMult = 5; break;
            case 'treasure': sourceMult = 2; break;
            case 'monster': sourceMult = 1; break;
            case 'shop': sourceMult = 0; break;
        }

        return Math.round(base * floorMult * sourceMult);
    };

    /**
     * Get number of items to drop.
     * @param {string} source
     * @returns {number}
     */
    LootTable.prototype._getItemCount = function(source) {
        switch (source) {
            case 'boss': return 2 + Math.floor(Math.random() * 2); // 2-3 items
            case 'treasure': return 1 + Math.floor(Math.random() * 2); // 1-2 items
            case 'monster':
                // 30% chance to drop an item
                return Math.random() < 0.3 ? 1 : 0;
            default: return 0;
        }
    };

    /**
     * Roll rarity for a drop.
     * @param {string} source
     * @param {object} bonuses
     * @returns {string} Rarity string
     */
    LootTable.prototype._rollRarity = function(source, bonuses) {
        // Boss guaranteed epic or better
        if (source === 'boss') {
            var bossRoll = Math.random() * 100;
            if (bossRoll < 15) return 'legendary';
            return 'epic';
        }

        // Treasure guaranteed rare or better
        if (source === 'treasure') {
            var treasureRoll = Math.random() * 100;
            if (treasureRoll < 5) return 'legendary';
            if (treasureRoll < 25) return 'epic';
            return 'rare';
        }

        // Normal roll with bonuses
        var weights = {
            common: RARITY_WEIGHTS.common,
            uncommon: RARITY_WEIGHTS.uncommon,
            rare: RARITY_WEIGHTS.rare + (bonuses.rareBonus || 0) * 100,
            epic: RARITY_WEIGHTS.epic + (bonuses.epicBonus || 0) * 100,
            legendary: RARITY_WEIGHTS.legendary
        };

        // Reduce common to compensate
        var totalBonus = (bonuses.rareBonus || 0) * 100 + (bonuses.epicBonus || 0) * 100;
        weights.common = Math.max(10, weights.common - totalBonus);

        return this._weightedRoll(weights);
    };

    /**
     * Generate a random item of given rarity.
     * @param {string} rarity
     * @param {number} floorLevel
     * @param {string} source
     * @returns {object|null} Generated equipment item
     */
    LootTable.prototype._generateItem = function(rarity, floorLevel, source) {
        if (!Game.Data || !Game.Data.Items) return null;

        // Get all items of this rarity
        var candidates = Game.Data.Items.getByRarity(rarity);
        if (candidates.length === 0) {
            // Fallback to any rarity
            candidates = Game.Data.Items.getAllEquipment();
        }
        if (candidates.length === 0) return null;

        // Pick a random base item
        var baseItem = candidates[Math.floor(Math.random() * candidates.length)];

        // Generate instance with stat rolls
        if (Game.Systems && Game.Systems.Equipment) {
            return Game.Systems.Equipment.generateItem(baseItem, floorLevel);
        }

        // Fallback: return base item with instanceId
        return {
            instanceId: 'loot_' + Date.now() + '_' + Math.floor(Math.random() * 10000),
            baseId: baseItem.id,
            name: baseItem.name,
            description: baseItem.description,
            slot: baseItem.slot,
            rarity: baseItem.rarity,
            stats: baseItem.stats,
            element: baseItem.element,
            set: baseItem.set,
            floorFound: floorLevel,
            isEquipped: false
        };
    };

    /**
     * Generate shop inventory for a floor.
     * @param {number} floorLevel
     * @param {string} themeId
     * @returns {Array} Items available for purchase
     */
    LootTable.prototype.generateShopInventory = function(floorLevel, themeId) {
        var inventory = [];
        var shopPool = [];

        // Get theme-specific shop pool
        if (Game.Data && Game.Data.Dungeons) {
            var theme = Game.Data.Dungeons.getThemeById(themeId);
            if (theme) shopPool = theme.shopPool;
        }

        // Generate 4-6 items for sale
        var itemCount = 4 + Math.floor(Math.random() * 3);

        for (var i = 0; i < itemCount; i++) {
            var item = null;
            var price = 0;

            if (shopPool.length > 0 && Math.random() < 0.6) {
                // Pick from theme pool
                var itemId = shopPool[Math.floor(Math.random() * shopPool.length)];
                var baseItem = Game.Data && Game.Data.Items ? Game.Data.Items.getById(itemId) : null;

                if (baseItem) {
                    if (baseItem.type === 'consumable') {
                        item = Object.assign({}, baseItem);
                        item.type = 'consumable';
                        price = baseItem.buyPrice || 50;
                    } else {
                        item = Game.Systems && Game.Systems.Equipment ?
                            Game.Systems.Equipment.generateItem(baseItem, floorLevel) :
                            Object.assign({ instanceId: 'shop_' + Date.now() + '_' + i }, baseItem);
                        price = this._calculatePrice(item);
                    }
                }
            } else {
                // Random equipment
                var rarity = this._shopRarityRoll(floorLevel);
                item = this._generateItem(rarity, floorLevel, 'shop');
                if (item) {
                    price = this._calculatePrice(item);
                }
            }

            if (item && price > 0) {
                inventory.push({ item: item, price: Math.round(price * (0.8 + Math.random() * 0.4)) });
            }
        }

        return inventory;
    };

    /**
     * Roll rarity for shop items.
     */
    LootTable.prototype._shopRarityRoll = function(floorLevel) {
        var roll = Math.random() * 100;
        var floorBonus = Math.min(20, floorLevel * 1.5);

        if (roll < 2 + floorBonus * 0.1) return 'epic';
        if (roll < 15 + floorBonus) return 'rare';
        if (roll < 40 + floorBonus) return 'uncommon';
        return 'common';
    };

    /**
     * Calculate price for an item.
     */
    LootTable.prototype._calculatePrice = function(item) {
        if (!item) return 50;
        var rarityMult = { common: 1, uncommon: 2.5, rare: 6, epic: 15, legendary: 50 };
        var base = 30;
        var mult = rarityMult[item.rarity] || 1;
        var floorMult = 1 + (item.floorFound || 1) * 0.1;
        return Math.round(base * mult * floorMult);
    };

    /**
     * Weighted random selection.
     */
    LootTable.prototype._weightedRoll = function(weights) {
        var total = 0;
        for (var key in weights) {
            total += weights[key];
        }

        var roll = Math.random() * total;
        var cumulative = 0;

        for (var rarity in weights) {
            cumulative += weights[rarity];
            if (roll <= cumulative) return rarity;
        }

        return 'common';
    };

    /**
     * Build rarity pool for fast selection.
     */
    LootTable.prototype._buildRarityPool = function(weights) {
        var pool = [];
        for (var rarity in weights) {
            for (var i = 0; i < weights[rarity]; i++) {
                pool.push(rarity);
            }
        }
        return pool;
    };

    Game.Loot = new LootTable();

    // Add shop item generation convenience method
    Game.Loot.generateShopItems = function(count) {
        count = count || 3;
        var items = [];
        var floor = (Game.State && Game.State.run) ? Game.State.run.floor || 1 : 1;
        for (var i = 0; i < count; i++) {
            var rarity = Math.random() < 0.3 ? 'uncommon' : 'common';
            var item = this._generateItem(rarity, floor, 'shop');
            if (item) {
                item.price = item.price || Math.floor((item.rarity === 'uncommon' ? 150 : 80) * (1 + floor * 0.1));
                items.push(item);
            } else {
                items.push({
                    name: '回復薬',
                    price: 50 + floor * 10,
                    type: 'consumable',
                    rarity: 'common',
                    stats: { HP: 30 + floor * 5 }
                });
            }
        }
        return items;
    };

})();
