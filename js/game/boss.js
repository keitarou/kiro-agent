/**
 * @fileoverview Boss Encounter System.
 * Extends Enemy with phase-based mechanics, special board effects,
 * dramatic intro/defeat animations, and unique boss abilities.
 */
'use strict';

window.Game = window.Game || {};
window.Game.Boss = window.Game.Boss || {};

(function() {
    /** Phase thresholds (HP percentage) */
    var PHASE_THRESHOLDS = [1.0, 0.75, 0.5, 0.25];

    /** Boss state */
    var activeBoss = null;
    var introPlaying = false;
    var introTimer = 0;
    var introPhase = 0;
    var defeatPlaying = false;
    var defeatTimer = 0;

    /**
     * Boss definitions with phases and special mechanics.
     */
    var BOSS_DATA = {
        stone_golem: {
            id: 'boss_stone_golem',
            name: 'ストーンゴーレム',
            nameEN: 'Stone Golem',
            floor: 5,
            element: 'earth',
            baseHP: 300,
            baseATK: 15,
            baseDEF: 12,
            speed: 0.7,
            isBoss: true,
            spriteData: { color: '#886644', shape: 'square', accentColor: '#cc9966' },
            description: '古代遺跡を守る巨大な岩の守護者',
            phases: [
                {
                    patterns: [
                        { type: 'basic_attack', weight: 4 },
                        { type: 'heavy_attack', weight: 2 },
                        { type: 'buff_self', weight: 1 }
                    ],
                    mechanic: null
                },
                {
                    patterns: [
                        { type: 'basic_attack', weight: 3 },
                        { type: 'heavy_attack', weight: 3 },
                        { type: 'buff_self', weight: 2 }
                    ],
                    mechanic: 'lock_gems'
                },
                {
                    patterns: [
                        { type: 'heavy_attack', weight: 4 },
                        { type: 'basic_attack', weight: 2 },
                        { type: 'buff_self', weight: 2 }
                    ],
                    mechanic: 'lock_gems'
                },
                {
                    patterns: [
                        { type: 'heavy_attack', weight: 5 },
                        { type: 'buff_self', weight: 3 }
                    ],
                    mechanic: 'lock_gems'
                }
            ],
            drops: [
                { itemId: 'earth_crystal', rate: 1.0 },
                { itemId: 'golem_core', rate: 0.5 },
                { itemId: 'epic_armor_earth', rate: 0.2 }
            ]
        },
        sea_serpent: {
            id: 'boss_sea_serpent',
            name: 'シーサーペント',
            nameEN: 'Sea Serpent',
            floor: 10,
            element: 'water',
            baseHP: 500,
            baseATK: 20,
            baseDEF: 8,
            speed: 1.2,
            isBoss: true,
            spriteData: { color: '#2266aa', shape: 'diamond', accentColor: '#66ccff' },
            description: '深海に潜む巨大な海蛇',
            phases: [
                {
                    patterns: [
                        { type: 'basic_attack', weight: 3 },
                        { type: 'elemental_attack', weight: 3 },
                        { type: 'debuff_player', weight: 1 }
                    ],
                    mechanic: null
                },
                {
                    patterns: [
                        { type: 'elemental_attack', weight: 4 },
                        { type: 'basic_attack', weight: 2 },
                        { type: 'debuff_player', weight: 2 }
                    ],
                    mechanic: 'flood_column'
                },
                {
                    patterns: [
                        { type: 'elemental_attack', weight: 4 },
                        { type: 'heavy_attack', weight: 3 },
                        { type: 'heal_self', weight: 2 }
                    ],
                    mechanic: 'flood_column'
                },
                {
                    patterns: [
                        { type: 'heavy_attack', weight: 4 },
                        { type: 'elemental_attack', weight: 4 },
                        { type: 'heal_self', weight: 2 }
                    ],
                    mechanic: 'flood_column'
                }
            ],
            drops: [
                { itemId: 'water_crystal', rate: 1.0 },
                { itemId: 'serpent_scale', rate: 0.5 },
                { itemId: 'epic_weapon_water', rate: 0.2 }
            ]
        },
        thunder_dragon: {
            id: 'boss_thunder_dragon',
            name: 'サンダードラゴン',
            nameEN: 'Thunder Dragon',
            floor: 15,
            element: 'lightning',
            baseHP: 750,
            baseATK: 28,
            baseDEF: 10,
            speed: 1.5,
            isBoss: true,
            spriteData: { color: '#cccc00', shape: 'triangle', accentColor: '#ffff88' },
            description: '雷雲を纏う古代竜',
            phases: [
                {
                    patterns: [
                        { type: 'basic_attack', weight: 3 },
                        { type: 'elemental_attack', weight: 3 },
                        { type: 'buff_self', weight: 1 }
                    ],
                    mechanic: null
                },
                {
                    patterns: [
                        { type: 'elemental_attack', weight: 4 },
                        { type: 'basic_attack', weight: 2 },
                        { type: 'buff_self', weight: 2 }
                    ],
                    mechanic: 'lightning_strike'
                },
                {
                    patterns: [
                        { type: 'heavy_attack', weight: 3 },
                        { type: 'elemental_attack', weight: 4 },
                        { type: 'buff_self', weight: 2 }
                    ],
                    mechanic: 'lightning_strike'
                },
                {
                    patterns: [
                        { type: 'heavy_attack', weight: 5 },
                        { type: 'elemental_attack', weight: 4 },
                        { type: 'buff_self', weight: 3 }
                    ],
                    mechanic: 'lightning_strike'
                }
            ],
            drops: [
                { itemId: 'lightning_crystal', rate: 1.0 },
                { itemId: 'dragon_fang', rate: 0.5 },
                { itemId: 'epic_weapon_lightning', rate: 0.2 }
            ]
        },
        shadow_lord: {
            id: 'boss_shadow_lord',
            name: 'シャドウロード',
            nameEN: 'Shadow Lord',
            floor: 20,
            element: 'dark',
            baseHP: 1000,
            baseATK: 32,
            baseDEF: 15,
            speed: 1.0,
            isBoss: true,
            spriteData: { color: '#4a0066', shape: 'hexagon', accentColor: '#aa44ff' },
            description: '闇の王国を支配する魔王',
            phases: [
                {
                    patterns: [
                        { type: 'basic_attack', weight: 3 },
                        { type: 'debuff_player', weight: 2 },
                        { type: 'elemental_attack', weight: 2 }
                    ],
                    mechanic: null
                },
                {
                    patterns: [
                        { type: 'elemental_attack', weight: 3 },
                        { type: 'debuff_player', weight: 3 },
                        { type: 'heal_self', weight: 2 }
                    ],
                    mechanic: 'hide_gems'
                },
                {
                    patterns: [
                        { type: 'heavy_attack', weight: 3 },
                        { type: 'elemental_attack', weight: 3 },
                        { type: 'debuff_player', weight: 3 },
                        { type: 'heal_self', weight: 2 }
                    ],
                    mechanic: 'hide_gems'
                },
                {
                    patterns: [
                        { type: 'heavy_attack', weight: 5 },
                        { type: 'debuff_player', weight: 3 },
                        { type: 'heal_self', weight: 3 }
                    ],
                    mechanic: 'life_drain'
                }
            ],
            drops: [
                { itemId: 'dark_crystal', rate: 1.0 },
                { itemId: 'shadow_essence', rate: 0.5 },
                { itemId: 'legendary_weapon_dark', rate: 0.1 }
            ]
        },
        phoenix: {
            id: 'boss_phoenix',
            name: 'フェニックス',
            nameEN: 'Phoenix',
            floor: 25,
            element: 'fire',
            baseHP: 1200,
            baseATK: 35,
            baseDEF: 12,
            speed: 1.3,
            isBoss: true,
            spriteData: { color: '#ff4400', shape: 'diamond', accentColor: '#ffaa00' },
            description: '不死の炎を持つ伝説の鳥',
            hasResurrection: true,
            resurrected: false,
            phases: [
                {
                    patterns: [
                        { type: 'basic_attack', weight: 3 },
                        { type: 'elemental_attack', weight: 3 },
                        { type: 'buff_self', weight: 1 }
                    ],
                    mechanic: null
                },
                {
                    patterns: [
                        { type: 'elemental_attack', weight: 4 },
                        { type: 'basic_attack', weight: 2 },
                        { type: 'buff_self', weight: 2 }
                    ],
                    mechanic: 'burn_gems'
                },
                {
                    patterns: [
                        { type: 'heavy_attack', weight: 4 },
                        { type: 'elemental_attack', weight: 3 },
                        { type: 'buff_self', weight: 2 }
                    ],
                    mechanic: 'burn_gems'
                },
                {
                    patterns: [
                        { type: 'heavy_attack', weight: 5 },
                        { type: 'elemental_attack', weight: 5 },
                        { type: 'buff_self', weight: 3 }
                    ],
                    mechanic: 'burn_gems'
                }
            ],
            drops: [
                { itemId: 'fire_crystal', rate: 1.0 },
                { itemId: 'phoenix_feather', rate: 0.5 },
                { itemId: 'legendary_weapon_fire', rate: 0.1 }
            ]
        }
    };

    /**
     * Create a boss instance for a given floor.
     * @param {number} floor - Current floor number
     * @returns {Object|null} Boss instance or null if no boss on this floor
     */
    function createBoss(floor) {
        var bossData = null;
        for (var key in BOSS_DATA) {
            if (BOSS_DATA.hasOwnProperty(key) && BOSS_DATA[key].floor === floor) {
                bossData = BOSS_DATA[key];
                break;
            }
        }
        if (!bossData) return null;

        var boss = Game.Enemy.createEnemy(bossData, Math.max(1, floor - 2));
        boss.isBoss = true;
        boss.phases = bossData.phases;
        boss.currentPhase = 0;
        boss.patterns = bossData.phases[0].patterns;
        boss.hasResurrection = bossData.hasResurrection || false;
        boss.resurrected = bossData.resurrected || false;
        boss.mechanic = bossData.phases[0].mechanic;
        boss.mechanicTimer = 0;
        boss.mechanicActive = false;
        boss.lockedGems = [];
        boss.hiddenGems = [];
        boss.burningGems = [];

        activeBoss = boss;
        return boss;
    }

    /**
     * Get boss data for a specific floor.
     * @param {number} floor
     * @returns {Object|null}
     */
    function getBossForFloor(floor) {
        for (var key in BOSS_DATA) {
            if (BOSS_DATA.hasOwnProperty(key) && BOSS_DATA[key].floor === floor) {
                return BOSS_DATA[key];
            }
        }
        return null;
    }

    /**
     * Check if a floor has a boss encounter.
     * @param {number} floor
     * @returns {boolean}
     */
    function isBossFloor(floor) {
        return floor === 5 || floor === 10 || floor === 15 || floor === 20 || floor === 25;
    }

    /**
     * Check and trigger phase transition.
     * @param {Object} boss
     * @returns {boolean} Whether a phase change occurred
     */
    function checkPhaseTransition(boss) {
        if (!boss || !boss.phases) return false;
        var hpRatio = boss.hp / boss.maxHp;
        var newPhase = 0;

        for (var i = PHASE_THRESHOLDS.length - 1; i >= 0; i--) {
            if (hpRatio <= PHASE_THRESHOLDS[i] && i > 0) {
                newPhase = i;
            }
        }

        if (newPhase > boss.currentPhase) {
            boss.currentPhase = newPhase;
            if (boss.phases[newPhase]) {
                boss.patterns = boss.phases[newPhase].patterns;
                boss.mechanic = boss.phases[newPhase].mechanic;
                // Clear previous mechanics
                clearMechanics(boss);
            }

            // Phase transition effects
            Game.Engine.Renderer.startShake(12, 0.6);
            Game.Engine.Renderer.startFlash('#ff4400', 0.3, 0.5);
            Game.Engine.Audio.playBossSting();

            return true;
        }
        return false;
    }

    /**
     * Handle Phoenix resurrection mechanic.
     * @param {Object} boss
     * @returns {boolean} Whether resurrection occurred
     */
    function checkResurrection(boss) {
        if (!boss.hasResurrection || boss.resurrected) return false;
        if (boss.hp <= 0) {
            boss.resurrected = true;
            boss.hp = Math.floor(boss.maxHp * 0.5);
            boss.alive = true;
            boss.currentPhase = 2;
            boss.patterns = boss.phases[2].patterns;

            Game.Engine.Renderer.startFlash('#ff8800', 0.5, 0.7);
            Game.Engine.Renderer.startShake(15, 0.8);
            Game.Engine.Particles.emitSparkles(0, 0, 24, '#ff4400');
            Game.Engine.Audio.playBossSting();

            return true;
        }
        return false;
    }

    /**
     * Execute boss-specific mechanic each turn.
     * @param {Object} boss
     */
    function executeMechanic(boss) {
        if (!boss.mechanic) return;

        switch (boss.mechanic) {
            case 'lock_gems':
                lockRandomGems(boss, 2 + boss.currentPhase);
                break;
            case 'flood_column':
                floodRandomColumn(boss);
                break;
            case 'lightning_strike':
                lightningStrike(boss);
                break;
            case 'hide_gems':
                hideRandomGems(boss, 3 + boss.currentPhase);
                break;
            case 'burn_gems':
                burnRandomGems(boss, 2 + boss.currentPhase);
                break;
            case 'life_drain':
                lifeDrain(boss);
                break;
        }
    }

    /**
     * Lock random gems on the board (Stone Golem).
     * Locked gems cannot be swapped for 2 turns.
     * @param {Object} boss
     * @param {number} count
     */
    function lockRandomGems(boss, count) {
        // Unlock previously locked gems
        for (var i = 0; i < boss.lockedGems.length; i++) {
            var lg = boss.lockedGems[i];
            lg.turns--;
            if (lg.turns <= 0) {
                Game.Puzzle.setGemLocked(lg.col, lg.row, false);
                boss.lockedGems.splice(i, 1);
                i--;
            }
        }

        // Lock new random gems
        for (var j = 0; j < count; j++) {
            var col = Math.floor(Math.random() * 6);
            var row = Math.floor(Math.random() * 6);
            Game.Puzzle.setGemLocked(col, row, true);
            boss.lockedGems.push({ col: col, row: row, turns: 2 });
        }
    }

    /**
     * Flood a random column with water gems (Sea Serpent).
     * @param {Object} boss
     */
    function floodRandomColumn(boss) {
        var col = Math.floor(Math.random() * 6);
        Game.Puzzle.convertColumn(col, Game.Puzzle.GEM_TYPES.WATER);

        var info = Game.Puzzle.getGridInfo();
        for (var r = 0; r < 6; r++) {
            var px = info.x + col * info.cellSize + info.cellSize / 2;
            var py = info.y + r * info.cellSize + info.cellSize / 2;
            Game.Engine.Particles.emitGemExplosion(px, py, '#4444ff', 3);
        }
    }

    /**
     * Random lightning strikes on gems (Thunder Dragon).
     * Damages random gems and damages player slightly.
     * @param {Object} boss
     */
    function lightningStrike(boss) {
        var strikes = 2 + boss.currentPhase;
        for (var i = 0; i < strikes; i++) {
            var col = Math.floor(Math.random() * 6);
            var row = Math.floor(Math.random() * 6);
            var info = Game.Puzzle.getGridInfo();
            var px = info.x + col * info.cellSize + info.cellSize / 2;
            var py = info.y + row * info.cellSize + info.cellSize / 2;
            Game.Engine.Particles.emitImpact(px, py, '#ffff00');
        }
        Game.Engine.Renderer.startFlash('#ffff44', 0.15, 0.6);
    }

    /**
     * Hide random gems face-down (Shadow Lord).
     * @param {Object} boss
     * @param {number} count
     */
    function hideRandomGems(boss, count) {
        // Reveal previously hidden gems
        for (var i = 0; i < boss.hiddenGems.length; i++) {
            var hg = boss.hiddenGems[i];
            hg.turns--;
            if (hg.turns <= 0) {
                Game.Puzzle.setGemHidden(hg.col, hg.row, false);
                boss.hiddenGems.splice(i, 1);
                i--;
            }
        }

        // Hide new gems
        for (var j = 0; j < count; j++) {
            var col = Math.floor(Math.random() * 6);
            var row = Math.floor(Math.random() * 6);
            Game.Puzzle.setGemHidden(col, row, true);
            boss.hiddenGems.push({ col: col, row: row, turns: 2 });
        }
    }

    /**
     * Burn random gems with a timer (Phoenix).
     * @param {Object} boss
     * @param {number} count
     */
    function burnRandomGems(boss, count) {
        for (var i = 0; i < count; i++) {
            var col = Math.floor(Math.random() * 6);
            var row = Math.floor(Math.random() * 6);
            var info = Game.Puzzle.getGridInfo();
            var px = info.x + col * info.cellSize + info.cellSize / 2;
            var py = info.y + row * info.cellSize + info.cellSize / 2;
            Game.Engine.Particles.emitFire(px, py, '#ff4400');
        }
    }

    /**
     * Life drain mechanic (Shadow Lord phase 4).
     * Drains player HP and heals boss.
     * @param {Object} boss
     */
    function lifeDrain(boss) {
        var drainAmount = Math.floor(boss.atk * 0.3);
        boss.hp = Math.min(boss.maxHp, boss.hp + drainAmount);
        Game.Engine.Particles.emitHeal(0, 0, 3);
    }

    /**
     * Clear all active mechanics from a boss.
     * @param {Object} boss
     */
    function clearMechanics(boss) {
        // Unlock all gems
        for (var i = 0; i < boss.lockedGems.length; i++) {
            Game.Puzzle.setGemLocked(boss.lockedGems[i].col, boss.lockedGems[i].row, false);
        }
        boss.lockedGems = [];

        // Reveal all hidden gems
        for (var j = 0; j < boss.hiddenGems.length; j++) {
            Game.Puzzle.setGemHidden(boss.hiddenGems[j].col, boss.hiddenGems[j].row, false);
        }
        boss.hiddenGems = [];
        boss.burningGems = [];
    }

    /**
     * Start boss intro animation.
     * @param {Object} boss
     * @param {function} [onComplete] - Callback when intro finishes
     */
    function playIntro(boss, onComplete) {
        introPlaying = true;
        introTimer = 0;
        introPhase = 0;
        activeBoss = boss;

        Game.Engine.Audio.playBossSting();

        // Intro lasts ~2.5 seconds
        var introCallback = onComplete || function() {};
        var checkIntro = function() {
            if (!introPlaying) {
                introCallback();
            } else {
                setTimeout(checkIntro, 100);
            }
        };
        setTimeout(checkIntro, 100);
    }

    /**
     * Update boss intro animation.
     * @param {number} dt
     * @returns {boolean} Whether intro is still playing
     */
    function updateIntro(dt) {
        if (!introPlaying) return false;
        introTimer += dt;

        if (introTimer >= 2.5) {
            introPlaying = false;
            return false;
        }
        return true;
    }

    /**
     * Render boss intro animation.
     */
    function renderIntro() {
        if (!introPlaying || !activeBoss) return;

        var Renderer = Game.Engine.Renderer;
        var size = Renderer.getSize();
        var t = introTimer / 2.5;

        // Dark overlay
        Renderer.setAlpha(Math.min(1, t * 3) * 0.8);
        var ctx = Renderer.getContext();
        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, size.width, size.height);
        Renderer.resetAlpha();

        // Boss name reveal
        if (introTimer > 0.5) {
            var nameAlpha = Math.min(1, (introTimer - 0.5) / 0.5);
            Renderer.setAlpha(nameAlpha);
            Renderer.drawText(activeBoss.name, size.width / 2, size.height * 0.4, {
                color: '#ff4444',
                font: 'bold 28px sans-serif',
                outline: '#000000',
                outlineWidth: 3
            });
            Renderer.resetAlpha();
        }

        // Boss title
        if (introTimer > 1.0) {
            var titleAlpha = Math.min(1, (introTimer - 1.0) / 0.5);
            Renderer.setAlpha(titleAlpha);
            Renderer.drawText('- ボス出現 -', size.width / 2, size.height * 0.5, {
                color: '#ffaa44',
                font: '16px sans-serif',
                outline: '#000000',
                outlineWidth: 2
            });
            Renderer.resetAlpha();
        }
    }

    /**
     * Play boss defeat celebration.
     * @param {Object} boss
     */
    function playDefeat(boss) {
        defeatPlaying = true;
        defeatTimer = 0;

        // Explosion particles
        Game.Engine.Particles.burst(0, 0, 30, {
            color: boss.spriteData.color || '#ff4444',
            minSpeed: 100,
            maxSpeed: 300,
            minLife: 0.5,
            maxLife: 1.5,
            minSize: 4,
            maxSize: 12,
            gravity: 100,
            friction: 0.96
        });

        Game.Engine.Renderer.startShake(15, 1.0);
        Game.Engine.Audio.playRareDrop();

        // Clear all boss mechanics
        if (boss) clearMechanics(boss);
    }

    /**
     * Update boss defeat animation.
     * @param {number} dt
     * @returns {boolean} Still playing
     */
    function updateDefeat(dt) {
        if (!defeatPlaying) return false;
        defeatTimer += dt;
        if (defeatTimer >= 2.0) {
            defeatPlaying = false;
            return false;
        }
        return true;
    }

    /**
     * Render boss defeat animation.
     */
    function renderDefeat() {
        if (!defeatPlaying) return;

        var Renderer = Game.Engine.Renderer;
        var size = Renderer.getSize();

        if (defeatTimer > 0.5) {
            var alpha = Math.min(1, (defeatTimer - 0.5) / 0.5);
            Renderer.setAlpha(alpha);
            Renderer.drawText('ボス撃破！', size.width / 2, size.height * 0.4, {
                color: '#ffdd44',
                font: 'bold 32px sans-serif',
                outline: '#000000',
                outlineWidth: 3
            });
            Renderer.resetAlpha();
        }
    }

    /**
     * Get the active boss instance.
     * @returns {Object|null}
     */
    function getActiveBoss() {
        return activeBoss;
    }

    /**
     * Check if boss intro is playing.
     * @returns {boolean}
     */
    function isIntroPlaying() {
        return introPlaying;
    }

    /**
     * Check if boss defeat is playing.
     * @returns {boolean}
     */
    function isDefeatPlaying() {
        return defeatPlaying;
    }

    /**
     * Get all boss data definitions.
     * @returns {Object}
     */
    function getAllBossData() {
        return BOSS_DATA;
    }

    // Export to namespace
    window.Game.Boss = {
        BOSS_DATA: BOSS_DATA,
        PHASE_THRESHOLDS: PHASE_THRESHOLDS,
        createBoss: createBoss,
        getBossForFloor: getBossForFloor,
        isBossFloor: isBossFloor,
        checkPhaseTransition: checkPhaseTransition,
        checkResurrection: checkResurrection,
        executeMechanic: executeMechanic,
        clearMechanics: clearMechanics,
        playIntro: playIntro,
        updateIntro: updateIntro,
        renderIntro: renderIntro,
        playDefeat: playDefeat,
        updateDefeat: updateDefeat,
        renderDefeat: renderDefeat,
        getActiveBoss: getActiveBoss,
        isIntroPlaying: isIntroPlaying,
        isDefeatPlaying: isDefeatPlaying,
        getAllBossData: getAllBossData
    };
})();
