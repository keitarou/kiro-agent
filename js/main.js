/**
 * @fileoverview Main game entry point.
 * Initializes all systems, runs the game loop with fixed 60fps timestep,
 * handles delta time, FPS counter, pause/resume, and visibility API.
 */
'use strict';

window.Game = window.Game || {};

(function() {
    // Game loop constants
    var TARGET_FPS = 60;
    var FRAME_TIME = 1000 / TARGET_FPS; // ~16.67ms
    var MAX_DELTA = 0.1; // Max 100ms delta to prevent spiral of death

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

    /**
     * Initialize all game systems.
     */
    function init() {
        if (initialized) return;

        console.info('[Game] Initializing Infinity Dungeon...');

        // Get canvas element
        var canvas = document.getElementById('game-canvas');
        if (!canvas) {
            console.error('[Game] Canvas element not found!');
            return;
        }

        // Initialize engine systems
        Game.Engine.Renderer.init(canvas);
        Game.Engine.Input.init(canvas);

        // Register placeholder screens
        registerDefaultScreens();

        // Set up first user interaction handler for audio
        setupAudioInit(canvas);

        // Handle tab visibility changes
        setupVisibilityHandling();

        // Mark as initialized
        initialized = true;
        console.info('[Game] All systems initialized');

        // Start on title screen
        Game.Engine.Transitions.switchTo('title');

        // Start game loop
        start();
    }

    /**
     * Set up audio initialization on first user gesture.
     * @param {HTMLCanvasElement} canvas
     */
    function setupAudioInit(canvas) {
        var initAudio = function() {
            if (!audioInitialized) {
                audioInitialized = Game.Engine.Audio.init();
                if (audioInitialized) {
                    // Load saved audio settings
                    var savedSettings = Game.Utils.Storage.loadSettings();
                    if (savedSettings && savedSettings.audio) {
                        Game.Engine.Audio.applySettings(savedSettings.audio);
                    }
                }
            }
        };

        // Listen for first interaction
        canvas.addEventListener('touchstart', initAudio, { once: true });
        canvas.addEventListener('mousedown', initAudio, { once: true });
        document.addEventListener('keydown', initAudio, { once: true });
    }

    /**
     * Set up page visibility handling for pause/resume.
     */
    function setupVisibilityHandling() {
        document.addEventListener('visibilitychange', function() {
            if (document.hidden) {
                pause();
            } else {
                resume();
                if (Game.Engine.Audio) {
                    Game.Engine.Audio.resume();
                }
            }
        });

        // Handle window blur/focus
        window.addEventListener('blur', function() {
            pause();
        });

        window.addEventListener('focus', function() {
            resume();
        });
    }

    /**
     * Register default/placeholder screens.
     */
    function registerDefaultScreens() {
        var Transitions = Game.Engine.Transitions;
        var Renderer = Game.Engine.Renderer;

        // Title screen placeholder
        Transitions.registerScreen('title', {
            enter: function() {
                console.info('[Screen] Title screen');
            },
            update: function(dt) {
                // Title screen logic
            },
            render: function() {
                var size = Renderer.getSize();
                Renderer.clear('#0a0a1a');
                Renderer.drawGradientBg('#0a0a1a', '#1a0a2e');
                Renderer.drawText('Infinity Dungeon', size.width / 2, size.height * 0.35, {
                    color: '#ffffff',
                    font: 'bold 32px sans-serif',
                    outline: '#4a0080',
                    outlineWidth: 3
                });
                Renderer.drawText('- 無限ダンジョン -', size.width / 2, size.height * 0.43, {
                    color: '#ccaaff',
                    font: '18px sans-serif'
                });
                Renderer.drawText('タップして開始', size.width / 2, size.height * 0.65, {
                    color: '#aaaaaa',
                    font: '16px sans-serif'
                });
            },
            exit: function() {}
        });

        // Loading/transition placeholder
        Transitions.registerScreen('loading', {
            enter: function() {
                console.info('[Screen] Loading');
            },
            update: function(dt) {},
            render: function() {
                var size = Renderer.getSize();
                Renderer.clear('#0a0a1a');
                Renderer.drawText('読み込み中...', size.width / 2, size.height / 2, {
                    color: '#ffffff',
                    font: '20px sans-serif'
                });
            },
            exit: function() {}
        });

        // Game placeholder
        Transitions.registerScreen('game', {
            enter: function() {
                console.info('[Screen] Game');
            },
            update: function(dt) {
                Game.Engine.Particles.update(dt);
            },
            render: function() {
                var size = Renderer.getSize();
                Renderer.clear('#0a0a1a');
                Renderer.drawText('ゲーム画面', size.width / 2, size.height / 2, {
                    color: '#ffffff',
                    font: '24px sans-serif'
                });
                Game.Engine.Particles.render(false);
            },
            exit: function() {}
        });
    }

    // ========================================
    // Game Loop
    // ========================================

    /**
     * Start the game loop.
     */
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

    /**
     * Stop the game loop.
     */
    function stop() {
        running = false;
        if (rafId) {
            cancelAnimationFrame(rafId);
            rafId = null;
        }
        console.info('[Game] Game loop stopped');
    }

    /**
     * Pause the game.
     */
    function pause() {
        if (!running || paused) return;
        paused = true;
        console.info('[Game] Paused');
    }

    /**
     * Resume the game.
     */
    function resume() {
        if (!running || !paused) return;
        paused = false;
        lastTime = performance.now();
        accumulator = 0;
        console.info('[Game] Resumed');
    }

    /**
     * Check if game is paused.
     * @returns {boolean}
     */
    function isPaused() {
        return paused;
    }

    /**
     * Main game loop with fixed timestep.
     * @param {number} timestamp - High-resolution timestamp from rAF
     */
    function loop(timestamp) {
        if (!running) return;
        rafId = requestAnimationFrame(loop);

        // Calculate delta time
        var deltaMs = timestamp - lastTime;
        lastTime = timestamp;

        // Cap delta to prevent spiral of death
        if (deltaMs > MAX_DELTA * 1000) {
            deltaMs = MAX_DELTA * 1000;
        }

        // Update FPS counter
        fps.frames++;
        if (timestamp - fps.lastUpdate >= 1000) {
            fps.current = fps.frames;
            fps.frames = 0;
            fps.lastUpdate = timestamp;
        }

        // Skip update if paused
        if (paused) {
            renderFrame();
            return;
        }

        // Fixed timestep update
        var dt = deltaMs / 1000;
        updateFrame(dt);
        renderFrame();

        // Update input state at end of frame
        Game.Engine.Input.update();
    }

    /**
     * Update all game systems.
     * @param {number} dt - Delta time in seconds
     */
    function updateFrame(dt) {
        // Update renderer effects (camera, shake, flash)
        Game.Engine.Renderer.update(dt);

        // Update transitions and current screen
        Game.Engine.Transitions.update(dt);
    }

    /**
     * Render the current frame.
     */
    function renderFrame() {
        // Render transitions (which renders the current screen)
        Game.Engine.Transitions.render();

        // Render flash overlay
        Game.Engine.Renderer.renderFlash();

        // Render FPS counter
        if (fps.showCounter) {
            renderFPS();
        }
    }

    /**
     * Render FPS counter.
     */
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

    /**
     * Toggle FPS counter display.
     * @returns {boolean} New state
     */
    function toggleFPS() {
        fps.showCounter = !fps.showCounter;
        return fps.showCounter;
    }

    /**
     * Get current FPS.
     * @returns {number}
     */
    function getFPS() {
        return fps.current;
    }

    // ========================================
    // Public API on Game namespace
    // ========================================

    Game.init = init;
    Game.start = start;
    Game.stop = stop;
    Game.pause = pause;
    Game.resume = resume;
    Game.isPaused = isPaused;
    Game.toggleFPS = toggleFPS;
    Game.getFPS = getFPS;
    Game.isInitialized = function() { return initialized; };

    // ========================================
    // Auto-initialize when DOM is ready
    // ========================================

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        // DOM already loaded
        init();
    }
})();
