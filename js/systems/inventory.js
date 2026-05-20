/**
 * @fileoverview Inventory management system for Infinity Dungeon.
 * Manages item storage, consumable usage, sorting, and full inventory handling.
 */
'use strict';

window.Game = window.Game || {};
window.Game.Systems = window.Game.Systems || {};

(function() {

    var MAX_SLOTS = 20;
    var MAX_STACK = 5;

    var ITEM_TYPE = { EQUIPMENT: 'equipment', CONSUMABLE: 'consumable', MATERIAL: 'material' };
    var SORT_MODE = { TYPE: 'type', RARITY: 'rarity', NAME: 'name' };

    /**
     * Inventory class manages the player's item storage.
     */
    function Inventory() {
        this.slots = [];
        this.maxSlots = MAX_SLOTS;
    }

    /**
     * Add an item to inventory.
     * @param {object} item - Item to add
     * @returns {boolean} True if added successfully
     */
    Inventory.prototype.addItem = function(item) {
        // If consumable, try to stack
        if (item.type === ITEM_TYPE.CONSUMABLE) {
            var existingSlot = this._findStackableSlot(item);
            if (existingSlot !== null) {
                this.slots[existingSlot].quantity++;
                return true;
            }
        }

        // Check if inventory is full
        if (this.slots.length >= this.maxSlots) {
            return false;
        }

        // Add as new slot
        var entry = {
            item: item,
            quantity: 1,
            type: item.type || ITEM_TYPE.EQUIPMENT
        };

        this.slots.push(entry);
        return true;
    };

    /**
     * Remove an item from inventory by slot index.
     * @param {number} slotIndex - Slot to remove from
     * @param {number} [quantity] - Amount to remove (default: 1 for consumables, all for equipment)
     * @returns {object|null} Removed item or null
     */
    Inventory.prototype.removeItem = function(slotIndex, quantity) {
        if (slotIndex < 0 || slotIndex >= this.slots.length) return null;

        var slot = this.slots[slotIndex];
        quantity = quantity || 1;

        if (slot.type === ITEM_TYPE.CONSUMABLE && slot.quantity > quantity) {
            slot.quantity -= quantity;
            return slot.item;
        }

        // Remove entire slot
        var removed = this.slots.splice(slotIndex, 1)[0];
        return removed ? removed.item : null;
    };

    /**
     * Use a consumable item.
     * @param {number} slotIndex - Slot of the consumable
     * @param {Character} character - Character to apply effect to
     * @returns {object|null} Effect result or null if cannot use
     */
    Inventory.prototype.useConsumable = function(slotIndex, character) {
        if (slotIndex < 0 || slotIndex >= this.slots.length) return null;

        var slot = this.slots[slotIndex];
        if (slot.type !== ITEM_TYPE.CONSUMABLE) return null;

        var item = slot.item;
        var effect = item.effect;
        var result = { item: item, effectApplied: false, message: '' };

        switch (effect.type) {
            case 'heal':
                if (effect.target === 'hp' || effect.target === 'both') {
                    var healAmount = effect.isPercent ? character.heal(effect.value, true) : character.heal(effect.value);
                    result.message = 'HPを' + healAmount + '回復した';
                    result.effectApplied = true;
                }
                if (effect.target === 'mp' || effect.target === 'both') {
                    var mpAmount = effect.isPercent ? Math.round(character.getMaxMP() * effect.value) : effect.value;
                    character.restoreMP(mpAmount);
                    result.message += (result.message ? '。' : '') + 'MPを' + mpAmount + '回復した';
                    result.effectApplied = true;
                }
                break;

            case 'cure':
                character.debuffs = [];
                result.message = '状態異常を回復した';
                result.effectApplied = true;
                break;

            case 'regen':
                character.addBuff({
                    name: item.name,
                    stat: 'regen',
                    value: effect.value,
                    duration: effect.duration
                });
                result.message = '回復効果を付与した';
                result.effectApplied = true;
                break;

            case 'buff':
                character.addBuff({
                    name: item.name,
                    stat: 'allStats',
                    value: effect.value,
                    duration: effect.duration
                });
                result.message = '全ステータスが' + Math.round(effect.value * 100) + '%上昇した';
                result.effectApplied = true;
                break;

            case 'damage':
                // Damage items return damage info to be applied by combat system
                result.damage = effect.value;
                result.element = effect.element;
                result.target = effect.target;
                result.message = item.name + 'を使用した';
                result.effectApplied = true;
                break;
        }

        // Consume the item
        if (result.effectApplied) {
            slot.quantity--;
            if (slot.quantity <= 0) {
                this.slots.splice(slotIndex, 1);
            }
        }

        return result;
    };

    /**
     * Get item at slot index.
     * @param {number} slotIndex
     * @returns {object|null} Slot entry { item, quantity, type }
     */
    Inventory.prototype.getSlot = function(slotIndex) {
        return this.slots[slotIndex] || null;
    };

    /**
     * Get all items.
     * @returns {Array}
     */
    Inventory.prototype.getAll = function() {
        return this.slots.slice();
    };

    /**
     * Get items by type.
     * @param {string} type - Item type filter
     * @returns {Array}
     */
    Inventory.prototype.getByType = function(type) {
        return this.slots.filter(function(slot) { return slot.type === type; });
    };

    /**
     * Sort inventory.
     * @param {string} mode - Sort mode: 'type', 'rarity', 'name'
     */
    Inventory.prototype.sort = function(mode) {
        var rarityOrder = { legendary: 0, epic: 1, rare: 2, uncommon: 3, common: 4 };
        var typeOrder = { equipment: 0, consumable: 1, material: 2 };

        switch (mode) {
            case SORT_MODE.TYPE:
                this.slots.sort(function(a, b) {
                    var typeA = typeOrder[a.type] || 99;
                    var typeB = typeOrder[b.type] || 99;
                    return typeA - typeB;
                });
                break;

            case SORT_MODE.RARITY:
                this.slots.sort(function(a, b) {
                    var rarA = rarityOrder[a.item.rarity] || 99;
                    var rarB = rarityOrder[b.item.rarity] || 99;
                    return rarA - rarB;
                });
                break;

            case SORT_MODE.NAME:
                this.slots.sort(function(a, b) {
                    return (a.item.name || '').localeCompare(b.item.name || '', 'ja');
                });
                break;
        }
    };

    /**
     * Check if inventory is full.
     * @returns {boolean}
     */
    Inventory.prototype.isFull = function() {
        return this.slots.length >= this.maxSlots;
    };

    /**
     * Get number of used slots.
     * @returns {number}
     */
    Inventory.prototype.getUsedSlots = function() {
        return this.slots.length;
    };

    /**
     * Get number of free slots.
     * @returns {number}
     */
    Inventory.prototype.getFreeSlots = function() {
        return this.maxSlots - this.slots.length;
    };

    /**
     * Find a specific item by ID.
     * @param {string} itemId - Base item ID
     * @returns {number} Slot index or -1
     */
    Inventory.prototype.findItem = function(itemId) {
        for (var i = 0; i < this.slots.length; i++) {
            var item = this.slots[i].item;
            if (item.id === itemId || item.baseId === itemId || item.instanceId === itemId) {
                return i;
            }
        }
        return -1;
    };

    /**
     * Discard an item.
     * @param {number} slotIndex - Slot to discard
     * @returns {object|null} Discarded item
     */
    Inventory.prototype.discard = function(slotIndex) {
        if (slotIndex < 0 || slotIndex >= this.slots.length) return null;
        var removed = this.slots.splice(slotIndex, 1)[0];
        return removed ? removed.item : null;
    };

    /**
     * Serialize inventory state.
     */
    Inventory.prototype.serialize = function() {
        return {
            slots: this.slots.map(function(slot) {
                return {
                    item: slot.item,
                    quantity: slot.quantity,
                    type: slot.type
                };
            })
        };
    };

    /**
     * Deserialize inventory state.
     */
    Inventory.deserialize = function(data) {
        var inv = new Inventory();
        if (data && data.slots) {
            inv.slots = data.slots.map(function(slot) {
                return {
                    item: slot.item,
                    quantity: slot.quantity || 1,
                    type: slot.type || ITEM_TYPE.EQUIPMENT
                };
            });
        }
        return inv;
    };

    // Internal methods

    Inventory.prototype._findStackableSlot = function(item) {
        for (var i = 0; i < this.slots.length; i++) {
            var slot = this.slots[i];
            if (slot.type === ITEM_TYPE.CONSUMABLE &&
                slot.item.id === item.id &&
                slot.quantity < (item.stackMax || MAX_STACK)) {
                return i;
            }
        }
        return null;
    };

    Game.Systems.Inventory = Inventory;
    Game.Systems.ITEM_TYPE = ITEM_TYPE;
    Game.Systems.SORT_MODE = SORT_MODE;

})();
