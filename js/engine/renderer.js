/**
 * @fileoverview Canvas 2D rendering system.
 * Handles camera, sprite drawing, tile rendering, text with outlines,
 * screen shake, flash effects, and z-sorted draw queue.
 */
'use strict';

window.Game = window.Game || {};
window.Game.Engine = window.Game.Engine || {};

(function() {
    var canvas = null;
    var ctx = null;
    var width = 0;
    var height = 0;
    var pixelRatio = 1;

    // Camera state
    var camera = {
        x: 0,
        y: 0,
        targetX: 0,
        targetY: 0,
        zoom: 1,
        smoothing: 0.1,
        bounds: null
    };

    // Screen shake
    var shake = {
        intensity: 0,
        duration: 0,
        elapsed: 0,
        offsetX: 0,
        offsetY: 0,
        decay: true
    };

    // Flash effect
    var flash = {
        active: false,
        color: '#ffffff',
        alpha: 0,
        duration: 0,
        elapsed: 0
    };

    // Draw queue for z-sorted rendering
    var drawQueue = [];

    /**
     * Initialize the renderer.
     * @param {HTMLCanvasElement} canvasElement
     */
    function init(canvasElement) {
        canvas = canvasElement;
        ctx = canvas.getContext('2d');
        pixelRatio = window.devicePixelRatio || 1;

        resize();
        window.addEventListener('resize', resize);

        console.info('[Renderer] Initialized (' + width + 'x' + height + ' @' + pixelRatio + 'x)');
    }

    /**
     * Resize canvas to fill the viewport.
     */
    function resize() {
        width = window.innerWidth;
        height = window.innerHeight;
        canvas.width = width * pixelRatio;
        canvas.height = height * pixelRatio;
        canvas.style.width = width + 'px';
        canvas.style.height = height + 'px';
        ctx.scale(pixelRatio, pixelRatio);
        ctx.imageSmoothingEnabled = false;
    }

    /**
     * Get canvas dimensions.
     * @returns {{width: number, height: number}}
     */
    function getSize() {
        return { width: width, height: height };
    }

    /**
     * Get canvas width.
     * @returns {number}
     */
    function getWidth() {
        return width;
    }

    /**
     * Get canvas height.
     * @returns {number}
     */
    function getHeight() {
        return height;
    }

    /**
     * Get the canvas context.
     * @returns {CanvasRenderingContext2D}
     */
    function getContext() {
        return ctx;
    }

    // ========================================
    // Camera
    // ========================================

    /**
     * Set camera target position.
     * @param {number} x
     * @param {number} y
     */
    function setCameraTarget(x, y) {
        camera.targetX = x;
        camera.targetY = y;
    }

    /**
     * Instantly move camera to position.
     * @param {number} x
     * @param {number} y
     */
    function setCameraPosition(x, y) {
        camera.x = x;
        camera.y = y;
        camera.targetX = x;
        camera.targetY = y;
    }

    /**
     * Set camera zoom level.
     * @param {number} zoom
     */
    function setCameraZoom(zoom) {
        camera.zoom = zoom;
    }

    /**
     * Set camera bounds.
     * @param {number} minX
     * @param {number} minY
     * @param {number} maxX
     * @param {number} maxY
     */
    function setCameraBounds(minX, minY, maxX, maxY) {
        camera.bounds = { minX: minX, minY: minY, maxX: maxX, maxY: maxY };
    }

    /**
     * Update camera position with smooth follow.
     * @param {number} dt - Delta time
     */
    function updateCamera(dt) {
        var Math2 = window.Game.Utils.Math;
        camera.x = Math2.lerp(camera.x, camera.targetX, camera.smoothing);
        camera.y = Math2.lerp(camera.y, camera.targetY, camera.smoothing);

        // Apply bounds
        if (camera.bounds) {
            camera.x = Math2.clamp(camera.x, camera.bounds.minX, camera.bounds.maxX);
            camera.y = Math2.clamp(camera.y, camera.bounds.minY, camera.bounds.maxY);
        }
    }

    /**
     * Convert world coordinates to screen coordinates.
     * @param {number} worldX
     * @param {number} worldY
     * @returns {{x: number, y: number}}
     */
    function worldToScreen(worldX, worldY) {
        return {
            x: (worldX - camera.x) * camera.zoom + width / 2 + shake.offsetX,
            y: (worldY - camera.y) * camera.zoom + height / 2 + shake.offsetY
        };
    }

    /**
     * Convert screen coordinates to world coordinates.
     * @param {number} screenX
     * @param {number} screenY
     * @returns {{x: number, y: number}}
     */
    function screenToWorld(screenX, screenY) {
        return {
            x: (screenX - width / 2 - shake.offsetX) / camera.zoom + camera.x,
            y: (screenY - height / 2 - shake.offsetY) / camera.zoom + camera.y
        };
    }

    // ========================================
    // Screen Shake
    // ========================================

    /**
     * Start screen shake effect.
     * @param {number} intensity - Shake magnitude in pixels
     * @param {number} duration - Duration in seconds
     */
    function startShake(intensity, duration) {
        shake.intensity = intensity;
        shake.duration = duration;
        shake.elapsed = 0;
        shake.decay = true;
    }

    /**
     * Update screen shake.
     * @param {number} dt - Delta time
     */
    function updateShake(dt) {
        if (shake.duration <= 0) {
            shake.offsetX = 0;
            shake.offsetY = 0;
            return;
        }

        shake.elapsed += dt;
        if (shake.elapsed >= shake.duration) {
            shake.duration = 0;
            shake.offsetX = 0;
            shake.offsetY = 0;
            return;
        }

        var progress = shake.elapsed / shake.duration;
        var currentIntensity = shake.decay
            ? shake.intensity * (1 - progress)
            : shake.intensity;

        shake.offsetX = (Math.random() * 2 - 1) * currentIntensity;
        shake.offsetY = (Math.random() * 2 - 1) * currentIntensity;
    }

    // ========================================
    // Flash Effect
    // ========================================

    /**
     * Start a screen flash effect.
     * @param {string} [color='#ffffff'] - Flash color
     * @param {number} [duration=0.2] - Duration in seconds
     * @param {number} [alpha=0.8] - Maximum alpha
     */
    function startFlash(color, duration, alpha) {
        flash.active = true;
        flash.color = color || '#ffffff';
        flash.duration = duration || 0.2;
        flash.alpha = alpha || 0.8;
        flash.elapsed = 0;
    }

    /**
     * Update flash effect.
     * @param {number} dt
     */
    function updateFlash(dt) {
        if (!flash.active) return;
        flash.elapsed += dt;
        if (flash.elapsed >= flash.duration) {
            flash.active = false;
        }
    }

    /**
     * Render flash overlay.
     */
    function renderFlash() {
        if (!flash.active) return;
        var progress = flash.elapsed / flash.duration;
        var alpha = flash.alpha * (1 - progress);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = flash.color;
        ctx.fillRect(0, 0, width, height);
        ctx.restore();
    }

    // ========================================
    // Draw Queue
    // ========================================

    /**
     * Add item to draw queue.
     * @param {number} z - Z-order (lower draws first)
     * @param {function} drawFn - Drawing function
     */
    function addToQueue(z, drawFn) {
        drawQueue.push({ z: z, draw: drawFn });
    }

    /**
     * Sort and render the draw queue, then clear it.
     */
    function flushQueue() {
        drawQueue.sort(function(a, b) { return a.z - b.z; });
        for (var i = 0; i < drawQueue.length; i++) {
            drawQueue[i].draw(ctx);
        }
        drawQueue.length = 0;
    }

    // ========================================
    // Drawing Primitives
    // ========================================

    /**
     * Clear the entire canvas.
     * @param {string} [color] - Background color (default: transparent)
     */
    function clear(color) {
        ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
        if (color) {
            ctx.fillStyle = color;
            ctx.fillRect(0, 0, width, height);
        } else {
            ctx.clearRect(0, 0, width, height);
        }
    }

    /**
     * Draw a filled rectangle.
     * @param {number} x - World X
     * @param {number} y - World Y
     * @param {number} w - Width
     * @param {number} h - Height
     * @param {string} color - Fill color
     * @param {boolean} [useCamera=true] - Whether to apply camera transform
     */
    function drawRect(x, y, w, h, color, useCamera) {
        var pos;
        if (useCamera !== false) {
            pos = worldToScreen(x, y);
            w *= camera.zoom;
            h *= camera.zoom;
        } else {
            pos = { x: x, y: y };
        }
        ctx.fillStyle = color;
        ctx.fillRect(pos.x - w / 2, pos.y - h / 2, w, h);
    }

    /**
     * Draw a rectangle outline.
     * @param {number} x
     * @param {number} y
     * @param {number} w
     * @param {number} h
     * @param {string} color
     * @param {number} [lineWidth=1]
     * @param {boolean} [useCamera=true]
     */
    function drawRectOutline(x, y, w, h, color, lineWidth, useCamera) {
        var pos;
        if (useCamera !== false) {
            pos = worldToScreen(x, y);
            w *= camera.zoom;
            h *= camera.zoom;
        } else {
            pos = { x: x, y: y };
        }
        ctx.strokeStyle = color;
        ctx.lineWidth = lineWidth || 1;
        ctx.strokeRect(pos.x - w / 2, pos.y - h / 2, w, h);
    }

    /**
     * Draw a filled circle.
     * @param {number} x - World X (center)
     * @param {number} y - World Y (center)
     * @param {number} radius
     * @param {string} color
     * @param {boolean} [useCamera=true]
     */
    function drawCircle(x, y, radius, color, useCamera) {
        var pos;
        if (useCamera !== false) {
            pos = worldToScreen(x, y);
            radius *= camera.zoom;
        } else {
            pos = { x: x, y: y };
        }
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, radius, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();
    }

    /**
     * Draw a circle outline.
     * @param {number} x
     * @param {number} y
     * @param {number} radius
     * @param {string} color
     * @param {number} [lineWidth=1]
     * @param {boolean} [useCamera=true]
     */
    function drawCircleOutline(x, y, radius, color, lineWidth, useCamera) {
        var pos;
        if (useCamera !== false) {
            pos = worldToScreen(x, y);
            radius *= camera.zoom;
        } else {
            pos = { x: x, y: y };
        }
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, radius, 0, Math.PI * 2);
        ctx.strokeStyle = color;
        ctx.lineWidth = lineWidth || 1;
        ctx.stroke();
    }

    /**
     * Draw a line.
     * @param {number} x1
     * @param {number} y1
     * @param {number} x2
     * @param {number} y2
     * @param {string} color
     * @param {number} [lineWidth=1]
     * @param {boolean} [useCamera=true]
     */
    function drawLine(x1, y1, x2, y2, color, lineWidth, useCamera) {
        var p1, p2;
        if (useCamera !== false) {
            p1 = worldToScreen(x1, y1);
            p2 = worldToScreen(x2, y2);
        } else {
            p1 = { x: x1, y: y1 };
            p2 = { x: x2, y: y2 };
        }
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.strokeStyle = color;
        ctx.lineWidth = lineWidth || 1;
        ctx.stroke();
    }

    /**
     * Draw text with optional outline.
     * @param {string} text - Text to draw
     * @param {number} x
     * @param {number} y
     * @param {Object} [options] - Drawing options
     * @param {string} [options.color='#ffffff']
     * @param {string} [options.font='16px sans-serif']
     * @param {string} [options.align='center']
     * @param {string} [options.baseline='middle']
     * @param {string} [options.outline] - Outline color
     * @param {number} [options.outlineWidth=2]
     * @param {boolean} [options.useCamera=false]
     * @param {number} [options.maxWidth]
     */
    function drawText(text, x, y, options) {
        options = options || {};
        var pos;
        if (options.useCamera) {
            pos = worldToScreen(x, y);
        } else {
            pos = { x: x, y: y };
        }

        ctx.font = options.font || '16px sans-serif';
        ctx.textAlign = options.align || 'center';
        ctx.textBaseline = options.baseline || 'middle';

        if (options.outline) {
            ctx.strokeStyle = options.outline;
            ctx.lineWidth = options.outlineWidth || 2;
            ctx.lineJoin = 'round';
            if (options.maxWidth) {
                ctx.strokeText(text, pos.x, pos.y, options.maxWidth);
            } else {
                ctx.strokeText(text, pos.x, pos.y);
            }
        }

        ctx.fillStyle = options.color || '#ffffff';
        if (options.maxWidth) {
            ctx.fillText(text, pos.x, pos.y, options.maxWidth);
        } else {
            ctx.fillText(text, pos.x, pos.y);
        }
    }

    /**
     * Draw a progress bar (for HP, MP, XP).
     * @param {number} x - Screen X
     * @param {number} y - Screen Y
     * @param {number} w - Bar width
     * @param {number} h - Bar height
     * @param {number} value - Current value (0-1)
     * @param {string} fillColor - Fill color
     * @param {string} [bgColor='#333333'] - Background color
     * @param {string} [borderColor] - Optional border color
     */
    function drawBar(x, y, w, h, value, fillColor, bgColor, borderColor) {
        // Background
        ctx.fillStyle = bgColor || '#333333';
        ctx.fillRect(x, y, w, h);

        // Fill
        var fillWidth = w * Math.max(0, Math.min(1, value));
        if (fillWidth > 0) {
            ctx.fillStyle = fillColor;
            ctx.fillRect(x, y, fillWidth, h);
        }

        // Border
        if (borderColor) {
            ctx.strokeStyle = borderColor;
            ctx.lineWidth = 1;
            ctx.strokeRect(x, y, w, h);
        }
    }

    /**
     * Draw a tile/sprite from a grid position.
     * Used for dungeon floor/wall rendering.
     * @param {number} gridX - Grid column
     * @param {number} gridY - Grid row
     * @param {number} tileSize - Size of each tile in pixels
     * @param {string} color - Tile color
     * @param {string} [borderColor] - Optional border
     */
    function drawTile(gridX, gridY, tileSize, color, borderColor) {
        var worldX = gridX * tileSize + tileSize / 2;
        var worldY = gridY * tileSize + tileSize / 2;
        var pos = worldToScreen(worldX, worldY);
        var size = tileSize * camera.zoom;

        ctx.fillStyle = color;
        ctx.fillRect(pos.x - size / 2, pos.y - size / 2, size, size);

        if (borderColor) {
            ctx.strokeStyle = borderColor;
            ctx.lineWidth = 0.5;
            ctx.strokeRect(pos.x - size / 2, pos.y - size / 2, size, size);
        }
    }

    /**
     * Draw a simple procedural sprite (character/enemy representation).
     * Creates varied shapes based on the type parameter.
     * @param {number} x - World X
     * @param {number} y - World Y
     * @param {number} size - Sprite size
     * @param {string} bodyColor - Main body color
     * @param {string} [accentColor] - Secondary color for details
     * @param {string} [type='circle'] - Shape type: 'circle', 'diamond', 'triangle', 'square', 'hexagon'
     */
    function drawSprite(x, y, size, bodyColor, accentColor, type) {
        var pos = worldToScreen(x, y);
        var s = size * camera.zoom;
        type = type || 'circle';

        ctx.save();
        ctx.translate(pos.x, pos.y);

        switch (type) {
            case 'diamond':
                ctx.beginPath();
                ctx.moveTo(0, -s / 2);
                ctx.lineTo(s / 2, 0);
                ctx.lineTo(0, s / 2);
                ctx.lineTo(-s / 2, 0);
                ctx.closePath();
                ctx.fillStyle = bodyColor;
                ctx.fill();
                if (accentColor) {
                    ctx.strokeStyle = accentColor;
                    ctx.lineWidth = 2;
                    ctx.stroke();
                }
                break;

            case 'triangle':
                ctx.beginPath();
                ctx.moveTo(0, -s / 2);
                ctx.lineTo(s / 2, s / 2);
                ctx.lineTo(-s / 2, s / 2);
                ctx.closePath();
                ctx.fillStyle = bodyColor;
                ctx.fill();
                if (accentColor) {
                    ctx.strokeStyle = accentColor;
                    ctx.lineWidth = 2;
                    ctx.stroke();
                }
                break;

            case 'hexagon':
                ctx.beginPath();
                for (var i = 0; i < 6; i++) {
                    var angle = (Math.PI / 3) * i - Math.PI / 6;
                    var hx = Math.cos(angle) * s / 2;
                    var hy = Math.sin(angle) * s / 2;
                    if (i === 0) ctx.moveTo(hx, hy);
                    else ctx.lineTo(hx, hy);
                }
                ctx.closePath();
                ctx.fillStyle = bodyColor;
                ctx.fill();
                if (accentColor) {
                    ctx.strokeStyle = accentColor;
                    ctx.lineWidth = 2;
                    ctx.stroke();
                }
                break;

            case 'square':
                ctx.fillStyle = bodyColor;
                ctx.fillRect(-s / 2, -s / 2, s, s);
                if (accentColor) {
                    ctx.strokeStyle = accentColor;
                    ctx.lineWidth = 2;
                    ctx.strokeRect(-s / 2, -s / 2, s, s);
                }
                break;

            default: // circle
                ctx.beginPath();
                ctx.arc(0, 0, s / 2, 0, Math.PI * 2);
                ctx.fillStyle = bodyColor;
                ctx.fill();
                if (accentColor) {
                    ctx.strokeStyle = accentColor;
                    ctx.lineWidth = 2;
                    ctx.stroke();
                }
                // Eyes
                ctx.fillStyle = accentColor || '#ffffff';
                ctx.beginPath();
                ctx.arc(-s * 0.15, -s * 0.1, s * 0.08, 0, Math.PI * 2);
                ctx.arc(s * 0.15, -s * 0.1, s * 0.08, 0, Math.PI * 2);
                ctx.fill();
                break;
        }

        ctx.restore();
    }

    /**
     * Draw a gradient background.
     * @param {string} topColor
     * @param {string} bottomColor
     */
    function drawGradientBg(topColor, bottomColor) {
        var gradient = ctx.createLinearGradient(0, 0, 0, height);
        gradient.addColorStop(0, topColor);
        gradient.addColorStop(1, bottomColor);
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, width, height);
    }

    /**
     * Draw a rounded rectangle.
     * @param {number} x
     * @param {number} y
     * @param {number} w
     * @param {number} h
     * @param {number} radius
     * @param {string} fillColor
     * @param {string} [strokeColor]
     */
    function drawRoundedRect(x, y, w, h, radius, fillColor, strokeColor) {
        ctx.beginPath();
        ctx.moveTo(x + radius, y);
        ctx.lineTo(x + w - radius, y);
        ctx.arcTo(x + w, y, x + w, y + radius, radius);
        ctx.lineTo(x + w, y + h - radius);
        ctx.arcTo(x + w, y + h, x + w - radius, y + h, radius);
        ctx.lineTo(x + radius, y + h);
        ctx.arcTo(x, y + h, x, y + h - radius, radius);
        ctx.lineTo(x, y + radius);
        ctx.arcTo(x, y, x + radius, y, radius);
        ctx.closePath();

        if (fillColor) {
            ctx.fillStyle = fillColor;
            ctx.fill();
        }
        if (strokeColor) {
            ctx.strokeStyle = strokeColor;
            ctx.lineWidth = 1;
            ctx.stroke();
        }
    }

    /**
     * Set global alpha.
     * @param {number} alpha
     */
    function setAlpha(alpha) {
        ctx.globalAlpha = alpha;
    }

    /**
     * Reset global alpha to 1.
     */
    function resetAlpha() {
        ctx.globalAlpha = 1;
    }

    /**
     * Save canvas state.
     */
    function save() {
        ctx.save();
    }

    /**
     * Restore canvas state.
     */
    function restore() {
        ctx.restore();
    }

    /**
     * Main update function for renderer effects.
     * @param {number} dt - Delta time in seconds
     */
    function update(dt) {
        updateCamera(dt);
        updateShake(dt);
        updateFlash(dt);
    }

    // Export to namespace
    window.Game.Engine.Renderer = {
        init: init,
        resize: resize,
        getSize: getSize,
        getWidth: getWidth,
        getHeight: getHeight,
        getContext: getContext,
        update: update,
        // Camera
        setCameraTarget: setCameraTarget,
        setCameraPosition: setCameraPosition,
        setCameraZoom: setCameraZoom,
        setCameraBounds: setCameraBounds,
        worldToScreen: worldToScreen,
        screenToWorld: screenToWorld,
        camera: camera,
        // Effects
        startShake: startShake,
        startFlash: startFlash,
        renderFlash: renderFlash,
        // Draw queue
        addToQueue: addToQueue,
        flushQueue: flushQueue,
        // Drawing primitives
        clear: clear,
        drawRect: drawRect,
        drawRectOutline: drawRectOutline,
        drawCircle: drawCircle,
        drawCircleOutline: drawCircleOutline,
        drawLine: drawLine,
        drawText: drawText,
        drawBar: drawBar,
        drawTile: drawTile,
        drawSprite: drawSprite,
        drawGradientBg: drawGradientBg,
        drawRoundedRect: drawRoundedRect,
        setAlpha: setAlpha,
        resetAlpha: resetAlpha,
        save: save,
        restore: restore
    };
})();
