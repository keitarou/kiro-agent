/**
 * @fileoverview Unified input handling for touch, mouse, and keyboard.
 * Provides gesture detection for puzzle gem swapping, prevents scroll on touch.
 */
'use strict';

window.Game = window.Game || {};
window.Game.Engine = window.Game.Engine || {};

(function() {
    // Input state
    var state = {
        // Mouse/Touch position
        x: 0,
        y: 0,
        // Previous position (for drag delta)
        prevX: 0,
        prevY: 0,
        // Touch/Mouse down state
        isDown: false,
        justPressed: false,
        justReleased: false,
        // Drag tracking
        dragStartX: 0,
        dragStartY: 0,
        isDragging: false,
        dragThreshold: 10,
        // Swipe detection
        swipeDirection: null,
        swipeVelocity: 0
    };

    // Keyboard state
    var keys = {};
    var keysJustPressed = {};
    var keysJustReleased = {};

    // Touch tracking
    var activeTouches = {};
    var touchStartTime = 0;
    var TAP_THRESHOLD = 200; // ms
    var SWIPE_THRESHOLD = 30; // px
    var SWIPE_MAX_TIME = 300; // ms

    // Callbacks
    var callbacks = {
        onTap: null,
        onSwipe: null,
        onDragStart: null,
        onDrag: null,
        onDragEnd: null,
        onPinch: null
    };

    // Reference to canvas element
    var canvasElement = null;
    var enabled = true;

    /**
     * Initialize input system.
     * @param {HTMLCanvasElement} canvas
     */
    function init(canvas) {
        canvasElement = canvas;

        // Touch events
        canvas.addEventListener('touchstart', onTouchStart, { passive: false });
        canvas.addEventListener('touchmove', onTouchMove, { passive: false });
        canvas.addEventListener('touchend', onTouchEnd, { passive: false });
        canvas.addEventListener('touchcancel', onTouchEnd, { passive: false });

        // Mouse events
        canvas.addEventListener('mousedown', onMouseDown, false);
        canvas.addEventListener('mousemove', onMouseMove, false);
        canvas.addEventListener('mouseup', onMouseUp, false);
        canvas.addEventListener('mouseleave', onMouseUp, false);

        // Keyboard events
        document.addEventListener('keydown', onKeyDown, false);
        document.addEventListener('keyup', onKeyUp, false);

        // Prevent context menu on long press
        canvas.addEventListener('contextmenu', function(e) {
            e.preventDefault();
        });

        console.info('[Input] Initialized (touch + mouse + keyboard)');
    }

    /**
     * Update input state. Call at end of frame.
     */
    function update() {
        state.justPressed = false;
        state.justReleased = false;
        state.swipeDirection = null;

        // Clear just-pressed/released keys
        for (var key in keysJustPressed) {
            if (keysJustPressed.hasOwnProperty(key)) {
                keysJustPressed[key] = false;
            }
        }
        for (var key2 in keysJustReleased) {
            if (keysJustReleased.hasOwnProperty(key2)) {
                keysJustReleased[key2] = false;
            }
        }
    }

    /**
     * Enable/disable input processing.
     * @param {boolean} value
     */
    function setEnabled(value) {
        enabled = value;
    }

    // ========================================
    // Touch Handlers
    // ========================================

    function onTouchStart(e) {
        e.preventDefault();
        if (!enabled) return;

        var touch = e.changedTouches[0];
        var rect = canvasElement.getBoundingClientRect();
        var x = touch.clientX - rect.left;
        var y = touch.clientY - rect.top;

        state.x = x;
        state.y = y;
        state.prevX = x;
        state.prevY = y;
        state.isDown = true;
        state.justPressed = true;
        state.dragStartX = x;
        state.dragStartY = y;
        state.isDragging = false;

        touchStartTime = Date.now();

        activeTouches[touch.identifier] = {
            startX: x,
            startY: y,
            startTime: touchStartTime,
            currentX: x,
            currentY: y
        };

        if (callbacks.onDragStart) {
            callbacks.onDragStart(x, y);
        }
    }

    function onTouchMove(e) {
        e.preventDefault();
        if (!enabled) return;

        var touch = e.changedTouches[0];
        var rect = canvasElement.getBoundingClientRect();
        var x = touch.clientX - rect.left;
        var y = touch.clientY - rect.top;

        state.prevX = state.x;
        state.prevY = state.y;
        state.x = x;
        state.y = y;

        if (activeTouches[touch.identifier]) {
            activeTouches[touch.identifier].currentX = x;
            activeTouches[touch.identifier].currentY = y;
        }

        // Check if dragging
        var dx = x - state.dragStartX;
        var dy = y - state.dragStartY;
        var dist = Math.sqrt(dx * dx + dy * dy);

        if (dist > state.dragThreshold) {
            state.isDragging = true;
            if (callbacks.onDrag) {
                callbacks.onDrag(x, y, dx, dy);
            }
        }
    }

    function onTouchEnd(e) {
        e.preventDefault();
        if (!enabled) return;

        var touch = e.changedTouches[0];
        var rect = canvasElement.getBoundingClientRect();
        var x = touch.clientX - rect.left;
        var y = touch.clientY - rect.top;

        state.x = x;
        state.y = y;
        state.isDown = false;
        state.justReleased = true;

        var touchData = activeTouches[touch.identifier];
        if (touchData) {
            var elapsed = Date.now() - touchData.startTime;
            var dx = x - touchData.startX;
            var dy = y - touchData.startY;
            var dist = Math.sqrt(dx * dx + dy * dy);

            // Detect tap
            if (elapsed < TAP_THRESHOLD && dist < state.dragThreshold) {
                if (callbacks.onTap) {
                    callbacks.onTap(x, y);
                }
            }

            // Detect swipe
            if (elapsed < SWIPE_MAX_TIME && dist > SWIPE_THRESHOLD) {
                var direction = getSwipeDirection(dx, dy);
                state.swipeDirection = direction;
                state.swipeVelocity = dist / elapsed;
                if (callbacks.onSwipe) {
                    callbacks.onSwipe(direction, dist, { x: touchData.startX, y: touchData.startY });
                }
            }

            delete activeTouches[touch.identifier];
        }

        if (state.isDragging && callbacks.onDragEnd) {
            callbacks.onDragEnd(x, y);
        }
        state.isDragging = false;
    }

    // ========================================
    // Mouse Handlers
    // ========================================

    function onMouseDown(e) {
        if (!enabled) return;

        var rect = canvasElement.getBoundingClientRect();
        var x = e.clientX - rect.left;
        var y = e.clientY - rect.top;

        state.x = x;
        state.y = y;
        state.prevX = x;
        state.prevY = y;
        state.isDown = true;
        state.justPressed = true;
        state.dragStartX = x;
        state.dragStartY = y;
        state.isDragging = false;

        touchStartTime = Date.now();

        if (callbacks.onDragStart) {
            callbacks.onDragStart(x, y);
        }
    }

    function onMouseMove(e) {
        if (!enabled) return;

        var rect = canvasElement.getBoundingClientRect();
        var x = e.clientX - rect.left;
        var y = e.clientY - rect.top;

        state.prevX = state.x;
        state.prevY = state.y;
        state.x = x;
        state.y = y;

        if (state.isDown) {
            var dx = x - state.dragStartX;
            var dy = y - state.dragStartY;
            var dist = Math.sqrt(dx * dx + dy * dy);

            if (dist > state.dragThreshold) {
                state.isDragging = true;
                if (callbacks.onDrag) {
                    callbacks.onDrag(x, y, dx, dy);
                }
            }
        }
    }

    function onMouseUp(e) {
        if (!enabled) return;

        var rect = canvasElement.getBoundingClientRect();
        var x = e.clientX - rect.left;
        var y = e.clientY - rect.top;

        state.x = x;
        state.y = y;
        state.isDown = false;
        state.justReleased = true;

        var elapsed = Date.now() - touchStartTime;
        var dx = x - state.dragStartX;
        var dy = y - state.dragStartY;
        var dist = Math.sqrt(dx * dx + dy * dy);

        // Detect tap (click)
        if (elapsed < TAP_THRESHOLD && dist < state.dragThreshold) {
            if (callbacks.onTap) {
                callbacks.onTap(x, y);
            }
        }

        // Detect swipe (fast drag)
        if (elapsed < SWIPE_MAX_TIME && dist > SWIPE_THRESHOLD) {
            var direction = getSwipeDirection(dx, dy);
            state.swipeDirection = direction;
            state.swipeVelocity = dist / elapsed;
            if (callbacks.onSwipe) {
                callbacks.onSwipe(direction, dist, { x: state.dragStartX, y: state.dragStartY });
            }
        }

        if (state.isDragging && callbacks.onDragEnd) {
            callbacks.onDragEnd(x, y);
        }
        state.isDragging = false;
    }

    // ========================================
    // Keyboard Handlers
    // ========================================

    function onKeyDown(e) {
        if (!enabled) return;
        var key = e.key.toLowerCase();
        if (!keys[key]) {
            keysJustPressed[key] = true;
        }
        keys[key] = true;
    }

    function onKeyUp(e) {
        if (!enabled) return;
        var key = e.key.toLowerCase();
        keys[key] = false;
        keysJustReleased[key] = true;
    }

    // ========================================
    // Gesture Helpers
    // ========================================

    /**
     * Determine swipe direction from delta.
     * @param {number} dx
     * @param {number} dy
     * @returns {string} 'up', 'down', 'left', or 'right'
     */
    function getSwipeDirection(dx, dy) {
        if (Math.abs(dx) > Math.abs(dy)) {
            return dx > 0 ? 'right' : 'left';
        }
        return dy > 0 ? 'down' : 'up';
    }

    /**
     * Get grid cell from screen position (for puzzle board).
     * @param {number} screenX
     * @param {number} screenY
     * @param {number} gridX - Grid origin X on screen
     * @param {number} gridY - Grid origin Y on screen
     * @param {number} cellSize - Size of each cell
     * @param {number} cols - Number of columns
     * @param {number} rows - Number of rows
     * @returns {{col: number, row: number}|null}
     */
    function getGridCell(screenX, screenY, gridX, gridY, cellSize, cols, rows) {
        var col = Math.floor((screenX - gridX) / cellSize);
        var row = Math.floor((screenY - gridY) / cellSize);
        if (col >= 0 && col < cols && row >= 0 && row < rows) {
            return { col: col, row: row };
        }
        return null;
    }

    // ========================================
    // Public API
    // ========================================

    /**
     * Check if a key is currently held down.
     * @param {string} key - Key name (lowercase)
     * @returns {boolean}
     */
    function isKeyDown(key) {
        return keys[key.toLowerCase()] === true;
    }

    /**
     * Check if a key was just pressed this frame.
     * @param {string} key
     * @returns {boolean}
     */
    function isKeyJustPressed(key) {
        return keysJustPressed[key.toLowerCase()] === true;
    }

    /**
     * Check if a key was just released this frame.
     * @param {string} key
     * @returns {boolean}
     */
    function isKeyJustReleased(key) {
        return keysJustReleased[key.toLowerCase()] === true;
    }

    /**
     * Register input callbacks.
     * @param {Object} cbs - Callback object
     * @param {function} [cbs.onTap]
     * @param {function} [cbs.onSwipe]
     * @param {function} [cbs.onDragStart]
     * @param {function} [cbs.onDrag]
     * @param {function} [cbs.onDragEnd]
     */
    function setCallbacks(cbs) {
        if (cbs.onTap) callbacks.onTap = cbs.onTap;
        if (cbs.onSwipe) callbacks.onSwipe = cbs.onSwipe;
        if (cbs.onDragStart) callbacks.onDragStart = cbs.onDragStart;
        if (cbs.onDrag) callbacks.onDrag = cbs.onDrag;
        if (cbs.onDragEnd) callbacks.onDragEnd = cbs.onDragEnd;
    }

    /**
     * Clear all callbacks.
     */
    function clearCallbacks() {
        callbacks.onTap = null;
        callbacks.onSwipe = null;
        callbacks.onDragStart = null;
        callbacks.onDrag = null;
        callbacks.onDragEnd = null;
    }

    /**
     * Get the current input state.
     * @returns {Object}
     */
    function getState() {
        return state;
    }

    /**
     * Destroy input system (remove all listeners).
     */
    function destroy() {
        if (canvasElement) {
            canvasElement.removeEventListener('touchstart', onTouchStart);
            canvasElement.removeEventListener('touchmove', onTouchMove);
            canvasElement.removeEventListener('touchend', onTouchEnd);
            canvasElement.removeEventListener('touchcancel', onTouchEnd);
            canvasElement.removeEventListener('mousedown', onMouseDown);
            canvasElement.removeEventListener('mousemove', onMouseMove);
            canvasElement.removeEventListener('mouseup', onMouseUp);
            canvasElement.removeEventListener('mouseleave', onMouseUp);
        }
        document.removeEventListener('keydown', onKeyDown);
        document.removeEventListener('keyup', onKeyUp);
    }

    // Export to namespace
    window.Game.Engine.Input = {
        init: init,
        update: update,
        setEnabled: setEnabled,
        getState: getState,
        isKeyDown: isKeyDown,
        isKeyJustPressed: isKeyJustPressed,
        isKeyJustReleased: isKeyJustReleased,
        setCallbacks: setCallbacks,
        clearCallbacks: clearCallbacks,
        getGridCell: getGridCell,
        getSwipeDirection: getSwipeDirection,
        destroy: destroy
    };
})();
