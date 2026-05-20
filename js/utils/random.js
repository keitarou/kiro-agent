/**
 * @fileoverview Seeded random number generation and dungeon generation helpers.
 * Uses mulberry32 algorithm for reproducible pseudo-random sequences.
 */
'use strict';

window.Game = window.Game || {};
window.Game.Utils = window.Game.Utils || {};

(function() {
    /**
     * Mulberry32 seeded PRNG.
     * Produces deterministic sequences for reproducible dungeon generation.
     * @param {number} seed - Initial seed value
     * @returns {function} Function that returns next random number (0-1)
     */
    function mulberry32(seed) {
        return function() {
            seed |= 0;
            seed = seed + 0x6D2B79F5 | 0;
            var t = Math.imul(seed ^ seed >>> 15, 1 | seed);
            t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
            return ((t ^ t >>> 14) >>> 0) / 4294967296;
        };
    }

    /**
     * Seeded PRNG class with utility methods.
     * @param {number} [seed] - Optional seed (uses Date.now() if not provided)
     */
    function SeededRandom(seed) {
        this.seed = seed !== undefined ? seed : Date.now();
        this._rng = mulberry32(this.seed);
    }

    /**
     * Get next random float between 0 and 1.
     * @returns {number}
     */
    SeededRandom.prototype.next = function() {
        return this._rng();
    };

    /**
     * Get random float in range.
     * @param {number} min
     * @param {number} max
     * @returns {number}
     */
    SeededRandom.prototype.range = function(min, max) {
        return min + this._rng() * (max - min);
    };

    /**
     * Get random integer in range (inclusive).
     * @param {number} min
     * @param {number} max
     * @returns {number}
     */
    SeededRandom.prototype.int = function(min, max) {
        min = Math.ceil(min);
        max = Math.floor(max);
        return Math.floor(this._rng() * (max - min + 1)) + min;
    };

    /**
     * Get random boolean with optional probability.
     * @param {number} [probability=0.5]
     * @returns {boolean}
     */
    SeededRandom.prototype.bool = function(probability) {
        probability = probability !== undefined ? probability : 0.5;
        return this._rng() < probability;
    };

    /**
     * Pick a random element from an array.
     * @param {Array} array
     * @returns {*}
     */
    SeededRandom.prototype.pick = function(array) {
        if (!array || array.length === 0) return null;
        return array[Math.floor(this._rng() * array.length)];
    };

    /**
     * Shuffle array using seeded random (non-destructive).
     * @param {Array} array
     * @returns {Array} New shuffled array
     */
    SeededRandom.prototype.shuffle = function(array) {
        var result = array.slice();
        for (var i = result.length - 1; i > 0; i--) {
            var j = Math.floor(this._rng() * (i + 1));
            var temp = result[i];
            result[i] = result[j];
            result[j] = temp;
        }
        return result;
    };

    /**
     * Reset the PRNG to its initial seed.
     */
    SeededRandom.prototype.reset = function() {
        this._rng = mulberry32(this.seed);
    };

    /**
     * Select from weighted options.
     * @param {Array<{value: *, weight: number}>} options - Array of value/weight pairs
     * @returns {*} Selected value
     */
    function weightedRandom(options, rngFunc) {
        if (!options || options.length === 0) return null;
        var rng = rngFunc || Math.random;
        var totalWeight = 0;
        for (var i = 0; i < options.length; i++) {
            totalWeight += options[i].weight;
        }
        var roll = rng() * totalWeight;
        var cumulative = 0;
        for (var j = 0; j < options.length; j++) {
            cumulative += options[j].weight;
            if (roll <= cumulative) {
                return options[j].value;
            }
        }
        return options[options.length - 1].value;
    }

    /**
     * Generate gaussian (normal) distributed random number.
     * Uses Box-Muller transform.
     * @param {number} [mean=0]
     * @param {number} [stddev=1]
     * @param {function} [rngFunc] - Random function to use (default Math.random)
     * @returns {number}
     */
    function gaussian(mean, stddev, rngFunc) {
        mean = mean !== undefined ? mean : 0;
        stddev = stddev !== undefined ? stddev : 1;
        var rng = rngFunc || Math.random;
        var u1 = rng();
        var u2 = rng();
        // Avoid log(0)
        while (u1 === 0) u1 = rng();
        var z0 = Math.sqrt(-2.0 * Math.log(u1)) * Math.cos(2.0 * Math.PI * u2);
        return z0 * stddev + mean;
    }

    /**
     * Dungeon generation helper: Random walk algorithm.
     * Carves out a connected path through a grid.
     * @param {number} width - Grid width
     * @param {number} height - Grid height
     * @param {number} steps - Number of steps to walk
     * @param {SeededRandom} rng - Seeded random instance
     * @returns {Array<Array<number>>} 2D grid (0=wall, 1=floor)
     */
    function randomWalk(width, height, steps, rng) {
        var grid = [];
        var i, j;
        for (i = 0; i < height; i++) {
            grid[i] = [];
            for (j = 0; j < width; j++) {
                grid[i][j] = 0;
            }
        }

        var x = Math.floor(width / 2);
        var y = Math.floor(height / 2);
        var directions = [
            { dx: 0, dy: -1 },
            { dx: 1, dy: 0 },
            { dx: 0, dy: 1 },
            { dx: -1, dy: 0 }
        ];

        grid[y][x] = 1;
        var carved = 1;

        for (var step = 0; step < steps && carved < (width * height * 0.4); step++) {
            var dir = rng ? rng.pick(directions) : directions[Math.floor(Math.random() * 4)];
            var nx = x + dir.dx;
            var ny = y + dir.dy;

            if (nx > 0 && nx < width - 1 && ny > 0 && ny < height - 1) {
                x = nx;
                y = ny;
                if (grid[y][x] === 0) {
                    grid[y][x] = 1;
                    carved++;
                }
            }
        }

        return grid;
    }

    /**
     * BSP (Binary Space Partitioning) dungeon generation.
     * Creates rooms connected by corridors.
     * @param {number} width - Grid width
     * @param {number} height - Grid height
     * @param {number} minRoomSize - Minimum room dimension
     * @param {SeededRandom} rng - Seeded random instance
     * @returns {{grid: Array<Array<number>>, rooms: Array<{x:number,y:number,w:number,h:number}>}}
     */
    function bspDungeon(width, height, minRoomSize, rng) {
        var grid = [];
        var i, j;
        for (i = 0; i < height; i++) {
            grid[i] = [];
            for (j = 0; j < width; j++) {
                grid[i][j] = 0;
            }
        }

        var rooms = [];
        var leaves = [];

        // BSP node
        function BSPNode(x, y, w, h) {
            this.x = x;
            this.y = y;
            this.w = w;
            this.h = h;
            this.left = null;
            this.right = null;
            this.room = null;
        }

        // Split the node
        function split(node, depth) {
            if (depth <= 0) return;
            if (node.w < minRoomSize * 2 + 2 && node.h < minRoomSize * 2 + 2) return;

            var splitH = rng ? rng.bool() : Math.random() < 0.5;

            // Force split direction if one dimension is too small
            if (node.w < minRoomSize * 2 + 2) splitH = true;
            if (node.h < minRoomSize * 2 + 2) splitH = false;

            if (splitH && node.h >= minRoomSize * 2 + 2) {
                var splitY = rng
                    ? rng.int(minRoomSize + 1, node.h - minRoomSize - 1)
                    : Math.floor(Math.random() * (node.h - minRoomSize * 2 - 2)) + minRoomSize + 1;
                node.left = new BSPNode(node.x, node.y, node.w, splitY);
                node.right = new BSPNode(node.x, node.y + splitY, node.w, node.h - splitY);
            } else if (!splitH && node.w >= minRoomSize * 2 + 2) {
                var splitX = rng
                    ? rng.int(minRoomSize + 1, node.w - minRoomSize - 1)
                    : Math.floor(Math.random() * (node.w - minRoomSize * 2 - 2)) + minRoomSize + 1;
                node.left = new BSPNode(node.x, node.y, splitX, node.h);
                node.right = new BSPNode(node.x + splitX, node.y, node.w - splitX, node.h);
            } else {
                return;
            }

            split(node.left, depth - 1);
            split(node.right, depth - 1);
        }

        // Create rooms in leaf nodes
        function createRooms(node) {
            if (node.left || node.right) {
                if (node.left) createRooms(node.left);
                if (node.right) createRooms(node.right);
            } else {
                // Leaf node - create room
                var roomW = rng
                    ? rng.int(minRoomSize, Math.max(minRoomSize, node.w - 2))
                    : Math.floor(Math.random() * (node.w - minRoomSize - 2)) + minRoomSize;
                var roomH = rng
                    ? rng.int(minRoomSize, Math.max(minRoomSize, node.h - 2))
                    : Math.floor(Math.random() * (node.h - minRoomSize - 2)) + minRoomSize;
                var roomX = node.x + (rng
                    ? rng.int(1, Math.max(1, node.w - roomW - 1))
                    : Math.floor(Math.random() * (node.w - roomW - 1)) + 1);
                var roomY = node.y + (rng
                    ? rng.int(1, Math.max(1, node.h - roomH - 1))
                    : Math.floor(Math.random() * (node.h - roomH - 1)) + 1);

                node.room = { x: roomX, y: roomY, w: roomW, h: roomH };
                rooms.push(node.room);
                leaves.push(node);

                // Carve room
                for (var ry = roomY; ry < roomY + roomH && ry < height; ry++) {
                    for (var rx = roomX; rx < roomX + roomW && rx < width; rx++) {
                        if (ry >= 0 && ry < height && rx >= 0 && rx < width) {
                            grid[ry][rx] = 1;
                        }
                    }
                }
            }
        }

        // Connect rooms with corridors
        function connectRooms(node) {
            if (node.left && node.right) {
                connectRooms(node.left);
                connectRooms(node.right);

                var roomA = getRoom(node.left);
                var roomB = getRoom(node.right);
                if (roomA && roomB) {
                    carveCorridor(
                        Math.floor(roomA.x + roomA.w / 2),
                        Math.floor(roomA.y + roomA.h / 2),
                        Math.floor(roomB.x + roomB.w / 2),
                        Math.floor(roomB.y + roomB.h / 2)
                    );
                }
            }
        }

        function getRoom(node) {
            if (node.room) return node.room;
            if (node.left) {
                var lr = getRoom(node.left);
                if (lr) return lr;
            }
            if (node.right) {
                var rr = getRoom(node.right);
                if (rr) return rr;
            }
            return null;
        }

        function carveCorridor(x1, y1, x2, y2) {
            var x = x1;
            var y = y1;
            while (x !== x2) {
                if (y >= 0 && y < height && x >= 0 && x < width) {
                    grid[y][x] = 1;
                }
                x += (x2 > x1) ? 1 : -1;
            }
            while (y !== y2) {
                if (y >= 0 && y < height && x >= 0 && x < width) {
                    grid[y][x] = 1;
                }
                y += (y2 > y1) ? 1 : -1;
            }
        }

        var root = new BSPNode(0, 0, width, height);
        split(root, 4);
        createRooms(root);
        connectRooms(root);

        return { grid: grid, rooms: rooms };
    }

    /**
     * Cellular automata for cave generation.
     * @param {number} width
     * @param {number} height
     * @param {number} fillChance - Initial fill probability (0-1)
     * @param {number} iterations - Number of smoothing passes
     * @param {SeededRandom} [rng]
     * @returns {Array<Array<number>>} 2D grid (0=wall, 1=floor)
     */
    function cellularAutomata(width, height, fillChance, iterations, rng) {
        var grid = [];
        var i, j, iter;

        // Initialize with random fill
        for (i = 0; i < height; i++) {
            grid[i] = [];
            for (j = 0; j < width; j++) {
                if (i === 0 || j === 0 || i === height - 1 || j === width - 1) {
                    grid[i][j] = 0;
                } else {
                    var r = rng ? rng.next() : Math.random();
                    grid[i][j] = r < fillChance ? 1 : 0;
                }
            }
        }

        // Smooth with cellular automata rules
        for (iter = 0; iter < iterations; iter++) {
            var newGrid = [];
            for (i = 0; i < height; i++) {
                newGrid[i] = [];
                for (j = 0; j < width; j++) {
                    if (i === 0 || j === 0 || i === height - 1 || j === width - 1) {
                        newGrid[i][j] = 0;
                        continue;
                    }
                    var neighbors = 0;
                    for (var dy = -1; dy <= 1; dy++) {
                        for (var dx = -1; dx <= 1; dx++) {
                            if (dx === 0 && dy === 0) continue;
                            if (grid[i + dy][j + dx] === 1) neighbors++;
                        }
                    }
                    newGrid[i][j] = neighbors >= 4 ? 1 : 0;
                }
            }
            grid = newGrid;
        }

        return grid;
    }

    // Export to namespace
    window.Game.Utils.Random = {
        SeededRandom: SeededRandom,
        mulberry32: mulberry32,
        weightedRandom: weightedRandom,
        gaussian: gaussian,
        randomWalk: randomWalk,
        bspDungeon: bspDungeon,
        cellularAutomata: cellularAutomata
    };
})();
