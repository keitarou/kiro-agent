/**
 * @fileoverview DOM helpers, formatters, utility classes (EventEmitter, ObjectPool).
 * General-purpose helper functions used throughout the game.
 */
'use strict';

window.Game = window.Game || {};
window.Game.Utils = window.Game.Utils || {};

(function() {
    // ========================================
    // DOM Helpers
    // ========================================

    /**
     * Query selector shorthand.
     * @param {string} selector
     * @param {Element} [parent=document]
     * @returns {Element|null}
     */
    function $(selector, parent) {
        return (parent || document).querySelector(selector);
    }

    /**
     * Query selector all shorthand.
     * @param {string} selector
     * @param {Element} [parent=document]
     * @returns {NodeList}
     */
    function $$(selector, parent) {
        return (parent || document).querySelectorAll(selector);
    }

    /**
     * Create a DOM element with attributes and children.
     * @param {string} tag - Element tag name
     * @param {Object} [attrs] - Attributes to set
     * @param {Array<Element|string>} [children] - Child elements or text
     * @returns {Element}
     */
    function createElement(tag, attrs, children) {
        var el = document.createElement(tag);
        if (attrs) {
            for (var key in attrs) {
                if (attrs.hasOwnProperty(key)) {
                    if (key === 'className') {
                        el.className = attrs[key];
                    } else if (key === 'style' && typeof attrs[key] === 'object') {
                        for (var prop in attrs[key]) {
                            if (attrs[key].hasOwnProperty(prop)) {
                                el.style[prop] = attrs[key][prop];
                            }
                        }
                    } else if (key.startsWith('on')) {
                        el.addEventListener(key.slice(2).toLowerCase(), attrs[key]);
                    } else {
                        el.setAttribute(key, attrs[key]);
                    }
                }
            }
        }
        if (children) {
            for (var i = 0; i < children.length; i++) {
                if (typeof children[i] === 'string') {
                    el.appendChild(document.createTextNode(children[i]));
                } else if (children[i]) {
                    el.appendChild(children[i]);
                }
            }
        }
        return el;
    }

    /**
     * Show a DOM element.
     * @param {Element} el
     */
    function show(el) {
        if (el) el.style.display = '';
    }

    /**
     * Hide a DOM element.
     * @param {Element} el
     */
    function hide(el) {
        if (el) el.style.display = 'none';
    }

    /**
     * Toggle visibility of a DOM element.
     * @param {Element} el
     * @param {boolean} [visible]
     */
    function toggle(el, visible) {
        if (!el) return;
        if (visible !== undefined) {
            el.style.display = visible ? '' : 'none';
        } else {
            el.style.display = el.style.display === 'none' ? '' : 'none';
        }
    }

    /**
     * Add class to element.
     * @param {Element} el
     * @param {string} className
     */
    function addClass(el, className) {
        if (el) el.classList.add(className);
    }

    /**
     * Remove class from element.
     * @param {Element} el
     * @param {string} className
     */
    function removeClass(el, className) {
        if (el) el.classList.remove(className);
    }

    /**
     * Toggle class on element.
     * @param {Element} el
     * @param {string} className
     * @param {boolean} [force]
     */
    function toggleClass(el, className, force) {
        if (el) el.classList.toggle(className, force);
    }

    // ========================================
    // Number and String Formatting
    // ========================================

    /**
     * Format a number with Japanese-style large number suffixes.
     * Uses 万 (10k), 億 (100M), 兆 (1T).
     * @param {number} num
     * @returns {string}
     */
    function formatNumber(num) {
        if (num === undefined || num === null) return '0';
        if (num < 0) return '-' + formatNumber(-num);

        if (num >= 1000000000000) {
            return (num / 1000000000000).toFixed(1) + '兆';
        }
        if (num >= 100000000) {
            return (num / 100000000).toFixed(1) + '億';
        }
        if (num >= 10000) {
            return (num / 10000).toFixed(1) + '万';
        }
        if (num >= 1000) {
            return num.toLocaleString('ja-JP');
        }
        return Math.floor(num).toString();
    }

    /**
     * Format time in seconds to mm:ss or hh:mm:ss.
     * @param {number} seconds
     * @returns {string}
     */
    function formatTime(seconds) {
        seconds = Math.floor(seconds);
        var h = Math.floor(seconds / 3600);
        var m = Math.floor((seconds % 3600) / 60);
        var s = seconds % 60;
        if (h > 0) {
            return h + ':' + (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
        }
        return m + ':' + (s < 10 ? '0' : '') + s;
    }

    /**
     * Format a percentage value.
     * @param {number} value - Current value
     * @param {number} max - Maximum value
     * @param {number} [decimals=0] - Decimal places
     * @returns {string}
     */
    function formatPercent(value, max, decimals) {
        decimals = decimals || 0;
        if (max === 0) return '0%';
        return ((value / max) * 100).toFixed(decimals) + '%';
    }

    // ========================================
    // Utility Functions
    // ========================================

    /**
     * Deep clone an object (JSON-safe only).
     * @param {*} obj
     * @returns {*}
     */
    function deepClone(obj) {
        if (obj === null || typeof obj !== 'object') return obj;
        return JSON.parse(JSON.stringify(obj));
    }

    /**
     * Debounce a function call.
     * @param {function} func
     * @param {number} delay - Delay in milliseconds
     * @returns {function}
     */
    function debounce(func, delay) {
        var timer = null;
        return function() {
            var context = this;
            var args = arguments;
            if (timer) clearTimeout(timer);
            timer = setTimeout(function() {
                func.apply(context, args);
                timer = null;
            }, delay);
        };
    }

    /**
     * Throttle a function call.
     * @param {function} func
     * @param {number} limit - Minimum time between calls in ms
     * @returns {function}
     */
    function throttle(func, limit) {
        var lastCall = 0;
        return function() {
            var now = Date.now();
            if (now - lastCall >= limit) {
                lastCall = now;
                func.apply(this, arguments);
            }
        };
    }

    /**
     * Delay execution (promise-like for callback).
     * @param {number} ms - Milliseconds
     * @param {function} [callback]
     * @returns {number} Timer ID
     */
    function delay(ms, callback) {
        return setTimeout(callback || function() {}, ms);
    }

    /**
     * Generate a unique ID.
     * @returns {string}
     */
    var _idCounter = 0;
    function generateId() {
        _idCounter++;
        return 'id_' + Date.now().toString(36) + '_' + _idCounter.toString(36);
    }

    // ========================================
    // EventEmitter Class
    // ========================================

    /**
     * Simple event emitter for decoupled communication between systems.
     * @constructor
     */
    function EventEmitter() {
        this._listeners = {};
    }

    /**
     * Register an event listener.
     * @param {string} event - Event name
     * @param {function} callback
     * @param {*} [context] - Callback context
     * @returns {EventEmitter}
     */
    EventEmitter.prototype.on = function(event, callback, context) {
        if (!this._listeners[event]) {
            this._listeners[event] = [];
        }
        this._listeners[event].push({
            fn: callback,
            ctx: context || null,
            once: false
        });
        return this;
    };

    /**
     * Register a one-time event listener.
     * @param {string} event
     * @param {function} callback
     * @param {*} [context]
     * @returns {EventEmitter}
     */
    EventEmitter.prototype.once = function(event, callback, context) {
        if (!this._listeners[event]) {
            this._listeners[event] = [];
        }
        this._listeners[event].push({
            fn: callback,
            ctx: context || null,
            once: true
        });
        return this;
    };

    /**
     * Remove an event listener.
     * @param {string} event
     * @param {function} [callback] - If omitted, removes all listeners for event
     * @returns {EventEmitter}
     */
    EventEmitter.prototype.off = function(event, callback) {
        if (!this._listeners[event]) return this;
        if (!callback) {
            delete this._listeners[event];
            return this;
        }
        this._listeners[event] = this._listeners[event].filter(function(listener) {
            return listener.fn !== callback;
        });
        return this;
    };

    /**
     * Emit an event.
     * @param {string} event
     * @param {...*} args - Arguments to pass to listeners
     * @returns {EventEmitter}
     */
    EventEmitter.prototype.emit = function(event) {
        if (!this._listeners[event]) return this;
        var args = Array.prototype.slice.call(arguments, 1);
        var listeners = this._listeners[event].slice();
        var toRemove = [];
        for (var i = 0; i < listeners.length; i++) {
            listeners[i].fn.apply(listeners[i].ctx, args);
            if (listeners[i].once) {
                toRemove.push(listeners[i]);
            }
        }
        // Remove once listeners
        for (var j = 0; j < toRemove.length; j++) {
            var idx = this._listeners[event].indexOf(toRemove[j]);
            if (idx !== -1) {
                this._listeners[event].splice(idx, 1);
            }
        }
        return this;
    };

    /**
     * Remove all listeners.
     * @returns {EventEmitter}
     */
    EventEmitter.prototype.removeAll = function() {
        this._listeners = {};
        return this;
    };

    // ========================================
    // ObjectPool Class
    // ========================================

    /**
     * Object pool for reusing objects and reducing GC pressure.
     * Used primarily for particles and projectiles.
     * @param {function} factory - Function that creates a new object
     * @param {function} [reset] - Function that resets an object for reuse
     * @param {number} [initialSize=32] - Initial pool size
     */
    function ObjectPool(factory, reset, initialSize) {
        this._factory = factory;
        this._reset = reset || null;
        this._pool = [];
        this._active = [];

        initialSize = initialSize || 32;
        for (var i = 0; i < initialSize; i++) {
            this._pool.push(this._factory());
        }
    }

    /**
     * Get an object from the pool.
     * @returns {*} Object from pool or newly created
     */
    ObjectPool.prototype.get = function() {
        var obj;
        if (this._pool.length > 0) {
            obj = this._pool.pop();
        } else {
            obj = this._factory();
        }
        this._active.push(obj);
        return obj;
    };

    /**
     * Release an object back to the pool.
     * @param {*} obj - Object to release
     */
    ObjectPool.prototype.release = function(obj) {
        var idx = this._active.indexOf(obj);
        if (idx !== -1) {
            this._active.splice(idx, 1);
        }
        if (this._reset) {
            this._reset(obj);
        }
        this._pool.push(obj);
    };

    /**
     * Release all active objects back to the pool.
     */
    ObjectPool.prototype.releaseAll = function() {
        while (this._active.length > 0) {
            var obj = this._active.pop();
            if (this._reset) {
                this._reset(obj);
            }
            this._pool.push(obj);
        }
    };

    /**
     * Get the number of active objects.
     * @returns {number}
     */
    ObjectPool.prototype.activeCount = function() {
        return this._active.length;
    };

    /**
     * Get the number of available objects in pool.
     * @returns {number}
     */
    ObjectPool.prototype.availableCount = function() {
        return this._pool.length;
    };

    /**
     * Iterate over active objects.
     * @param {function} callback - Called with (object, index)
     */
    ObjectPool.prototype.forEach = function(callback) {
        for (var i = this._active.length - 1; i >= 0; i--) {
            callback(this._active[i], i);
        }
    };

    // Export to namespace
    window.Game.Utils.Helpers = {
        $: $,
        $$: $$,
        createElement: createElement,
        show: show,
        hide: hide,
        toggle: toggle,
        addClass: addClass,
        removeClass: removeClass,
        toggleClass: toggleClass,
        formatNumber: formatNumber,
        formatTime: formatTime,
        formatPercent: formatPercent,
        deepClone: deepClone,
        debounce: debounce,
        throttle: throttle,
        delay: delay,
        generateId: generateId,
        EventEmitter: EventEmitter,
        ObjectPool: ObjectPool
    };
})();
