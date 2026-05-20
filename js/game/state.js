/**
 * @fileoverview Central game state manager for Infinity Dungeon.
 * Manages game states, transitions, run state, and persistent state.
 */
'use strict';

window.Game = window.Game || {};

(function() {

    var STATES = {
        TITLE: 'TITLE',
        HUB: 'HUB',
        DUNGEON_EXPLORE: 'DUNGEON_EXPLORE',
        COMBAT: 'COMBAT',
        SHOP: 'SHOP',
        REST: 'REST',
        INVENTORY: 'INVENTORY',
        SKILL_TREE: 'SKILL_TREE',
        GAME_OVER: 'GAME_OVER',
        VICTORY: 'VICTORY'
    };

    /**
     * GameState class - central state machine and data store.
     */
    function GameState() {
        this.currentState = STATES.TITLE;
        this.previousState = null;
        this._stateHandlers = {};
        this._listeners = [];

        // Run state (reset each dungeon run)
        this.run = null;

        // Persistent state (saved between runs)
        this.persistent = {
            progression: null,
            achievements: null,
            settings: {
                musicVolume: 0.7,
                sfxVolume: 1.0,
                autoSave: true,
                language: 'ja'
            }
        };

        // Transient state (not saved)
        this.transient = {
            shopInventory: null,
            combatData: null,
            selectedItem: null,
            menuOpen: false
        };

        this._initialized = false;
    }

    /**
     * Initialize game state, load saves.
     */
    GameState.prototype.init = function() {
        if (this._initialized) return;

        // Load persistent data
        this._loadPersistentState();
        this._initialized = true;
    };

    /**
     * Register state enter/exit handlers.
     * @param {string} state - State name
     * @param {object} handlers - { enter: fn, exit: fn, update: fn }
     */
    GameState.prototype.registerState = function(state, handlers) {
        this._stateHandlers[state] = handlers;
    };

    /**
     * Transition to a new state.
     * @param {string} newState - Target state
     * @param {object} [data] - Data to pass to enter handler
     * @returns {boolean} True if transition successful
     */
    GameState.prototype.transition = function(newState, data) {
        if (!STATES[newState]) return false;
        if (newState === this.currentState) return false;

        var oldState = this.currentState;

        // Exit current state
        var exitHandler = this._stateHandlers[oldState];
        if (exitHandler && exitHandler.exit) {
            exitHandler.exit(data);
        }

        // Update state
        this.previousState = oldState;
        this.currentState = newState;

        // Enter new state
        var enterHandler = this._stateHandlers[newState];
        if (enterHandler && enterHandler.enter) {
            enterHandler.enter(data);
        }

        // Notify listeners
        this._notifyListeners(oldState, newState, data);

        // Auto-save on transition
        if (this.persistent.settings.autoSave) {
            this.save();
        }

        return true;
    };

    /**
     * Add state change listener.
     * @param {function} callback - Called with (oldState, newState, data)
     */
    GameState.prototype.onStateChange = function(callback) {
        this._listeners.push(callback);
    };

    /**
     * Start a new dungeon run.
     * @param {string} classId - Character class to use
     * @param {number} [seed] - Optional seed for daily challenge
     */
    GameState.prototype.startRun = function(classId, seed) {
        var Character = Game.Systems.Character;
        var Inventory = Game.Systems.Inventory;
        var SkillTree = Game.Systems.SkillTree;
        var Equipment = Game.Systems.Equipment;

        var character = new Character(classId);
        var equipment = new Equipment(character);
        var inventory = new Inventory();
        var skillTree = new SkillTree(classId);

        // Apply training ground bonus
        if (this.persistent.progression) {
            var trainingBonus = this.persistent.progression.getTrainingBonus();
            if (trainingBonus > 0) {
                character.baseStats.HP = Math.round(character.baseStats.HP * (1 + trainingBonus));
                character.baseStats.MP = Math.round(character.baseStats.MP * (1 + trainingBonus));
                character.baseStats.ATK = Math.round(character.baseStats.ATK * (1 + trainingBonus));
                character.baseStats.DEF = Math.round(character.baseStats.DEF * (1 + trainingBonus));
                character.baseStats.SPD = Math.round(character.baseStats.SPD * (1 + trainingBonus));
                character.hp = character.getMaxHP();
                character.mp = character.getMaxMP();
            }

            // Add starting items from potion shop
            var startItems = this.persistent.progression.getStartingItems();
            startItems.forEach(function(startItem) {
                var itemData = Game.Data && Game.Data.Items ? Game.Data.Items.getById(startItem.id) : null;
                if (itemData) {
                    for (var i = 0; i < startItem.qty; i++) {
                        var consumable = Object.assign({}, itemData);
                        consumable.type = 'consumable';
                        inventory.addItem(consumable);
                    }
                }
            });

            // Record run start
            this.persistent.progression.recordStat('totalRuns', 1);
        }

        this.run = {
            floor: 1,
            currentRoom: null,
            roomsExplored: 0,
            goldEarned: 0,
            itemsFound: 0,
            killCount: 0,
            bossKillCount: 0,
            highestCombo: 0,
            noDamageThisCombat: true,
            startTime: Date.now(),
            seed: seed || Date.now(),
            character: character,
            equipment: equipment,
            inventory: inventory,
            skillTree: skillTree,
            dungeon: null,
            currentFloorData: null
        };

        return this.run;
    };

    /**
     * End current run (game over or victory).
     * @param {boolean} victory - True if run was successful
     */
    GameState.prototype.endRun = function(victory) {
        if (!this.run) return;

        var prog = this.persistent.progression;
        if (prog) {
            // Transfer run gold to persistent
            prog.addGold(this.run.goldEarned);

            // Update stats
            prog.updateHighestFloor(this.run.floor);
            prog.recordStat('totalKills', this.run.killCount);
            prog.recordStat('totalBossKills', this.run.bossKillCount);
            prog.recordStat('totalRoomsExplored', this.run.roomsExplored);
            prog.recordStat('totalItemsFound', this.run.itemsFound);
            prog.recordStat('highestCombo', this.run.highestCombo);

            var runDuration = Date.now() - this.run.startTime;
            prog.recordStat('longestRun', runDuration);

            if (!victory) {
                prog.stats.totalDeaths++;
            }
        }

        // Check achievements
        if (this.persistent.achievements) {
            this.persistent.achievements.checkAll();
        }

        // Save after run ends
        this.save();
    };

    /**
     * Check if there is a saved game to continue.
     * @returns {boolean}
     */
    GameState.prototype.hasSaveData = function() {
        if (Game.Utils && Game.Utils.Storage) {
            return Game.Utils.Storage.has('infinity_dungeon_save');
        }
        return false;
    };

    /**
     * Save game state.
     */
    GameState.prototype.save = function() {
        if (!Game.Utils || !Game.Utils.Storage) return;

        var saveData = {
            version: 1,
            timestamp: Date.now(),
            currentState: this.currentState,
            persistent: {
                progression: this.persistent.progression ? this.persistent.progression.serialize() : null,
                achievements: this.persistent.achievements ? this.persistent.achievements.serialize() : null,
                settings: this.persistent.settings
            },
            run: this.run ? this._serializeRun() : null
        };

        Game.Utils.Storage.save('infinity_dungeon_save', saveData);
    };

    /**
     * Load game state.
     * @returns {boolean} True if loaded successfully
     */
    GameState.prototype.load = function() {
        if (!Game.Utils || !Game.Utils.Storage) return false;

        var saveData = Game.Utils.Storage.load('infinity_dungeon_save');
        if (!saveData) return false;

        try {
            // Restore persistent state
            if (saveData.persistent) {
                if (saveData.persistent.progression) {
                    this.persistent.progression = Game.Systems.Progression.deserialize(saveData.persistent.progression);
                }
                if (saveData.persistent.achievements) {
                    this.persistent.achievements = Game.Systems.Achievements.deserialize(
                        saveData.persistent.achievements,
                        this.persistent.progression
                    );
                }
                if (saveData.persistent.settings) {
                    this.persistent.settings = saveData.persistent.settings;
                }
            }

            // Restore run state if exists
            if (saveData.run) {
                this._deserializeRun(saveData.run);
            }

            return true;
        } catch (e) {
            console.error('Save data corrupted:', e);
            return false;
        }
    };

    /**
     * Delete save data (new game).
     */
    GameState.prototype.deleteSave = function() {
        if (Game.Utils && Game.Utils.Storage) {
            Game.Utils.Storage.remove('infinity_dungeon_save');
        }
        this.run = null;
        this.persistent.progression = new Game.Systems.Progression();
        this.persistent.achievements = new Game.Systems.Achievements(this.persistent.progression);
    };

    /**
     * Get current state name.
     * @returns {string}
     */
    GameState.prototype.getState = function() {
        return this.currentState;
    };

    /**
     * Check if in a specific state.
     * @param {string} state
     * @returns {boolean}
     */
    GameState.prototype.isState = function(state) {
        return this.currentState === state;
    };

    /**
     * Update current state (called each frame).
     * @param {number} dt - Delta time in seconds
     */
    GameState.prototype.update = function(dt) {
        var handler = this._stateHandlers[this.currentState];
        if (handler && handler.update) {
            handler.update(dt);
        }
    };

    // Internal methods

    GameState.prototype._loadPersistentState = function() {
        // Try to load save
        if (!this.load()) {
            // New game - create fresh progression
            this.persistent.progression = new Game.Systems.Progression();
            this.persistent.achievements = new Game.Systems.Achievements(this.persistent.progression);
        }
    };

    GameState.prototype._serializeRun = function() {
        if (!this.run) return null;
        return {
            floor: this.run.floor,
            roomsExplored: this.run.roomsExplored,
            goldEarned: this.run.goldEarned,
            itemsFound: this.run.itemsFound,
            killCount: this.run.killCount,
            bossKillCount: this.run.bossKillCount,
            highestCombo: this.run.highestCombo,
            startTime: this.run.startTime,
            seed: this.run.seed,
            character: this.run.character ? this.run.character.serialize() : null,
            equipment: this.run.equipment ? this.run.equipment.serialize() : null,
            inventory: this.run.inventory ? this.run.inventory.serialize() : null,
            skillTree: this.run.skillTree ? this.run.skillTree.serialize() : null,
            currentFloorData: this.run.currentFloorData
        };
    };

    GameState.prototype._deserializeRun = function(data) {
        if (!data) return;

        var character = data.character ? Game.Systems.Character.deserialize(data.character) : null;
        var equipment = character ? new Game.Systems.Equipment(character) : null;
        if (equipment && data.equipment) {
            equipment.deserialize(data.equipment);
        }
        var inventory = data.inventory ? Game.Systems.Inventory.deserialize(data.inventory) : null;
        var skillTree = data.skillTree ? Game.Systems.SkillTree.deserialize(data.skillTree) : null;

        this.run = {
            floor: data.floor || 1,
            currentRoom: null,
            roomsExplored: data.roomsExplored || 0,
            goldEarned: data.goldEarned || 0,
            itemsFound: data.itemsFound || 0,
            killCount: data.killCount || 0,
            bossKillCount: data.bossKillCount || 0,
            highestCombo: data.highestCombo || 0,
            noDamageThisCombat: true,
            startTime: data.startTime || Date.now(),
            seed: data.seed || Date.now(),
            character: character,
            equipment: equipment,
            inventory: inventory,
            skillTree: skillTree,
            dungeon: null,
            currentFloorData: data.currentFloorData || null
        };
    };

    GameState.prototype._notifyListeners = function(oldState, newState, data) {
        for (var i = 0; i < this._listeners.length; i++) {
            this._listeners[i](oldState, newState, data);
        }
    };

    // Export
    Game.State = new GameState();
    Game.STATES = STATES;

})();
