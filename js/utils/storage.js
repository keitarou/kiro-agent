/**
 * @fileoverview LocalStorage wrapper with save/load, auto-save, migration support.
 * Provides reliable persistence for game state with error handling.
 */
'use strict';

window.Game = window.Game || {};
window.Game.Utils = window.Game.Utils || {};

(function() {
    var STORAGE_KEY = 'infinity_dungeon_save';
    var SETTINGS_KEY = 'infinity_dungeon_settings';
    var SAVE_VERSION = 1;
    var AUTO_SAVE_INTERVAL = 30000; // 30 seconds
    var autoSaveTimer = null;

    /**
     * Check if LocalStorage is available.
     * @returns {boolean}
     */
    function isAvailable() {
        try {
            var test = '__storage_test__';
            localStorage.setItem(test, test);
            localStorage.removeItem(test);
            return true;
        } catch (e) {
            return false;
        }
    }

    /**
     * Save data to localStorage with error handling.
     * @param {string} key - Storage key
     * @param {*} data - Data to serialize and store
     * @returns {boolean} Success status
     */
    function setItem(key, data) {
        if (!isAvailable()) {
            console.warn('[Storage] LocalStorage is not available');
            return false;
        }
        try {
            var serialized = JSON.stringify(data);
            localStorage.setItem(key, serialized);
            return true;
        } catch (e) {
            if (e.name === 'QuotaExceededError' || e.code === 22) {
                console.error('[Storage] Storage quota exceeded');
                onQuotaExceeded();
            } else {
                console.error('[Storage] Error saving data:', e.message);
            }
            return false;
        }
    }

    /**
     * Load data from localStorage.
     * @param {string} key - Storage key
     * @param {*} [defaultValue=null] - Default value if key not found
     * @returns {*} Parsed data or default value
     */
    function getItem(key, defaultValue) {
        if (!isAvailable()) {
            return defaultValue !== undefined ? defaultValue : null;
        }
        try {
            var raw = localStorage.getItem(key);
            if (raw === null) {
                return defaultValue !== undefined ? defaultValue : null;
            }
            return JSON.parse(raw);
        } catch (e) {
            console.error('[Storage] Error loading data:', e.message);
            return defaultValue !== undefined ? defaultValue : null;
        }
    }

    /**
     * Remove an item from localStorage.
     * @param {string} key
     */
    function removeItem(key) {
        if (!isAvailable()) return;
        try {
            localStorage.removeItem(key);
        } catch (e) {
            console.error('[Storage] Error removing item:', e.message);
        }
    }

    /**
     * Handle quota exceeded by attempting to free space.
     */
    function onQuotaExceeded() {
        // Try to remove old backups
        try {
            localStorage.removeItem(STORAGE_KEY + '_backup');
            console.info('[Storage] Freed space by removing backup');
        } catch (e) {
            // Nothing we can do
        }
    }

    /**
     * Save the full game state.
     * @param {Object} gameState - Complete game state object
     * @returns {boolean} Success status
     */
    function saveGame(gameState) {
        var saveData = {
            version: SAVE_VERSION,
            timestamp: Date.now(),
            data: gameState
        };

        // Create backup of previous save before overwriting
        var existing = localStorage.getItem(STORAGE_KEY);
        if (existing) {
            try {
                localStorage.setItem(STORAGE_KEY + '_backup', existing);
            } catch (e) {
                // Backup failed, continue with save anyway
            }
        }

        var result = setItem(STORAGE_KEY, saveData);
        if (result) {
            console.info('[Storage] Game saved at', new Date().toLocaleTimeString());
        }
        return result;
    }

    /**
     * Load the game state.
     * @returns {Object|null} Game state or null if no save exists
     */
    function loadGame() {
        var saveData = getItem(STORAGE_KEY);
        if (!saveData) {
            return null;
        }

        // Run migrations if needed
        if (saveData.version !== undefined && saveData.version < SAVE_VERSION) {
            saveData = migrate(saveData);
        }

        return saveData.data || null;
    }

    /**
     * Check if a save file exists.
     * @returns {boolean}
     */
    function hasSave() {
        if (!isAvailable()) return false;
        return localStorage.getItem(STORAGE_KEY) !== null;
    }

    /**
     * Delete the save file.
     * @returns {boolean}
     */
    function deleteSave() {
        removeItem(STORAGE_KEY);
        removeItem(STORAGE_KEY + '_backup');
        console.info('[Storage] Save deleted');
        return true;
    }

    /**
     * Get save metadata without loading full state.
     * @returns {Object|null} Metadata (version, timestamp) or null
     */
    function getSaveInfo() {
        var saveData = getItem(STORAGE_KEY);
        if (!saveData) return null;
        return {
            version: saveData.version,
            timestamp: saveData.timestamp,
            date: new Date(saveData.timestamp).toLocaleString('ja-JP')
        };
    }

    /**
     * Migrate save data from older versions.
     * @param {Object} saveData - Save data with version number
     * @returns {Object} Migrated save data
     */
    function migrate(saveData) {
        var version = saveData.version || 0;
        console.info('[Storage] Migrating save from version', version, 'to', SAVE_VERSION);

        // Future migrations go here
        // if (version < 2) { ... migrate to v2 ... }

        saveData.version = SAVE_VERSION;
        return saveData;
    }

    /**
     * Save game settings (volume, controls, etc).
     * @param {Object} settings
     * @returns {boolean}
     */
    function saveSettings(settings) {
        return setItem(SETTINGS_KEY, settings);
    }

    /**
     * Load game settings.
     * @param {Object} [defaults] - Default settings
     * @returns {Object}
     */
    function loadSettings(defaults) {
        var settings = getItem(SETTINGS_KEY);
        if (!settings && defaults) return defaults;
        if (settings && defaults) {
            // Merge with defaults for any missing keys
            var merged = {};
            var key;
            for (key in defaults) {
                if (defaults.hasOwnProperty(key)) {
                    merged[key] = defaults[key];
                }
            }
            for (key in settings) {
                if (settings.hasOwnProperty(key)) {
                    merged[key] = settings[key];
                }
            }
            return merged;
        }
        return settings || {};
    }

    /**
     * Start auto-save timer.
     * @param {function} getStateFn - Function that returns current game state
     */
    function startAutoSave(getStateFn) {
        stopAutoSave();
        autoSaveTimer = setInterval(function() {
            if (typeof getStateFn === 'function') {
                var state = getStateFn();
                if (state) {
                    saveGame(state);
                }
            }
        }, AUTO_SAVE_INTERVAL);
        console.info('[Storage] Auto-save started (every ' + (AUTO_SAVE_INTERVAL / 1000) + 's)');
    }

    /**
     * Stop auto-save timer.
     */
    function stopAutoSave() {
        if (autoSaveTimer) {
            clearInterval(autoSaveTimer);
            autoSaveTimer = null;
        }
    }

    /**
     * Export save as a downloadable string (for backup).
     * @returns {string|null} Base64 encoded save data
     */
    function exportSave() {
        var raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return null;
        try {
            return btoa(encodeURIComponent(raw));
        } catch (e) {
            console.error('[Storage] Export failed:', e.message);
            return null;
        }
    }

    /**
     * Import save from encoded string.
     * @param {string} encoded - Base64 encoded save data
     * @returns {boolean} Success status
     */
    function importSave(encoded) {
        try {
            var raw = decodeURIComponent(atob(encoded));
            var parsed = JSON.parse(raw);
            if (!parsed || !parsed.version) {
                console.error('[Storage] Invalid save data format');
                return false;
            }
            localStorage.setItem(STORAGE_KEY, raw);
            console.info('[Storage] Save imported successfully');
            return true;
        } catch (e) {
            console.error('[Storage] Import failed:', e.message);
            return false;
        }
    }

    /**
     * Get approximate storage usage.
     * @returns {{used: number, quota: number, percentage: number}}
     */
    function getStorageUsage() {
        var used = 0;
        try {
            for (var key in localStorage) {
                if (localStorage.hasOwnProperty(key)) {
                    used += localStorage.getItem(key).length * 2; // UTF-16
                }
            }
        } catch (e) {
            // Ignore
        }
        var quota = 5 * 1024 * 1024; // Approximate 5MB limit
        return {
            used: used,
            quota: quota,
            percentage: Math.round((used / quota) * 100)
        };
    }

    // Export to namespace
    window.Game.Utils.Storage = {
        isAvailable: isAvailable,
        setItem: setItem,
        getItem: getItem,
        removeItem: removeItem,
        saveGame: saveGame,
        loadGame: loadGame,
        hasSave: hasSave,
        deleteSave: deleteSave,
        getSaveInfo: getSaveInfo,
        saveSettings: saveSettings,
        loadSettings: loadSettings,
        startAutoSave: startAutoSave,
        stopAutoSave: stopAutoSave,
        exportSave: exportSave,
        importSave: importSave,
        getStorageUsage: getStorageUsage
    };
})();
