/**
 * @fileoverview Particle system with object pooling.
 * Supports damage numbers, gem explosions, sparkles, loot glow, healing effects.
 * Uses gravity, fade, and scale animations for visual variety.
 */
'use strict';

window.Game = window.Game || {};
window.Game.Engine = window.Game.Engine || {};

(function() {
    // Particle pool
    var MAX_PARTICLES = 500;
    var particles = [];
    var activeCount = 0;

    // Pre-allocate particle objects
    for (var i = 0; i < MAX_PARTICLES; i++) {
        particles.push(createParticle());
    }

    /**
     * Create a blank particle object.
     * @returns {Object}
     */
    function createParticle() {
        return {
            active: false,
            x: 0,
            y: 0,
            vx: 0,
            vy: 0,
            ax: 0,
            ay: 0,
            life: 0,
            maxLife: 0,
            size: 1,
            startSize: 1,
            endSize: 0,
            alpha: 1,
            startAlpha: 1,
            endAlpha: 0,
            color: '#ffffff',
            type: 'circle', // 'circle', 'square', 'text', 'ring'
            text: '',
            font: '14px sans-serif',
            rotation: 0,
            rotationSpeed: 0,
            gravity: 0,
            friction: 1,
            scaleOverLife: true,
            fadeOverLife: true
        };
    }

    /**
     * Get an inactive particle from the pool.
     * @returns {Object|null}
     */
    function getParticle() {
        for (var i = 0; i < MAX_PARTICLES; i++) {
            if (!particles[i].active) {
                return particles[i];
            }
        }
        // Pool exhausted - reuse oldest
        return particles[0];
    }

    /**
     * Spawn a single particle.
     * @param {Object} config - Particle configuration
     * @returns {Object} The spawned particle
     */
    function spawn(config) {
        var p = getParticle();

        p.active = true;
        p.x = config.x || 0;
        p.y = config.y || 0;
        p.vx = config.vx || 0;
        p.vy = config.vy || 0;
        p.ax = config.ax || 0;
        p.ay = config.ay || 0;
        p.life = 0;
        p.maxLife = config.maxLife || 1;
        p.size = config.size || 4;
        p.startSize = config.size || 4;
        p.endSize = config.endSize !== undefined ? config.endSize : 0;
        p.alpha = config.alpha !== undefined ? config.alpha : 1;
        p.startAlpha = config.alpha !== undefined ? config.alpha : 1;
        p.endAlpha = config.endAlpha !== undefined ? config.endAlpha : 0;
        p.color = config.color || '#ffffff';
        p.type = config.type || 'circle';
        p.text = config.text || '';
        p.font = config.font || '14px sans-serif';
        p.rotation = config.rotation || 0;
        p.rotationSpeed = config.rotationSpeed || 0;
        p.gravity = config.gravity || 0;
        p.friction = config.friction !== undefined ? config.friction : 1;
        p.scaleOverLife = config.scaleOverLife !== undefined ? config.scaleOverLife : true;
        p.fadeOverLife = config.fadeOverLife !== undefined ? config.fadeOverLife : true;

        activeCount++;
        return p;
    }

    /**
     * Spawn a burst of particles at a position.
     * @param {number} x - Origin X
     * @param {number} y - Origin Y
     * @param {number} count - Number of particles
     * @param {Object} config - Base particle config
     */
    function burst(x, y, count, config) {
        var Math2 = window.Game.Utils.Math;
        for (var i = 0; i < count; i++) {
            var angle = (Math.PI * 2 / count) * i + Math2.randomRange(-0.3, 0.3);
            var speed = Math2.randomRange(config.minSpeed || 50, config.maxSpeed || 150);
            var life = Math2.randomRange(config.minLife || 0.3, config.maxLife || 1.0);
            var size = Math2.randomRange(config.minSize || 2, config.maxSize || 6);

            spawn({
                x: x + Math2.randomRange(-5, 5),
                y: y + Math2.randomRange(-5, 5),
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                maxLife: life,
                size: size,
                endSize: config.endSize !== undefined ? config.endSize : 0,
                color: config.color || '#ffffff',
                type: config.type || 'circle',
                gravity: config.gravity || 0,
                friction: config.friction || 0.98,
                alpha: config.alpha || 1,
                endAlpha: config.endAlpha || 0
            });
        }
    }

    // ========================================
    // Preset Emitters
    // ========================================

    /**
     * Spawn a damage number that floats upward.
     * @param {number} x - World X
     * @param {number} y - World Y
     * @param {number|string} amount - Damage amount or text
     * @param {string} [color='#ff4444'] - Text color
     * @param {boolean} [critical=false] - Is critical hit
     */
    function emitDamageNumber(x, y, amount, color, critical) {
        var Math2 = window.Game.Utils.Math;
        spawn({
            x: x + Math2.randomRange(-10, 10),
            y: y,
            vx: Math2.randomRange(-20, 20),
            vy: -80 - (critical ? 40 : 0),
            gravity: 100,
            maxLife: critical ? 1.2 : 0.9,
            size: critical ? 20 : 14,
            endSize: critical ? 16 : 10,
            color: color || '#ff4444',
            type: 'text',
            text: String(amount),
            font: (critical ? 'bold 20px' : '14px') + ' sans-serif',
            fadeOverLife: true,
            scaleOverLife: false,
            friction: 0.99
        });
    }

    /**
     * Spawn gem explosion particles (colored per element).
     * @param {number} x - World X
     * @param {number} y - World Y
     * @param {string} color - Gem color
     * @param {number} [count=8]
     */
    function emitGemExplosion(x, y, color, count) {
        count = count || 8;
        burst(x, y, count, {
            color: color,
            minSpeed: 80,
            maxSpeed: 200,
            minLife: 0.3,
            maxLife: 0.7,
            minSize: 3,
            maxSize: 8,
            gravity: 200,
            friction: 0.96,
            type: 'square'
        });
    }

    /**
     * Spawn sparkle/glitter effect (for level up, rare items).
     * @param {number} x - Center X
     * @param {number} y - Center Y
     * @param {number} [count=12]
     * @param {string} [color='#ffdd44']
     */
    function emitSparkles(x, y, count, color) {
        count = count || 12;
        color = color || '#ffdd44';
        var Math2 = window.Game.Utils.Math;

        for (var i = 0; i < count; i++) {
            var angle = Math2.randomRange(0, Math.PI * 2);
            var dist = Math2.randomRange(0, 30);
            var speed = Math2.randomRange(20, 60);

            spawn({
                x: x + Math.cos(angle) * dist,
                y: y + Math.sin(angle) * dist,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed - 30,
                gravity: -20, // Float upward
                maxLife: Math2.randomRange(0.5, 1.2),
                size: Math2.randomRange(2, 5),
                endSize: 0,
                color: color,
                type: 'circle',
                friction: 0.97
            });
        }
    }

    /**
     * Spawn loot drop glow particles.
     * @param {number} x - Loot X
     * @param {number} y - Loot Y
     * @param {string} [color='#44ff88']
     */
    function emitLootGlow(x, y, color) {
        color = color || '#44ff88';
        var Math2 = window.Game.Utils.Math;

        for (var i = 0; i < 3; i++) {
            spawn({
                x: x + Math2.randomRange(-8, 8),
                y: y + Math2.randomRange(-5, 5),
                vx: Math2.randomRange(-10, 10),
                vy: Math2.randomRange(-30, -60),
                gravity: 0,
                maxLife: Math2.randomRange(0.6, 1.0),
                size: Math2.randomRange(2, 4),
                endSize: 0,
                color: color,
                type: 'circle',
                alpha: 0.8,
                endAlpha: 0,
                friction: 0.99
            });
        }
    }

    /**
     * Spawn healing effect particles.
     * Green crosses that float upward.
     * @param {number} x
     * @param {number} y
     * @param {number} [count=6]
     */
    function emitHeal(x, y, count) {
        count = count || 6;
        var Math2 = window.Game.Utils.Math;

        for (var i = 0; i < count; i++) {
            spawn({
                x: x + Math2.randomRange(-15, 15),
                y: y + Math2.randomRange(-10, 10),
                vx: Math2.randomRange(-15, 15),
                vy: Math2.randomRange(-60, -100),
                gravity: 0,
                maxLife: Math2.randomRange(0.7, 1.2),
                size: Math2.randomRange(6, 10),
                endSize: 2,
                color: '#44ff88',
                type: 'text',
                text: '+',
                font: 'bold 12px sans-serif',
                friction: 0.98
            });
        }
    }

    /**
     * Spawn fire/trail particles.
     * @param {number} x
     * @param {number} y
     * @param {string} [color='#ff6622']
     */
    function emitFire(x, y, color) {
        color = color || '#ff6622';
        var Math2 = window.Game.Utils.Math;

        spawn({
            x: x + Math2.randomRange(-3, 3),
            y: y,
            vx: Math2.randomRange(-10, 10),
            vy: Math2.randomRange(-40, -80),
            gravity: -50,
            maxLife: Math2.randomRange(0.3, 0.6),
            size: Math2.randomRange(4, 8),
            endSize: 1,
            color: color,
            type: 'circle',
            alpha: 0.9,
            endAlpha: 0,
            friction: 0.98
        });
    }

    /**
     * Spawn impact/hit particles.
     * @param {number} x
     * @param {number} y
     * @param {string} [color='#ffffff']
     */
    function emitImpact(x, y, color) {
        burst(x, y, 6, {
            color: color || '#ffffff',
            minSpeed: 100,
            maxSpeed: 250,
            minLife: 0.1,
            maxLife: 0.3,
            minSize: 2,
            maxSize: 5,
            gravity: 0,
            friction: 0.94
        });
    }

    // ========================================
    // Update and Render
    // ========================================

    /**
     * Update all active particles.
     * @param {number} dt - Delta time in seconds
     */
    function update(dt) {
        activeCount = 0;

        for (var i = 0; i < MAX_PARTICLES; i++) {
            var p = particles[i];
            if (!p.active) continue;

            // Update life
            p.life += dt;
            if (p.life >= p.maxLife) {
                p.active = false;
                continue;
            }

            activeCount++;
            var lifeProgress = p.life / p.maxLife;

            // Apply gravity
            p.vy += (p.gravity + p.ay) * dt;
            p.vx += p.ax * dt;

            // Apply friction
            p.vx *= p.friction;
            p.vy *= p.friction;

            // Update position
            p.x += p.vx * dt;
            p.y += p.vy * dt;

            // Update rotation
            p.rotation += p.rotationSpeed * dt;

            // Interpolate size
            if (p.scaleOverLife) {
                var Math2 = window.Game.Utils.Math;
                p.size = Math2.lerp(p.startSize, p.endSize, lifeProgress);
            }

            // Interpolate alpha
            if (p.fadeOverLife) {
                var Math3 = window.Game.Utils.Math;
                p.alpha = Math3.lerp(p.startAlpha, p.endAlpha, lifeProgress);
            }
        }
    }

    /**
     * Render all active particles.
     * @param {boolean} [useCamera=true] - Apply camera transform
     */
    function render(useCamera) {
        var renderer = window.Game.Engine.Renderer;
        var ctx = renderer.getContext();

        for (var i = 0; i < MAX_PARTICLES; i++) {
            var p = particles[i];
            if (!p.active) continue;
            if (p.size <= 0 || p.alpha <= 0) continue;

            var pos;
            if (useCamera !== false) {
                pos = renderer.worldToScreen(p.x, p.y);
            } else {
                pos = { x: p.x, y: p.y };
            }

            ctx.save();
            ctx.globalAlpha = Math.max(0, Math.min(1, p.alpha));
            ctx.translate(pos.x, pos.y);

            if (p.rotation !== 0) {
                ctx.rotate(p.rotation);
            }

            switch (p.type) {
                case 'square':
                    ctx.fillStyle = p.color;
                    ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
                    break;

                case 'ring':
                    ctx.beginPath();
                    ctx.arc(0, 0, p.size, 0, Math.PI * 2);
                    ctx.strokeStyle = p.color;
                    ctx.lineWidth = 2;
                    ctx.stroke();
                    break;

                case 'text':
                    ctx.font = p.font;
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    // Outline
                    ctx.strokeStyle = '#000000';
                    ctx.lineWidth = 3;
                    ctx.lineJoin = 'round';
                    ctx.strokeText(p.text, 0, 0);
                    // Fill
                    ctx.fillStyle = p.color;
                    ctx.fillText(p.text, 0, 0);
                    break;

                default: // circle
                    ctx.beginPath();
                    ctx.arc(0, 0, p.size / 2, 0, Math.PI * 2);
                    ctx.fillStyle = p.color;
                    ctx.fill();
                    break;
            }

            ctx.restore();
        }
    }

    /**
     * Clear all active particles.
     */
    function clear() {
        for (var i = 0; i < MAX_PARTICLES; i++) {
            particles[i].active = false;
        }
        activeCount = 0;
    }

    /**
     * Get current active particle count.
     * @returns {number}
     */
    function getActiveCount() {
        return activeCount;
    }

    // Export to namespace
    window.Game.Engine.Particles = {
        spawn: spawn,
        burst: burst,
        update: update,
        render: render,
        clear: clear,
        getActiveCount: getActiveCount,
        // Preset emitters
        emitDamageNumber: emitDamageNumber,
        emitGemExplosion: emitGemExplosion,
        emitSparkles: emitSparkles,
        emitLootGlow: emitLootGlow,
        emitHeal: emitHeal,
        emitFire: emitFire,
        emitImpact: emitImpact
    };
})();
