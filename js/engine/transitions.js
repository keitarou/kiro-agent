/**
 * @fileoverview Screen transition system and state machine.
 * Provides fade, slide, dissolve, and wipe transitions between game screens.
 * Manages game state/screen flow (title, dungeon, combat, etc).
 */
'use strict';

window.Game = window.Game || {};
window.Game.Engine = window.Game.Engine || {};

(function() {
    // Current screen state
    var currentScreen = null;
    var previousScreen = null;

    // Registered screens
    var screens = {};

    // Transition state
    var transition = {
        active: false,
        type: 'fade',
        progress: 0,
        duration: 0.5,
        halfway: false,
        targetScreen: null,
        onComplete: null,
        // Dissolve specific
        noiseData: null,
        // Wipe specific
        direction: 'left'
    };

    // Screen stack for modal screens
    var screenStack = [];

    /**
     * Register a game screen.
     * @param {string} name - Screen identifier
     * @param {Object} screen - Screen object with enter/exit/update/render methods
     * @param {function} [screen.enter] - Called when screen becomes active
     * @param {function} [screen.exit] - Called when screen is deactivated
     * @param {function} [screen.update] - Called every frame (dt)
     * @param {function} [screen.render] - Called every frame for rendering
     */
    function registerScreen(name, screen) {
        screens[name] = screen;
    }

    /**
     * Get the current active screen name.
     * @returns {string|null}
     */
    function getCurrentScreen() {
        return currentScreen;
    }

    /**
     * Get the previous screen name.
     * @returns {string|null}
     */
    function getPreviousScreen() {
        return previousScreen;
    }

    /**
     * Switch to a screen immediately (no transition).
     * @param {string} name - Target screen name
     * @param {*} [data] - Data to pass to the screen's enter function
     */
    function switchTo(name, data) {
        if (!screens[name]) {
            console.warn('[Transitions] Screen not found:', name);
            return;
        }

        // Exit current screen
        if (currentScreen && screens[currentScreen] && screens[currentScreen].exit) {
            screens[currentScreen].exit();
        }

        previousScreen = currentScreen;
        currentScreen = name;

        // Enter new screen
        if (screens[name].enter) {
            screens[name].enter(data);
        }

        console.info('[Transitions] Switched to:', name);
    }

    /**
     * Transition to a new screen with an effect.
     * @param {string} name - Target screen name
     * @param {string} [type='fade'] - Transition type: 'fade', 'slide', 'dissolve', 'wipe'
     * @param {number} [duration=0.5] - Total transition duration in seconds
     * @param {*} [data] - Data to pass to the new screen
     * @param {function} [onComplete] - Callback when transition finishes
     */
    function transitionTo(name, type, duration, data, onComplete) {
        if (transition.active) return;
        if (!screens[name]) {
            console.warn('[Transitions] Screen not found:', name);
            return;
        }

        transition.active = true;
        transition.type = type || 'fade';
        transition.progress = 0;
        transition.duration = duration || 0.5;
        transition.halfway = false;
        transition.targetScreen = name;
        transition.targetData = data;
        transition.onComplete = onComplete || null;

        // Generate noise for dissolve
        if (transition.type === 'dissolve') {
            generateNoiseData();
        }
    }

    /**
     * Push a screen onto the stack (for overlays/modals).
     * @param {string} name
     * @param {*} [data]
     */
    function pushScreen(name, data) {
        if (!screens[name]) return;
        screenStack.push(currentScreen);
        previousScreen = currentScreen;
        currentScreen = name;
        if (screens[name].enter) {
            screens[name].enter(data);
        }
    }

    /**
     * Pop the top screen from the stack.
     * @returns {string|null} The screen that was popped
     */
    function popScreen() {
        if (screenStack.length === 0) return null;

        var popped = currentScreen;
        if (screens[popped] && screens[popped].exit) {
            screens[popped].exit();
        }

        previousScreen = popped;
        currentScreen = screenStack.pop();

        if (screens[currentScreen] && screens[currentScreen].resume) {
            screens[currentScreen].resume();
        }

        return popped;
    }

    /**
     * Check if a transition is currently active.
     * @returns {boolean}
     */
    function isTransitioning() {
        return transition.active;
    }

    /**
     * Update the transition and current screen.
     * @param {number} dt - Delta time in seconds
     */
    function update(dt) {
        // Update transition
        if (transition.active) {
            transition.progress += dt / transition.duration;

            // At halfway point, switch the actual screen
            if (!transition.halfway && transition.progress >= 0.5) {
                transition.halfway = true;

                if (currentScreen && screens[currentScreen] && screens[currentScreen].exit) {
                    screens[currentScreen].exit();
                }
                previousScreen = currentScreen;
                currentScreen = transition.targetScreen;
                if (screens[currentScreen] && screens[currentScreen].enter) {
                    screens[currentScreen].enter(transition.targetData);
                }
            }

            // Transition complete
            if (transition.progress >= 1.0) {
                transition.active = false;
                transition.progress = 1.0;
                if (transition.onComplete) {
                    transition.onComplete();
                }
            }
        }

        // Update current screen
        if (currentScreen && screens[currentScreen] && screens[currentScreen].update) {
            screens[currentScreen].update(dt);
        }
    }

    /**
     * Render the current screen and transition overlay.
     */
    function render() {
        // Render current screen
        if (currentScreen && screens[currentScreen] && screens[currentScreen].render) {
            screens[currentScreen].render();
        }

        // Render transition overlay
        if (transition.active) {
            renderTransition();
        }
    }

    /**
     * Render the transition effect overlay.
     */
    function renderTransition() {
        var renderer = window.Game.Engine.Renderer;
        var ctx = renderer.getContext();
        var size = renderer.getSize();
        var w = size.width;
        var h = size.height;
        var progress = transition.progress;

        // Calculate alpha: goes from 0 to 1 in first half, 1 to 0 in second half
        var alpha;
        if (progress < 0.5) {
            alpha = progress * 2; // 0 -> 1
        } else {
            alpha = (1 - progress) * 2; // 1 -> 0
        }

        ctx.save();

        switch (transition.type) {
            case 'fade':
                ctx.globalAlpha = alpha;
                ctx.fillStyle = '#000000';
                ctx.fillRect(0, 0, w, h);
                break;

            case 'slide':
                var offset;
                if (progress < 0.5) {
                    offset = progress * 2 * w;
                    ctx.fillStyle = '#000000';
                    ctx.fillRect(w - offset, 0, offset, h);
                } else {
                    offset = (1 - (progress - 0.5) * 2) * w;
                    ctx.fillStyle = '#000000';
                    ctx.fillRect(0, 0, offset, h);
                }
                break;

            case 'dissolve':
                renderDissolve(ctx, w, h, alpha);
                break;

            case 'wipe':
                renderWipe(ctx, w, h, progress);
                break;

            default:
                ctx.globalAlpha = alpha;
                ctx.fillStyle = '#000000';
                ctx.fillRect(0, 0, w, h);
                break;
        }

        ctx.restore();
    }

    /**
     * Render dissolve effect using noise threshold.
     */
    function renderDissolve(ctx, w, h, alpha) {
        // Simple block-based dissolve
        var blockSize = 16;
        var cols = Math.ceil(w / blockSize);
        var rows = Math.ceil(h / blockSize);

        ctx.fillStyle = '#000000';

        for (var row = 0; row < rows; row++) {
            for (var col = 0; col < cols; col++) {
                var idx = row * cols + col;
                var threshold = transition.noiseData ? transition.noiseData[idx % transition.noiseData.length] : Math.random();
                if (threshold < alpha) {
                    ctx.fillRect(col * blockSize, row * blockSize, blockSize, blockSize);
                }
            }
        }
    }

    /**
     * Render wipe transition effect.
     */
    function renderWipe(ctx, w, h, progress) {
        ctx.fillStyle = '#000000';

        var wipeProgress;
        if (progress < 0.5) {
            wipeProgress = progress * 2;
        } else {
            wipeProgress = (1 - progress) * 2;
        }

        switch (transition.direction) {
            case 'right':
                ctx.fillRect(0, 0, w * wipeProgress, h);
                break;
            case 'left':
                ctx.fillRect(w * (1 - wipeProgress), 0, w * wipeProgress, h);
                break;
            case 'down':
                ctx.fillRect(0, 0, w, h * wipeProgress);
                break;
            case 'up':
                ctx.fillRect(0, h * (1 - wipeProgress), w, h * wipeProgress);
                break;
            default:
                ctx.fillRect(0, 0, w * wipeProgress, h);
        }
    }

    /**
     * Generate pseudo-random noise data for dissolve effect.
     */
    function generateNoiseData() {
        var size = 200;
        transition.noiseData = new Array(size);
        for (var i = 0; i < size; i++) {
            transition.noiseData[i] = Math.random();
        }
    }

    /**
     * Set wipe direction for wipe transitions.
     * @param {string} direction - 'left', 'right', 'up', 'down'
     */
    function setWipeDirection(direction) {
        transition.direction = direction;
    }

    /**
     * Check if a screen is registered.
     * @param {string} name
     * @returns {boolean}
     */
    function hasScreen(name) {
        return screens.hasOwnProperty(name);
    }

    /**
     * Get list of registered screen names.
     * @returns {Array<string>}
     */
    function getScreenList() {
        return Object.keys(screens);
    }

    // Export to namespace
    window.Game.Engine.Transitions = {
        registerScreen: registerScreen,
        getCurrentScreen: getCurrentScreen,
        getPreviousScreen: getPreviousScreen,
        switchTo: switchTo,
        transitionTo: transitionTo,
        pushScreen: pushScreen,
        popScreen: popScreen,
        isTransitioning: isTransitioning,
        update: update,
        render: render,
        setWipeDirection: setWipeDirection,
        hasScreen: hasScreen,
        getScreenList: getScreenList
    };
})();
