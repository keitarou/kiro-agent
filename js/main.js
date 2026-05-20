/**
 * @fileoverview Main game entry point for Infinity Dungeon.
 * Initializes all systems, manages the game loop, wires up the complete
 * game flow from title screen through dungeon exploration and combat.
 */
'use strict';

window.Game = window.Game || {};

(function() {
    // Game loop constants
    var TARGET_FPS = 60;
    var FRAME_TIME = 1000 / TARGET_FPS;
    var MAX_DELTA = 0.1;

    // Game loop state
    var running = false;
    var paused = false;
    var lastTime = 0;
    var accumulator = 0;
    var rafId = null;

    // FPS counter
    var fps = {
        current: 0,
        frames: 0,
        lastUpdate: 0,
        showCounter: false
    };

    // Game state flags
    var initialized = false;
    var audioInitialized = false;

    // ========================================
    // Initialization
    // ========================================

    /**
     * Initialize all game systems in correct dependency order.
     */
    function init() {
        if (initialized) return;

        console.info('[Game] Initializing Infinity Dungeon...');

        var canvas = document.getElementById('game-canvas');
        if (!canvas) {
            console.error('[Game] Canvas element not found!');
            return;
        }

        // 1. Engine systems
        Game.Engine.Renderer.init(canvas);
        Game.Engine.Input.init(canvas);
        // Audio requires user gesture - deferred
        // Particles and Transitions are ready immediately (no init needed)

        // 2. Game State initialization (loads save data, creates progression)
        Game.State.init();

        // 3. Register screens with Transitions system
        registerScreens();

        // 4. Wire up input to active screen
        wireInput();

        // 5. Set up audio init on first gesture
        setupAudioInit(canvas);

        // 6. Handle tab visibility for pause/save
        setupVisibilityHandling();

        // 7. Set initial screen
        Game.Engine.Transitions.switchTo('title');

        initialized = true;
        console.info('[Game] All systems initialized');

        // Start game loop
        start();
    }

    // ========================================
    // Screen Registration
    // ========================================

    /**
     * Register all game screens with the Transitions engine.
     * Each screen delegates to Game.UI.Screens objects.
     */
    function registerScreens() {
        var Transitions = Game.Engine.Transitions;
        var Renderer = Game.Engine.Renderer;
        var Screens = Game.UI.Screens;

        // Title Screen
        Transitions.registerScreen('title', {
            enter: function() {
                Screens.switchTo('TITLE');
            },
            update: function(dt) {
                Screens.update(dt);
            },
            render: function() {
                var ctx = Renderer.getContext();
                var size = Renderer.getSize();
                Renderer.clear('#0a0a1a');
                Screens.render(ctx);
            },
            exit: function() {}
        });

        // Hub Screen
        Transitions.registerScreen('hub', {
            enter: function() {
                Screens.switchTo('HUB');
                if (Game.Engine.Audio.isReady()) {
                    Game.Engine.Audio.startAmbient('town');
                }
            },
            update: function(dt) {
                Screens.update(dt);
            },
            render: function() {
                var ctx = Renderer.getContext();
                Renderer.clear('#0f1020');
                Screens.render(ctx);
            },
            exit: function() {
                Game.Engine.Audio.stopAmbient();
            }
        });

        // Dungeon Explore Screen
        Transitions.registerScreen('dungeon', {
            enter: function() {
                Screens.switchTo('DUNGEON_EXPLORE');
                Game.UI.HUD.show('dungeon');
                updateDungeonHUD();
                if (Game.Engine.Audio.isReady()) {
                    Game.Engine.Audio.startAmbient('dungeon');
                }
            },
            update: function(dt) {
                Screens.update(dt);
                Game.UI.HUD.update(dt);
            },
            render: function() {
                var ctx = Renderer.getContext();
                Renderer.clear('#0a0a1a');
                Screens.render(ctx);
                Game.UI.HUD.render(ctx);
                Game.Engine.Particles.render(false);
            },
            exit: function() {
                Game.UI.HUD.hide();
                Game.Engine.Audio.stopAmbient();
            }
        });

        // Combat Screen
        Transitions.registerScreen('combat', {
            enter: function() {
                Screens.switchTo('COMBAT');
                Game.UI.HUD.show('combat');
                initCombatEncounter();
                if (Game.Engine.Audio.isReady()) {
                    Game.Engine.Audio.startAmbient('dungeon');
                }
            },
            update: function(dt) {
                Screens.update(dt);
                Game.UI.HUD.update(dt);
                Game.Engine.Particles.update(dt);
                updateCombatLogic(dt);
            },
            render: function() {
                var ctx = Renderer.getContext();
                Renderer.clear('#0a0a1a');
                Screens.render(ctx);
                renderPuzzleOverlay(ctx);
                Game.UI.HUD.render(ctx);
                Game.Engine.Particles.render(false);
            },
            exit: function() {
                Game.UI.HUD.hide();
                Game.Engine.Audio.stopAmbient();
            }
        });

        // Shop Screen
        Transitions.registerScreen('shop', {
            enter: function() {
                Screens.switchTo('SHOP');
            },
            update: function(dt) {
                Screens.update(dt);
            },
            render: function() {
                var ctx = Renderer.getContext();
                Renderer.clear('#0f1020');
                Screens.render(ctx);
            },
            exit: function() {}
        });

        // Rest Screen
        Transitions.registerScreen('rest', {
            enter: function() {
                Screens.switchTo('REST');
            },
            update: function(dt) {
                Screens.update(dt);
            },
            render: function() {
                var ctx = Renderer.getContext();
                Renderer.clear('#0a0a12');
                Screens.render(ctx);
                Game.Engine.Particles.render(false);
            },
            exit: function() {}
        });

        // Game Over Screen
        Transitions.registerScreen('gameover', {
            enter: function() {
                Screens.switchTo('GAME_OVER');
                if (Game.State.run) {
                    Game.State.endRun(false);
                }
            },
            update: function(dt) {
                Screens.update(dt);
            },
            render: function() {
                var ctx = Renderer.getContext();
                Renderer.clear('#0a0008');
                Screens.render(ctx);
            },
            exit: function() {}
        });

        // Victory Screen
        Transitions.registerScreen('victory', {
            enter: function() {
                Screens.switchTo('VICTORY');
                if (Game.Engine.Audio.isReady()) {
                    Game.Engine.Audio.playLevelUp();
                }
            },
            update: function(dt) {
                Screens.update(dt);
                Game.Engine.Particles.update(dt);
            },
            render: function() {
                var ctx = Renderer.getContext();
                Renderer.clear('#0a0a20');
                Screens.render(ctx);
                Game.Engine.Particles.render(false);
            },
            exit: function() {}
        });
    }

    // ========================================
    // Input Wiring
    // ========================================

    /**
     * Wire input system to dispatch taps/swipes to the active screen.
     */
    function wireInput() {
        Game.Engine.Input.setCallbacks({
            onTap: function(x, y) {
                if (Game.Engine.Audio.isReady()) {
                    Game.Engine.Audio.playUIClick();
                }
                // Delegate tap to active screen
                if (Game.UI.Screens._current && Game.UI.Screens._current.handleTap) {
                    Game.UI.Screens._current.handleTap(x, y);
                }
                // Also check HUD tap
                var hudResult = Game.UI.HUD.handleTap(x, y);
                if (hudResult) {
                    handleHUDAction(hudResult);
                }
            },
            onSwipe: function(direction, distance, origin) {
                // Handle puzzle swipes during combat
                var currentScreen = Game.Engine.Transitions.getCurrentScreen();
                if (currentScreen === 'combat' && Game.Puzzle) {
                    Game.Puzzle.handleSwipe(direction, origin.x, origin.y);
                }
            },
            onDragStart: function(x, y) {
                var currentScreen = Game.Engine.Transitions.getCurrentScreen();
                if (currentScreen === 'combat' && Game.Puzzle) {
                    Game.Puzzle.handleTap(x, y);
                }
            }
        });
    }

    /**
     * Handle HUD action results (skill use, minimap toggle, etc).
     */
    function handleHUDAction(result) {
        if (result === 'minimap_toggle') {
            // Toggle minimap visibility
            return;
        }
        if (result && result.action === 'skill') {
            // Use skill in combat
            return;
        }
    }

    // ========================================
    // State Change Handler (bridge for screens)
    // ========================================

    /**
     * Change game state - bridge method called by screens.
     * Maps game states to transition screen names.
     * @param {string} newState - Target state name (from Game.STATES)
     * @param {object} [data] - Optional data to pass
     */
    function changeState(newState, data) {
        var screenMap = {
            'TITLE': 'title',
            'HUB': 'hub',
            'DUNGEON_EXPLORE': 'dungeon',
            'COMBAT': 'combat',
            'SHOP': 'shop',
            'REST': 'rest',
            'GAME_OVER': 'gameover',
            'VICTORY': 'victory'
        };

        var targetScreen = screenMap[newState];
        if (!targetScreen) {
            console.warn('[Game] Unknown state:', newState);
            return;
        }

        // Handle special transitions
        if (newState === 'DUNGEON_EXPLORE' && !Game.Dungeon.currentFloor) {
            // Starting a new dungeon run
            startNewRun(data);
        }

        // Perform transition
        Game.Engine.Transitions.transitionTo(targetScreen, 'fade', 0.4, data);

        // Update internal state tracking
        if (Game.State) {
            Game.State.currentState = newState;
        }

        // Auto-save on major transitions
        if (newState === 'HUB' || newState === 'DUNGEON_EXPLORE') {
            Game.State.save();
        }
    }

    // Attach changeState to Game.State for screens to call
    Game.State.changeState = changeState;

    // ========================================
    // Game Flow Logic
    // ========================================

    /**
     * Start a new dungeon run.
     * @param {object} [data] - Optional data (class, seed for daily)
     */
    function startNewRun(data) {
        var selectedClass = 'warrior';
        var seed = null;

        // Get selected class from hub screen
        if (Game.UI.Screens.HubScreen && Game.UI.Screens.HubScreen._selectedClass) {
            selectedClass = Game.UI.Screens.HubScreen._selectedClass;
        }
        if (data && data.classId) selectedClass = data.classId;
        if (data && data.seed) seed = data.seed;

        // Create run via state machine
        Game.State.startRun(selectedClass, seed);

        // Generate first floor
        if (Game.Dungeon && Game.State.run) {
            Game.Dungeon.enterFloor(Game.State.run.floor, Game.State.run.seed);
        }
    }

    /**
     * Initialize a combat encounter based on current room.
     */
    function initCombatEncounter() {
        if (!Game.State.run || !Game.State.run.character) return;

        var character = Game.State.run.character;
        var room = Game.Dungeon.getCurrentRoom();
        var isBoss = room && room.type === 'boss';

        // Get enemy for this room
        var enemyData = null;
        if (room && room.enemyId && Game.Data && Game.Data.Enemies) {
            enemyData = Game.Data.Enemies.getEnemyById(room.enemyId);
        }
        if (!enemyData) {
            // Generate random enemy based on floor
            var floor = Game.State.run.floor || 1;
            if (Game.Enemy && Game.Enemy.createEncounter) {
                var encounter = Game.Enemy.createEncounter(floor, isBoss);
                enemyData = encounter && encounter.length > 0 ? encounter[0] : null;
            }
            if (!enemyData) {
                enemyData = {
                    name: isBoss ? 'ボス' : '敵',
                    hp: 50 + floor * 15,
                    baseHP: 50 + floor * 15,
                    atk: 5 + floor * 2,
                    baseATK: 5 + floor * 2,
                    def: 2 + floor,
                    baseDEF: 2 + floor,
                    element: 'fire',
                    patterns: [{ type: 'basic_attack', weight: 1 }],
                    drops: [],
                    isBoss: isBoss
                };
            }
        }

        // Prepare player data for combat
        var playerData = {
            hp: character.currentHP || character.hp || 100,
            maxHp: character.maxHP || character.getMaxHP ? character.getMaxHP() : 100,
            mp: character.currentMP || character.mp || 50,
            maxMp: character.maxMP || character.getMaxMP ? character.getMaxMP() : 50,
            atk: character.getATK ? character.getATK() : (character.baseStats ? character.baseStats.ATK : 10),
            def: character.getDEF ? character.getDEF() : (character.baseStats ? character.baseStats.DEF : 5),
            element: character.element || 'fire',
            critRate: 0.05
        };

        // Start combat
        Game.Combat.startCombat(playerData, [enemyData], { isBoss: isBoss });

        // Set callbacks
        Game.Combat.setOnVictory(function(rewards) {
            onCombatVictory(rewards, isBoss);
        });
        Game.Combat.setOnDefeat(function() {
            onCombatDefeat();
        });

        // Initialize puzzle grid
        if (Game.Puzzle && Game.Puzzle.init) {
            var renderer = Game.Engine.Renderer;
            var size = renderer.getSize();
            Game.Puzzle.init(size.width, size.height);
        }

        // Wire puzzle matches to combat damage
        if (Game.Puzzle) {
            Game.Puzzle.setOnMatch(function(matchData) {
                onPuzzleMatch(matchData);
            });
            Game.Puzzle.setOnComboEnd(function(totalMatches, comboCount) {
                onComboEnd(totalMatches, comboCount);
            });
        }

        // Update HUD with combat data
        updateCombatHUD();

        // Play boss sting if boss fight
        if (isBoss && Game.Engine.Audio.isReady()) {
            Game.Engine.Audio.playBossSting();
        }

        // Reset no-damage tracking
        if (Game.State.run) {
            Game.State.run.noDamageThisCombat = true;
        }
    }

    /**
     * Update combat logic each frame.
     */
    function updateCombatLogic(dt) {
        if (!Game.Combat) return;

        var combatState = Game.Combat.getState();
        if (!combatState) return;

        // Update puzzle animation
        if (Game.Puzzle) {
            Game.Puzzle.update(dt);
        }

        // Update combat state machine
        Game.Combat.update(dt);

        // Refresh HUD
        updateCombatHUD();
    }

    /**
     * Render puzzle overlay during combat.
     */
    function renderPuzzleOverlay(ctx) {
        if (!Game.Puzzle) return;
        Game.Puzzle.render(ctx);
    }

    /**
     * Handle puzzle match result - deal damage to enemy.
     */
    function onPuzzleMatch(matchData) {
        if (!Game.Combat || !Game.State.run) return;

        var character = Game.State.run.character;
        var atk = character && character.getATK ? character.getATK() : 10;
        var matchCount = matchData.count || 3;
        var element = matchData.element || 'fire';

        // Calculate damage: base ATK * match multiplier
        var damage = Math.floor(atk * (1 + (matchCount - 3) * 0.5));

        // Elemental bonus
        var enemies = Game.Combat.getEnemies();
        if (enemies && enemies.length > 0) {
            var enemy = enemies[0];
            var modifier = Game.Combat.getElementalModifier(element, enemy.element);
            damage = Math.floor(damage * modifier);

            // Show effectiveness
            if (modifier > 1) {
                Game.UI.HUD.showEffectiveness('super');
            } else if (modifier < 1) {
                Game.UI.HUD.showEffectiveness('resist');
            }

            // Screen shake on big hits
            var hpPercent = enemy.maxHp > 0 ? damage / enemy.maxHp : 0;
            if (hpPercent > 0.25) {
                Game.Engine.Renderer.startShake(6, 0.3);
            }
        }

        // Visual and audio feedback
        var gemColors = {
            fire: '#ff4444', water: '#4444ff', earth: '#44aa44',
            lightning: '#ffff44', light: '#ffffff', dark: '#aa44aa'
        };
        var color = gemColors[element] || '#ffffff';

        // Particle burst
        var size = Game.Engine.Renderer.getSize();
        Game.Engine.Particles.emitGemExplosion(
            size.width / 2, size.height * 0.5,
            color, matchCount * 2
        );

        // Audio
        if (Game.Engine.Audio.isReady()) {
            Game.Engine.Audio.playGemMatch(matchCount);
        }

        // Damage number
        if (enemies && enemies.length > 0) {
            Game.UI.HUD.addDamageNumber(damage, size.width / 2, size.height * 0.2, {
                element: element
            });
        }

        // Update combo in HUD
        var comboCount = Game.Puzzle.getComboCount ? Game.Puzzle.getComboCount() : 0;
        if (comboCount > 0) {
            Game.UI.HUD.setCombo(comboCount);
            if (Game.Engine.Audio.isReady()) {
                Game.Engine.Audio.playCombo(comboCount);
            }
        }

        // Track highest combo
        if (Game.State.run && comboCount > Game.State.run.highestCombo) {
            Game.State.run.highestCombo = comboCount;
        }
    }

    /**
     * Handle end of combo chain - trigger enemy turn.
     */
    function onComboEnd(totalMatches, comboCount) {
        // Enemy turn would be triggered after player finishes matching
        // Combat system handles turn flow internally
        Game.UI.HUD.resetCombo();
    }

    /**
     * Handle combat victory.
     */
    function onCombatVictory(rewards, isBoss) {
        if (!Game.State.run) return;

        // Update run stats
        Game.State.run.killCount++;
        if (isBoss) Game.State.run.bossKillCount++;

        // Award gold and XP
        if (rewards) {
            Game.State.run.goldEarned += (rewards.gold || 0);
            Game.State.run.itemsFound += (rewards.items ? rewards.items.length : 0);
        }

        // Clear current room
        if (Game.Dungeon) {
            Game.Dungeon.clearCurrentRoom();
        }

        // Audio feedback
        if (Game.Engine.Audio.isReady()) {
            Game.Engine.Audio.playLevelUp();
        }

        // Particles
        var size = Game.Engine.Renderer.getSize();
        Game.Engine.Particles.emitSparkles(size.width / 2, size.height * 0.3, 20, '#ffd700');

        // Screen shake for boss kill
        if (isBoss) {
            Game.Engine.Renderer.startShake(10, 0.5);
            Game.Engine.Renderer.startFlash('#ffffff', 0.3, 0.6);
        }

        // Transition: boss -> victory screen, regular -> back to dungeon
        if (isBoss) {
            setTimeout(function() {
                changeState('VICTORY');
            }, 1000);
        } else {
            setTimeout(function() {
                changeState('DUNGEON_EXPLORE');
            }, 800);
        }

        // Auto-save after combat victory
        Game.State.save();
    }

    /**
     * Handle combat defeat.
     */
    function onCombatDefeat() {
        // Screen shake and flash
        Game.Engine.Renderer.startShake(8, 0.6);
        Game.Engine.Renderer.startFlash('#ff0000', 0.4, 0.5);

        setTimeout(function() {
            changeState('GAME_OVER');
        }, 1200);
    }

    // ========================================
    // HUD Updates
    // ========================================

    function updateDungeonHUD() {
        if (!Game.State.run) return;
        var character = Game.State.run.character;
        if (character) {
            Game.UI.HUD.setPlayerData({
                level: character.level || 1,
                className: character.className || '',
                currentHP: character.currentHP || character.hp || 100,
                maxHP: character.maxHP || (character.getMaxHP ? character.getMaxHP() : 100),
                currentMP: character.currentMP || character.mp || 50,
                maxMP: character.maxMP || (character.getMaxMP ? character.getMaxMP() : 50),
                xp: character.xp || 0,
                xpToNext: character.xpToNext || 100
            });
        }
        Game.UI.HUD.setFloorInfo(Game.State.run.floor || 1, Game.State.run.goldEarned || 0);

        var progress = Game.Dungeon.getProgress ? Game.Dungeon.getProgress() : { visited: 0, total: 0 };
        var room = Game.Dungeon.getCurrentRoom ? Game.Dungeon.getCurrentRoom() : null;
        var roomName = room ? (room.name || room.type || '') : '';
        Game.UI.HUD.setRoomInfo(roomName, progress.visited, progress.total);
    }

    function updateCombatHUD() {
        if (!Game.State.run) return;
        var character = Game.State.run.character;
        if (character) {
            Game.UI.HUD.setPlayerData({
                level: character.level || 1,
                className: character.className || '',
                currentHP: character.currentHP || character.hp || 100,
                maxHP: character.maxHP || (character.getMaxHP ? character.getMaxHP() : 100),
                currentMP: character.currentMP || character.mp || 50,
                maxMP: character.maxMP || (character.getMaxMP ? character.getMaxMP() : 50),
                xp: character.xp || 0,
                xpToNext: character.xpToNext || 100
            });
        }

        var enemies = Game.Combat.getEnemies ? Game.Combat.getEnemies() : [];
        if (enemies.length > 0) {
            var e = enemies[0];
            Game.UI.HUD.setEnemyData({
                name: e.name || '敵',
                currentHP: e.hp || 0,
                maxHP: e.maxHp || 1,
                element: e.element,
                intent: e.intent
            });
        }
    }

    // ========================================
    // Audio Init (requires user gesture)
    // ========================================

    function setupAudioInit(canvas) {
        var initAudio = function() {
            if (!audioInitialized) {
                audioInitialized = Game.Engine.Audio.init();
                if (audioInitialized) {
                    var savedSettings = Game.Utils.Storage.loadSettings();
                    if (savedSettings && savedSettings.audio) {
                        Game.Engine.Audio.applySettings(savedSettings.audio);
                    }
                }
            }
        };

        canvas.addEventListener('touchstart', initAudio, { once: true });
        canvas.addEventListener('mousedown', initAudio, { once: true });
        document.addEventListener('keydown', initAudio, { once: true });
    }

    // ========================================
    // Visibility and Auto-Save
    // ========================================

    function setupVisibilityHandling() {
        document.addEventListener('visibilitychange', function() {
            if (document.hidden) {
                pause();
                // Auto-save on tab hide
                if (Game.State && initialized) {
                    Game.State.save();
                }
            } else {
                resume();
                if (Game.Engine.Audio) {
                    Game.Engine.Audio.resume();
                }
            }
        });

        window.addEventListener('blur', function() {
            pause();
        });

        window.addEventListener('focus', function() {
            resume();
        });
    }

    // ========================================
    // Game Loop
    // ========================================

    function start() {
        if (running) return;
        running = true;
        paused = false;
        lastTime = performance.now();
        fps.lastUpdate = lastTime;
        fps.frames = 0;
        rafId = requestAnimationFrame(loop);
        console.info('[Game] Game loop started');
    }

    function stop() {
        running = false;
        if (rafId) {
            cancelAnimationFrame(rafId);
            rafId = null;
        }
        console.info('[Game] Game loop stopped');
    }

    function pause() {
        if (!running || paused) return;
        paused = true;
    }

    function resume() {
        if (!running || !paused) return;
        paused = false;
        lastTime = performance.now();
        accumulator = 0;
    }

    function isPaused() {
        return paused;
    }

    function loop(timestamp) {
        if (!running) return;
        rafId = requestAnimationFrame(loop);

        var deltaMs = timestamp - lastTime;
        lastTime = timestamp;

        if (deltaMs > MAX_DELTA * 1000) {
            deltaMs = MAX_DELTA * 1000;
        }

        // FPS counter
        fps.frames++;
        if (timestamp - fps.lastUpdate >= 1000) {
            fps.current = fps.frames;
            fps.frames = 0;
            fps.lastUpdate = timestamp;
        }

        if (paused) {
            renderFrame();
            return;
        }

        var dt = deltaMs / 1000;
        updateFrame(dt);
        renderFrame();

        Game.Engine.Input.update();
    }

    function updateFrame(dt) {
        Game.Engine.Renderer.update(dt);
        Game.Engine.Transitions.update(dt);
    }

    function renderFrame() {
        Game.Engine.Transitions.render();
        Game.Engine.Renderer.renderFlash();

        if (fps.showCounter) {
            renderFPS();
        }
    }

    function renderFPS() {
        var Renderer = Game.Engine.Renderer;
        Renderer.drawText('FPS: ' + fps.current, 50, 20, {
            color: '#00ff00',
            font: '12px monospace',
            align: 'left',
            baseline: 'top'
        });
        Renderer.drawText('Particles: ' + Game.Engine.Particles.getActiveCount(), 50, 35, {
            color: '#00ff00',
            font: '12px monospace',
            align: 'left',
            baseline: 'top'
        });
    }

    function toggleFPS() {
        fps.showCounter = !fps.showCounter;
        return fps.showCounter;
    }

    function getFPS() {
        return fps.current;
    }

    // ========================================
    // Public API
    // ========================================

    Game.init = init;
    Game.start = start;
    Game.stop = stop;
    Game.pause = pause;
    Game.resume = resume;
    Game.isPaused = isPaused;
    Game.toggleFPS = toggleFPS;
    Game.getFPS = getFPS;
    Game.changeState = changeState;
    Game.isInitialized = function() { return initialized; };

    // ========================================
    // Auto-initialize
    // ========================================

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
