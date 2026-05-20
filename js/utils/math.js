/**
 * @fileoverview Math utility functions for the game engine.
 * Provides interpolation, clamping, distance calculations, easing functions,
 * random number generation, and a Vector2 class.
 */
'use strict';

window.Game = window.Game || {};
window.Game.Utils = window.Game.Utils || {};

(function() {
    /**
     * Linear interpolation between two values.
     * @param {number} a - Start value
     * @param {number} b - End value
     * @param {number} t - Interpolation factor (0-1)
     * @returns {number}
     */
    function lerp(a, b, t) {
        return a + (b - a) * t;
    }

    /**
     * Clamp a value between min and max.
     * @param {number} value - Value to clamp
     * @param {number} min - Minimum value
     * @param {number} max - Maximum value
     * @returns {number}
     */
    function clamp(value, min, max) {
        if (value < min) return min;
        if (value > max) return max;
        return value;
    }

    /**
     * Calculate Euclidean distance between two points.
     * @param {number} x1
     * @param {number} y1
     * @param {number} x2
     * @param {number} y2
     * @returns {number}
     */
    function distance(x1, y1, x2, y2) {
        var dx = x2 - x1;
        var dy = y2 - y1;
        return Math.sqrt(dx * dx + dy * dy);
    }

    /**
     * Calculate squared distance (avoids sqrt for comparisons).
     * @param {number} x1
     * @param {number} y1
     * @param {number} x2
     * @param {number} y2
     * @returns {number}
     */
    function distanceSq(x1, y1, x2, y2) {
        var dx = x2 - x1;
        var dy = y2 - y1;
        return dx * dx + dy * dy;
    }

    /**
     * Normalize a value from one range to another.
     * @param {number} value - Input value
     * @param {number} min - Input range minimum
     * @param {number} max - Input range maximum
     * @param {number} [newMin=0] - Output range minimum
     * @param {number} [newMax=1] - Output range maximum
     * @returns {number}
     */
    function normalize(value, min, max, newMin, newMax) {
        newMin = newMin !== undefined ? newMin : 0;
        newMax = newMax !== undefined ? newMax : 1;
        var normalized = (value - min) / (max - min);
        return newMin + normalized * (newMax - newMin);
    }

    /**
     * Smooth step easing (ease in and out).
     * @param {number} t - Value between 0 and 1
     * @returns {number}
     */
    function easeInOut(t) {
        return t < 0.5
            ? 4 * t * t * t
            : 1 - Math.pow(-2 * t + 2, 3) / 2;
    }

    /**
     * Ease in quadratic.
     * @param {number} t - Value between 0 and 1
     * @returns {number}
     */
    function easeIn(t) {
        return t * t;
    }

    /**
     * Ease out quadratic.
     * @param {number} t - Value between 0 and 1
     * @returns {number}
     */
    function easeOut(t) {
        return 1 - (1 - t) * (1 - t);
    }

    /**
     * Ease out bounce.
     * @param {number} t - Value between 0 and 1
     * @returns {number}
     */
    function easeOutBounce(t) {
        var n1 = 7.5625;
        var d1 = 2.75;
        if (t < 1 / d1) {
            return n1 * t * t;
        } else if (t < 2 / d1) {
            t -= 1.5 / d1;
            return n1 * t * t + 0.75;
        } else if (t < 2.5 / d1) {
            t -= 2.25 / d1;
            return n1 * t * t + 0.9375;
        } else {
            t -= 2.625 / d1;
            return n1 * t * t + 0.984375;
        }
    }

    /**
     * Ease out elastic.
     * @param {number} t - Value between 0 and 1
     * @returns {number}
     */
    function easeOutElastic(t) {
        var c4 = (2 * Math.PI) / 3;
        if (t === 0) return 0;
        if (t === 1) return 1;
        return Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * c4) + 1;
    }

    /**
     * Ease in elastic.
     * @param {number} t - Value between 0 and 1
     * @returns {number}
     */
    function easeInElastic(t) {
        var c4 = (2 * Math.PI) / 3;
        if (t === 0) return 0;
        if (t === 1) return 1;
        return -Math.pow(2, 10 * t - 10) * Math.sin((t * 10 - 10.75) * c4);
    }

    /**
     * Ease in out back (overshoot).
     * @param {number} t - Value between 0 and 1
     * @returns {number}
     */
    function easeInOutBack(t) {
        var c1 = 1.70158;
        var c2 = c1 * 1.525;
        if (t < 0.5) {
            return (Math.pow(2 * t, 2) * ((c2 + 1) * 2 * t - c2)) / 2;
        }
        return (Math.pow(2 * t - 2, 2) * ((c2 + 1) * (t * 2 - 2) + c2) + 2) / 2;
    }

    /**
     * Generate a random float between min and max.
     * @param {number} min
     * @param {number} max
     * @returns {number}
     */
    function randomRange(min, max) {
        return min + Math.random() * (max - min);
    }

    /**
     * Generate a random integer between min (inclusive) and max (inclusive).
     * @param {number} min
     * @param {number} max
     * @returns {number}
     */
    function randomInt(min, max) {
        min = Math.ceil(min);
        max = Math.floor(max);
        return Math.floor(Math.random() * (max - min + 1)) + min;
    }

    /**
     * Shuffle an array in place using Fisher-Yates algorithm.
     * @param {Array} array
     * @returns {Array} The shuffled array
     */
    function shuffleArray(array) {
        for (var i = array.length - 1; i > 0; i--) {
            var j = Math.floor(Math.random() * (i + 1));
            var temp = array[i];
            array[i] = array[j];
            array[j] = temp;
        }
        return array;
    }

    /**
     * Convert degrees to radians.
     * @param {number} degrees
     * @returns {number}
     */
    function degToRad(degrees) {
        return degrees * (Math.PI / 180);
    }

    /**
     * Convert radians to degrees.
     * @param {number} radians
     * @returns {number}
     */
    function radToDeg(radians) {
        return radians * (180 / Math.PI);
    }

    /**
     * Get angle between two points in radians.
     * @param {number} x1
     * @param {number} y1
     * @param {number} x2
     * @param {number} y2
     * @returns {number}
     */
    function angleBetween(x1, y1, x2, y2) {
        return Math.atan2(y2 - y1, x2 - x1);
    }

    /**
     * 2D Vector class for position, velocity, and direction calculations.
     */
    function Vector2(x, y) {
        this.x = x || 0;
        this.y = y || 0;
    }

    Vector2.prototype.clone = function() {
        return new Vector2(this.x, this.y);
    };

    Vector2.prototype.set = function(x, y) {
        this.x = x;
        this.y = y;
        return this;
    };

    Vector2.prototype.add = function(v) {
        this.x += v.x;
        this.y += v.y;
        return this;
    };

    Vector2.prototype.sub = function(v) {
        this.x -= v.x;
        this.y -= v.y;
        return this;
    };

    Vector2.prototype.scale = function(s) {
        this.x *= s;
        this.y *= s;
        return this;
    };

    Vector2.prototype.length = function() {
        return Math.sqrt(this.x * this.x + this.y * this.y);
    };

    Vector2.prototype.lengthSq = function() {
        return this.x * this.x + this.y * this.y;
    };

    Vector2.prototype.normalize = function() {
        var len = this.length();
        if (len > 0) {
            this.x /= len;
            this.y /= len;
        }
        return this;
    };

    Vector2.prototype.dot = function(v) {
        return this.x * v.x + this.y * v.y;
    };

    Vector2.prototype.distanceTo = function(v) {
        var dx = v.x - this.x;
        var dy = v.y - this.y;
        return Math.sqrt(dx * dx + dy * dy);
    };

    Vector2.prototype.angle = function() {
        return Math.atan2(this.y, this.x);
    };

    Vector2.prototype.rotate = function(angle) {
        var cos = Math.cos(angle);
        var sin = Math.sin(angle);
        var x = this.x * cos - this.y * sin;
        var y = this.x * sin + this.y * cos;
        this.x = x;
        this.y = y;
        return this;
    };

    Vector2.prototype.lerp = function(v, t) {
        this.x = lerp(this.x, v.x, t);
        this.y = lerp(this.y, v.y, t);
        return this;
    };

    /**
     * Create a vector from angle and magnitude.
     * @param {number} angle - Angle in radians
     * @param {number} magnitude
     * @returns {Vector2}
     */
    Vector2.fromAngle = function(angle, magnitude) {
        magnitude = magnitude || 1;
        return new Vector2(
            Math.cos(angle) * magnitude,
            Math.sin(angle) * magnitude
        );
    };

    /**
     * Static zero vector.
     * @returns {Vector2}
     */
    Vector2.zero = function() {
        return new Vector2(0, 0);
    };

    // Export to namespace
    window.Game.Utils.Math = {
        lerp: lerp,
        clamp: clamp,
        distance: distance,
        distanceSq: distanceSq,
        normalize: normalize,
        easeIn: easeIn,
        easeOut: easeOut,
        easeInOut: easeInOut,
        easeOutBounce: easeOutBounce,
        easeOutElastic: easeOutElastic,
        easeInElastic: easeInElastic,
        easeInOutBack: easeInOutBack,
        randomRange: randomRange,
        randomInt: randomInt,
        shuffleArray: shuffleArray,
        degToRad: degToRad,
        radToDeg: radToDeg,
        angleBetween: angleBetween,
        Vector2: Vector2
    };
})();
