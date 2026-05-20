/**
 * @fileoverview Match-3 Puzzle Grid System.
 * Manages a 6x6 grid of elemental gems with swap mechanics,
 * match detection, gravity, cascades, combo tracking, and special gems.
 */
'use strict';

window.Game = window.Game || {};
window.Game.Puzzle = window.Game.Puzzle || {};

(function() {
    /** Grid dimensions */
    var COLS = 6;
    var ROWS = 6;
    /** Cell size in pixels */
    var CELL_SIZE = 52;
    /** Padding between gems */
    var GEM_PADDING = 4;
    /** Animation speeds */
    var SWAP_SPEED = 8;
    var FALL_SPEED = 12;
    var FALL_BOUNCE = 0.3;

    /** Gem element types with colors */
    var GEM_TYPES = {
        FIRE:      { id: 0, name: 'fire',      color: '#ff4444', icon: 'flame',   label: '炎' },
        WATER:     { id: 1, name: 'water',     color: '#4444ff', icon: 'droplet', label: '水' },
        EARTH:     { id: 2, name: 'earth',     color: '#44aa44', icon: 'leaf',    label: '地' },
        LIGHTNING: { id: 3, name: 'lightning', color: '#ffff44', icon: 'bolt',    label: '雷' },
        LIGHT:     { id: 4, name: 'light',     color: '#ffffff', icon: 'star',    label: '光' },
        DARK:      { id: 5, name: 'dark',      color: '#aa44aa', icon: 'moon',    label: '闇' }
    };

    /** Array of gem type objects for random selection */
    var GEM_TYPE_LIST = [
        GEM_TYPES.FIRE, GEM_TYPES.WATER, GEM_TYPES.EARTH,
        GEM_TYPES.LIGHTNING, GEM_TYPES.LIGHT, GEM_TYPES.DARK
    ];

    /** Special gem types */
    var SPECIAL = { NONE: 0, BOMB: 1, RAINBOW: 2, CROSS: 3 };

    /** Grid state */
    var grid = [];
    var gridX = 0;
    var gridY = 0;
    var selectedGem = null;
    var swapping = null;
    var animating = false;
    var comboCount = 0;
    var totalGemsMatched = 0;
    var matchResults = [];
    var pendingGravity = false;
    var inputEnabled = true;
    var onMatchCallback = null;
    var onComboEndCallback = null;

    /**
     * Create a gem object.
     * @param {number} col - Column position
     * @param {number} row - Row position
     * @param {Object} type - Gem type from GEM_TYPES
     * @param {number} [special=0] - Special type (BOMB, RAINBOW, CROSS)
     * @returns {Object} Gem object
     */
    function createGem(col, row, type, special) {
        return {
            col: col,
            row: row,
            type: type,
            special: special || SPECIAL.NONE,
            x: col * CELL_SIZE,
            y: row * CELL_SIZE,
            targetX: col * CELL_SIZE,
            targetY: row * CELL_SIZE,
            scale: 1,
            alpha: 1,
            selected: false,
            removing: false,
            bouncing: false,
            bounceVel: 0,
            locked: false,
            hidden: false
        };
    }

    /**
     * Get a random gem type.
     * @returns {Object} Random gem type
     */
    function randomGemType() {
        var idx = Math.floor(Math.random() * GEM_TYPE_LIST.length);
        return GEM_TYPE_LIST[idx];
    }

    /**
     * Initialize the puzzle grid.
     * @param {number} [originX] - Screen X origin for grid
     * @param {number} [originY] - Screen Y origin for grid
     */
    function init(originX, originY) {
        var size = Game.Engine.Renderer.getSize();
        gridX = originX !== undefined ? originX : Math.floor((size.width - COLS * CELL_SIZE) / 2);
        gridY = originY !== undefined ? originY : Math.floor(size.height * 0.38);
        selectedGem = null;
        swapping = null;
        animating = false;
        comboCount = 0;
        totalGemsMatched = 0;
        matchResults = [];
        pendingGravity = false;
        inputEnabled = true;
        generateBoard();
    }

    /**
     * Generate a valid board with no initial matches.
     */
    function generateBoard() {
        var attempts = 0;
        do {
            grid = [];
            for (var r = 0; r < ROWS; r++) {
                grid[r] = [];
                for (var c = 0; c < COLS; c++) {
                    var type = randomGemType();
                    // Prevent initial horizontal matches
                    while (c >= 2 &&
                        grid[r][c - 1].type === type &&
                        grid[r][c - 2].type === type) {
                        type = randomGemType();
                    }
                    // Prevent initial vertical matches
                    while (r >= 2 &&
                        grid[r - 1][c].type === type &&
                        grid[r - 2][c].type === type) {
                        type = randomGemType();
                    }
                    grid[r][c] = createGem(c, r, type);
                }
            }
            attempts++;
        } while (!hasValidMoves() && attempts < 100);
    }

    /**
     * Check if any valid moves exist on the board.
     * @returns {boolean}
     */
    function hasValidMoves() {
        for (var r = 0; r < ROWS; r++) {
            for (var c = 0; c < COLS; c++) {
                // Try swap right
                if (c < COLS - 1) {
                    swapInGrid(c, r, c + 1, r);
                    if (findMatches().length > 0) {
                        swapInGrid(c, r, c + 1, r);
                        return true;
                    }
                    swapInGrid(c, r, c + 1, r);
                }
                // Try swap down
                if (r < ROWS - 1) {
                    swapInGrid(c, r, c, r + 1);
                    if (findMatches().length > 0) {
                        swapInGrid(c, r, c, r + 1);
                        return true;
                    }
                    swapInGrid(c, r, c, r + 1);
                }
            }
        }
        return false;
    }

    /**
     * Swap two gems in the grid array (no animation).
     */
    function swapInGrid(c1, r1, c2, r2) {
        var temp = grid[r1][c1];
        grid[r1][c1] = grid[r2][c2];
        grid[r2][c2] = temp;
        grid[r1][c1].col = c1;
        grid[r1][c1].row = r1;
        grid[r2][c2].col = c2;
        grid[r2][c2].row = r2;
    }

    /**
     * Find all matches on the current board.
     * Detects horizontal and vertical runs of 3+.
     * @returns {Array} Array of match objects {gems: [], type: 'horizontal'|'vertical'|'L'|'T'}
     */
    function findMatches() {
        var matches = [];
        var matched = [];
        for (var r = 0; r < ROWS; r++) {
            matched[r] = [];
            for (var c = 0; c < COLS; c++) {
                matched[r][c] = false;
            }
        }

        // Horizontal matches
        for (var r2 = 0; r2 < ROWS; r2++) {
            for (var c2 = 0; c2 < COLS - 2; c2++) {
                var gem = grid[r2][c2];
                if (!gem || gem.special === SPECIAL.RAINBOW) continue;
                var type = gem.type;
                var run = [gem];
                for (var k = c2 + 1; k < COLS; k++) {
                    if (grid[r2][k] && grid[r2][k].type === type && grid[r2][k].special !== SPECIAL.RAINBOW) {
                        run.push(grid[r2][k]);
                    } else {
                        break;
                    }
                }
                if (run.length >= 3) {
                    matches.push({ gems: run.slice(), direction: 'horizontal' });
                    for (var m = 0; m < run.length; m++) {
                        matched[run[m].row][run[m].col] = true;
                    }
                    c2 += run.length - 1;
                }
            }
        }

        // Vertical matches
        for (var c3 = 0; c3 < COLS; c3++) {
            for (var r3 = 0; r3 < ROWS - 2; r3++) {
                var gem2 = grid[r3][c3];
                if (!gem2 || gem2.special === SPECIAL.RAINBOW) continue;
                var type2 = gem2.type;
                var run2 = [gem2];
                for (var k2 = r3 + 1; k2 < ROWS; k2++) {
                    if (grid[k2][c3] && grid[k2][c3].type === type2 && grid[k2][c3].special !== SPECIAL.RAINBOW) {
                        run2.push(grid[k2][c3]);
                    } else {
                        break;
                    }
                }
                if (run2.length >= 3) {
                    matches.push({ gems: run2.slice(), direction: 'vertical' });
                    for (var m2 = 0; m2 < run2.length; m2++) {
                        matched[run2[m2].row][run2[m2].col] = true;
                    }
                    r3 += run2.length - 1;
                }
            }
        }

        // Detect L-shapes and T-shapes (intersecting matches)
        matches = mergeIntersectingMatches(matches);
        return matches;
    }

    /**
     * Merge intersecting matches into L/T shapes.
     * @param {Array} matches
     * @returns {Array} Merged matches
     */
    function mergeIntersectingMatches(matches) {
        if (matches.length <= 1) return matches;
        var merged = [];
        var used = [];
        for (var i = 0; i < matches.length; i++) used[i] = false;

        for (var i2 = 0; i2 < matches.length; i2++) {
            if (used[i2]) continue;
            var current = { gems: matches[i2].gems.slice(), direction: matches[i2].direction };
            for (var j = i2 + 1; j < matches.length; j++) {
                if (used[j]) continue;
                if (sharesGem(current.gems, matches[j].gems)) {
                    // Merge
                    for (var k = 0; k < matches[j].gems.length; k++) {
                        if (!containsGem(current.gems, matches[j].gems[k])) {
                            current.gems.push(matches[j].gems[k]);
                        }
                    }
                    if (current.direction !== matches[j].direction) {
                        current.direction = 'LT';
                    }
                    used[j] = true;
                }
            }
            merged.push(current);
        }
        return merged;
    }

    function sharesGem(gemsA, gemsB) {
        for (var i = 0; i < gemsA.length; i++) {
            for (var j = 0; j < gemsB.length; j++) {
                if (gemsA[i].col === gemsB[j].col && gemsA[i].row === gemsB[j].row) {
                    return true;
                }
            }
        }
        return false;
    }

    function containsGem(gems, gem) {
        for (var i = 0; i < gems.length; i++) {
            if (gems[i].col === gem.col && gems[i].row === gem.row) return true;
        }
        return false;
    }

    /**
     * Determine what special gem to create from a match.
     * @param {Object} match - Match object
     * @returns {number} Special type (SPECIAL.NONE/BOMB/RAINBOW/CROSS)
     */
    function getSpecialFromMatch(match) {
        if (match.direction === 'LT') {
            return SPECIAL.CROSS;
        }
        if (match.gems.length === 5) {
            return SPECIAL.RAINBOW;
        }
        if (match.gems.length === 4) {
            return SPECIAL.BOMB;
        }
        return SPECIAL.NONE;
    }

    /**
     * Remove matched gems and trigger effects.
     * @param {Array} matches - Array of match objects
     */
    function removeMatches(matches) {
        var gemsRemoved = 0;
        for (var i = 0; i < matches.length; i++) {
            var match = matches[i];
            var special = getSpecialFromMatch(match);
            var spawnCol = match.gems[Math.floor(match.gems.length / 2)].col;
            var spawnRow = match.gems[Math.floor(match.gems.length / 2)].row;

            for (var j = 0; j < match.gems.length; j++) {
                var gem = match.gems[j];
                if (gem.removing) continue;
                gem.removing = true;
                gemsRemoved++;

                // Particle effect
                var px = gridX + gem.col * CELL_SIZE + CELL_SIZE / 2;
                var py = gridY + gem.row * CELL_SIZE + CELL_SIZE / 2;
                Game.Engine.Particles.emitGemExplosion(px, py, gem.type.color, 6);
            }

            // Create special gem at center of match
            if (special !== SPECIAL.NONE) {
                var centerGem = grid[spawnRow][spawnCol];
                if (centerGem) {
                    centerGem.removing = false;
                    centerGem.special = special;
                    gemsRemoved--;
                }
            }
        }

        // Actually null out removed gems
        for (var r = 0; r < ROWS; r++) {
            for (var c = 0; c < COLS; c++) {
                if (grid[r][c] && grid[r][c].removing) {
                    grid[r][c] = null;
                }
            }
        }

        totalGemsMatched += gemsRemoved;
        Game.Engine.Audio.playGemMatch(gemsRemoved);

        if (onMatchCallback) {
            onMatchCallback(gemsRemoved, comboCount, matches);
        }
    }

    /**
     * Activate a special gem's effect.
     * @param {Object} gem - The special gem being activated
     * @param {Object} [targetType] - Target type for rainbow gem
     */
    function activateSpecialGem(gem, targetType) {
        var px = gridX + gem.col * CELL_SIZE + CELL_SIZE / 2;
        var py = gridY + gem.row * CELL_SIZE + CELL_SIZE / 2;

        switch (gem.special) {
            case SPECIAL.BOMB:
                // Explode 3x3 area
                for (var dr = -1; dr <= 1; dr++) {
                    for (var dc = -1; dc <= 1; dc++) {
                        var nr = gem.row + dr;
                        var nc = gem.col + dc;
                        if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS && grid[nr][nc]) {
                            var g = grid[nr][nc];
                            var gx = gridX + g.col * CELL_SIZE + CELL_SIZE / 2;
                            var gy = gridY + g.row * CELL_SIZE + CELL_SIZE / 2;
                            Game.Engine.Particles.emitGemExplosion(gx, gy, g.type.color, 4);
                            grid[nr][nc] = null;
                            totalGemsMatched++;
                        }
                    }
                }
                Game.Engine.Renderer.startShake(6, 0.3);
                break;

            case SPECIAL.RAINBOW:
                // Clear all gems of a specific type
                var clearType = targetType || randomGemType();
                for (var r = 0; r < ROWS; r++) {
                    for (var c = 0; c < COLS; c++) {
                        if (grid[r][c] && grid[r][c].type === clearType) {
                            var rx = gridX + c * CELL_SIZE + CELL_SIZE / 2;
                            var ry = gridY + r * CELL_SIZE + CELL_SIZE / 2;
                            Game.Engine.Particles.emitSparkles(rx, ry, 4, clearType.color);
                            grid[r][c] = null;
                            totalGemsMatched++;
                        }
                    }
                }
                Game.Engine.Renderer.startFlash(clearType.color, 0.3, 0.4);
                break;

            case SPECIAL.CROSS:
                // Clear entire row + column
                for (var c2 = 0; c2 < COLS; c2++) {
                    if (grid[gem.row][c2]) {
                        var cx = gridX + c2 * CELL_SIZE + CELL_SIZE / 2;
                        var cy = gridY + gem.row * CELL_SIZE + CELL_SIZE / 2;
                        Game.Engine.Particles.emitGemExplosion(cx, cy, '#ffffff', 3);
                        grid[gem.row][c2] = null;
                        totalGemsMatched++;
                    }
                }
                for (var r2 = 0; r2 < ROWS; r2++) {
                    if (grid[r2][gem.col]) {
                        var cx2 = gridX + gem.col * CELL_SIZE + CELL_SIZE / 2;
                        var cy2 = gridY + r2 * CELL_SIZE + CELL_SIZE / 2;
                        Game.Engine.Particles.emitGemExplosion(cx2, cy2, '#ffffff', 3);
                        grid[r2][gem.col] = null;
                        totalGemsMatched++;
                    }
                }
                Game.Engine.Renderer.startShake(8, 0.4);
                break;
        }
    }

    /**
     * Apply gravity: move gems down to fill empty spaces.
     * @returns {boolean} Whether any gems moved
     */
    function applyGravity() {
        var moved = false;
        for (var c = 0; c < COLS; c++) {
            var emptyRow = ROWS - 1;
            for (var r = ROWS - 1; r >= 0; r--) {
                if (grid[r][c] !== null) {
                    if (r !== emptyRow) {
                        grid[emptyRow][c] = grid[r][c];
                        grid[r][c] = null;
                        grid[emptyRow][c].row = emptyRow;
                        grid[emptyRow][c].targetY = emptyRow * CELL_SIZE;
                        grid[emptyRow][c].bouncing = true;
                        grid[emptyRow][c].bounceVel = 0;
                        moved = true;
                    }
                    emptyRow--;
                }
            }
            // Spawn new gems at top
            for (var r2 = emptyRow; r2 >= 0; r2--) {
                var newGem = createGem(c, r2, randomGemType());
                newGem.y = (r2 - (emptyRow + 1)) * CELL_SIZE - CELL_SIZE;
                newGem.targetY = r2 * CELL_SIZE;
                newGem.bouncing = true;
                newGem.bounceVel = 0;
                grid[r2][c] = newGem;
                moved = true;
            }
        }
        return moved;
    }

    /**
     * Handle gem selection via tap.
     * @param {number} screenX
     * @param {number} screenY
     */
    function handleTap(screenX, screenY) {
        if (!inputEnabled || animating) return;
        var cell = Game.Engine.Input.getGridCell(screenX, screenY, gridX, gridY, CELL_SIZE, COLS, ROWS);
        if (!cell) return;

        var gem = grid[cell.row][cell.col];
        if (!gem || gem.locked) return;

        if (selectedGem === null) {
            // Select first gem
            selectedGem = gem;
            gem.selected = true;
            Game.Engine.Audio.playUIClick();
        } else if (selectedGem === gem) {
            // Deselect
            selectedGem.selected = false;
            selectedGem = null;
        } else {
            // Check if adjacent
            var dc = Math.abs(gem.col - selectedGem.col);
            var dr = Math.abs(gem.row - selectedGem.row);
            if ((dc === 1 && dr === 0) || (dc === 0 && dr === 1)) {
                startSwap(selectedGem, gem);
            } else {
                // Select new gem instead
                selectedGem.selected = false;
                selectedGem = gem;
                gem.selected = true;
                Game.Engine.Audio.playUIClick();
            }
        }
    }

    /**
     * Handle swipe gesture for gem swapping.
     * @param {string} direction - 'up','down','left','right'
     * @param {number} dist - Swipe distance
     * @param {Object} origin - {x, y} swipe start position
     */
    function handleSwipe(direction, dist, origin) {
        if (!inputEnabled || animating) return;
        var cell = Game.Engine.Input.getGridCell(origin.x, origin.y, gridX, gridY, CELL_SIZE, COLS, ROWS);
        if (!cell) return;

        var gem = grid[cell.row][cell.col];
        if (!gem || gem.locked) return;

        var targetCol = cell.col;
        var targetRow = cell.row;
        if (direction === 'left') targetCol--;
        else if (direction === 'right') targetCol++;
        else if (direction === 'up') targetRow--;
        else if (direction === 'down') targetRow++;

        if (targetCol < 0 || targetCol >= COLS || targetRow < 0 || targetRow >= ROWS) return;

        var target = grid[targetRow][targetCol];
        if (!target || target.locked) return;

        if (selectedGem) {
            selectedGem.selected = false;
            selectedGem = null;
        }
        startSwap(gem, target);
    }

    /**
     * Start animated swap between two gems.
     * @param {Object} gemA
     * @param {Object} gemB
     */
    function startSwap(gemA, gemB) {
        gemA.selected = false;
        selectedGem = null;
        animating = true;
        inputEnabled = false;
        swapping = { gemA: gemA, gemB: gemB, progress: 0, reversing: false };
        Game.Engine.Audio.playGemSwap();
    }

    /**
     * Update the puzzle grid animations each frame.
     * @param {number} dt - Delta time in seconds
     */
    function update(dt) {
        // Update swap animation
        if (swapping) {
            swapping.progress += dt * SWAP_SPEED;
            var t = Math.min(swapping.progress, 1);
            var eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

            var aCol = swapping.gemA.col;
            var aRow = swapping.gemA.row;
            var bCol = swapping.gemB.col;
            var bRow = swapping.gemB.row;

            if (!swapping.reversing) {
                swapping.gemA.x = aCol * CELL_SIZE + (bCol - aCol) * CELL_SIZE * eased;
                swapping.gemA.y = aRow * CELL_SIZE + (bRow - aRow) * CELL_SIZE * eased;
                swapping.gemB.x = bCol * CELL_SIZE + (aCol - bCol) * CELL_SIZE * eased;
                swapping.gemB.y = bRow * CELL_SIZE + (aRow - bRow) * CELL_SIZE * eased;
            } else {
                swapping.gemA.x = bCol * CELL_SIZE + (aCol - bCol) * CELL_SIZE * eased;
                swapping.gemA.y = bRow * CELL_SIZE + (aRow - bRow) * CELL_SIZE * eased;
                swapping.gemB.x = aCol * CELL_SIZE + (bCol - aCol) * CELL_SIZE * eased;
                swapping.gemB.y = aRow * CELL_SIZE + (bRow - bRow) * CELL_SIZE * eased;
            }

            if (swapping.progress >= 1) {
                if (!swapping.reversing) {
                    // Perform the swap in grid
                    swapInGrid(aCol, aRow, bCol, bRow);
                    swapping.gemA.x = swapping.gemA.col * CELL_SIZE;
                    swapping.gemA.y = swapping.gemA.row * CELL_SIZE;
                    swapping.gemB.x = swapping.gemB.col * CELL_SIZE;
                    swapping.gemB.y = swapping.gemB.row * CELL_SIZE;

                    // Check for special gem activation
                    if (swapping.gemA.special === SPECIAL.RAINBOW) {
                        activateSpecialGem(swapping.gemA, swapping.gemB.type);
                        grid[swapping.gemA.row][swapping.gemA.col] = null;
                    }
                    if (swapping.gemB.special === SPECIAL.RAINBOW) {
                        activateSpecialGem(swapping.gemB, swapping.gemA.type);
                        grid[swapping.gemB.row][swapping.gemB.col] = null;
                    }

                    // Check for matches
                    var matches = findMatches();
                    if (matches.length > 0) {
                        comboCount = 1;
                        totalGemsMatched = 0;
                        processMatches(matches);
                        swapping = null;
                    } else if (swapping.gemA.special === SPECIAL.RAINBOW || swapping.gemB.special === SPECIAL.RAINBOW) {
                        // Rainbow was activated, proceed
                        comboCount = 1;
                        totalGemsMatched = 0;
                        pendingGravity = true;
                        swapping = null;
                    } else {
                        // Invalid swap - reverse
                        swapping.reversing = true;
                        swapping.progress = 0;
                        swapInGrid(swapping.gemA.col, swapping.gemA.row, swapping.gemB.col, swapping.gemB.row);
                        Game.Engine.Audio.playError();
                    }
                } else {
                    // Reverse complete
                    swapping.gemA.x = swapping.gemA.col * CELL_SIZE;
                    swapping.gemA.y = swapping.gemA.row * CELL_SIZE;
                    swapping.gemB.x = swapping.gemB.col * CELL_SIZE;
                    swapping.gemB.y = swapping.gemB.row * CELL_SIZE;
                    swapping = null;
                    animating = false;
                    inputEnabled = true;
                }
            }
            return;
        }

        // Update gravity/falling animations
        var allSettled = true;
        for (var r = 0; r < ROWS; r++) {
            for (var c = 0; c < COLS; c++) {
                var gem = grid[r][c];
                if (!gem) continue;
                var dy = gem.targetY - gem.y;
                if (Math.abs(dy) > 0.5) {
                    gem.y += dy * dt * FALL_SPEED;
                    allSettled = false;
                } else if (gem.bouncing) {
                    gem.y = gem.targetY;
                    gem.bouncing = false;
                }
                // Snap x to target
                gem.x = gem.col * CELL_SIZE;
            }
        }

        // If gravity settling just completed, check for cascading matches
        if (pendingGravity && allSettled) {
            pendingGravity = false;
            var cascadeMatches = findMatches();
            if (cascadeMatches.length > 0) {
                comboCount++;
                Game.Engine.Audio.playCombo(comboCount);
                processMatches(cascadeMatches);
            } else {
                // Combo chain ended
                animating = false;
                inputEnabled = true;
                if (!hasValidMoves()) {
                    reshuffleBoard();
                }
                if (onComboEndCallback) {
                    onComboEndCallback(comboCount, totalGemsMatched);
                }
            }
        }
    }

    /**
     * Process found matches: remove gems, activate specials, apply gravity.
     * @param {Array} matches
     */
    function processMatches(matches) {
        // Check for special gems in matches
        for (var i = 0; i < matches.length; i++) {
            for (var j = 0; j < matches[i].gems.length; j++) {
                var gem = matches[i].gems[j];
                if (gem.special !== SPECIAL.NONE && gem.special !== SPECIAL.RAINBOW) {
                    activateSpecialGem(gem);
                }
            }
        }
        removeMatches(matches);
        // Apply gravity after brief delay
        applyGravity();
        pendingGravity = true;
    }

    /**
     * Reshuffle the board when no valid moves exist.
     */
    function reshuffleBoard() {
        // Collect all current gem types
        var types = [];
        for (var r = 0; r < ROWS; r++) {
            for (var c = 0; c < COLS; c++) {
                if (grid[r][c]) {
                    types.push(grid[r][c].type);
                }
            }
        }
        // Shuffle types
        for (var i = types.length - 1; i > 0; i--) {
            var j2 = Math.floor(Math.random() * (i + 1));
            var temp = types[i];
            types[i] = types[j2];
            types[j2] = temp;
        }
        // Reassign
        var idx = 0;
        for (var r2 = 0; r2 < ROWS; r2++) {
            for (var c2 = 0; c2 < COLS; c2++) {
                if (grid[r2][c2]) {
                    grid[r2][c2].type = types[idx++];
                }
            }
        }
        // If still no valid moves, regenerate
        if (!hasValidMoves()) {
            generateBoard();
        }
    }

    /**
     * Render the puzzle grid.
     */
    function render() {
        var Renderer = Game.Engine.Renderer;
        var ctx = Renderer.getContext();

        // Draw grid background
        Renderer.drawRoundedRect(
            gridX - 6, gridY - 6,
            COLS * CELL_SIZE + 12, ROWS * CELL_SIZE + 12,
            8, 'rgba(0,0,0,0.6)', '#333344'
        );

        // Draw gems
        for (var r = 0; r < ROWS; r++) {
            for (var c = 0; c < COLS; c++) {
                var gem = grid[r][c];
                if (!gem || gem.hidden) continue;

                var x = gridX + gem.x + CELL_SIZE / 2;
                var y = gridY + gem.y + CELL_SIZE / 2;
                var size = CELL_SIZE - GEM_PADDING * 2;

                // Draw gem background (rounded rect)
                ctx.save();
                ctx.globalAlpha = gem.alpha;

                // Selection highlight
                if (gem.selected) {
                    ctx.shadowColor = '#ffffff';
                    ctx.shadowBlur = 12;
                    Renderer.drawRoundedRect(
                        gridX + gem.x + GEM_PADDING - 2,
                        gridY + gem.y + GEM_PADDING - 2,
                        size + 4, size + 4, 8, null, '#ffffff'
                    );
                    ctx.shadowBlur = 0;
                }

                // Gem body
                var gemColor = gem.type.color;
                if (gem.special === SPECIAL.BOMB) {
                    gemColor = '#ff8800';
                } else if (gem.special === SPECIAL.RAINBOW) {
                    gemColor = '#ffffff';
                } else if (gem.special === SPECIAL.CROSS) {
                    gemColor = '#00ffff';
                }

                Renderer.drawRoundedRect(
                    gridX + gem.x + GEM_PADDING,
                    gridY + gem.y + GEM_PADDING,
                    size, size, 6, gemColor, null
                );

                // Draw gem icon
                drawGemIcon(ctx, x, y, gem, size * 0.5);

                // Draw special indicator
                if (gem.special !== SPECIAL.NONE) {
                    drawSpecialIndicator(ctx, x, y, gem.special, size);
                }

                ctx.restore();
            }
        }
    }

    /**
     * Draw the elemental icon on a gem.
     * @param {CanvasRenderingContext2D} ctx
     * @param {number} x - Center X
     * @param {number} y - Center Y
     * @param {Object} gem
     * @param {number} size - Icon size
     */
    function drawGemIcon(ctx, x, y, gem, size) {
        var s = size * 0.5;
        ctx.fillStyle = 'rgba(255,255,255,0.9)';
        ctx.strokeStyle = 'rgba(0,0,0,0.3)';
        ctx.lineWidth = 1;

        switch (gem.type.icon) {
            case 'flame':
                ctx.beginPath();
                ctx.moveTo(x, y - s);
                ctx.quadraticCurveTo(x + s * 0.8, y - s * 0.3, x + s * 0.4, y + s * 0.5);
                ctx.quadraticCurveTo(x, y + s * 0.2, x, y + s);
                ctx.quadraticCurveTo(x, y + s * 0.2, x - s * 0.4, y + s * 0.5);
                ctx.quadraticCurveTo(x - s * 0.8, y - s * 0.3, x, y - s);
                ctx.fill();
                break;
            case 'droplet':
                ctx.beginPath();
                ctx.moveTo(x, y - s);
                ctx.quadraticCurveTo(x + s * 0.8, y, x + s * 0.5, y + s * 0.5);
                ctx.arc(x, y + s * 0.5, s * 0.5, 0, Math.PI, false);
                ctx.quadraticCurveTo(x - s * 0.8, y, x, y - s);
                ctx.fill();
                break;
            case 'leaf':
                ctx.beginPath();
                ctx.moveTo(x - s * 0.6, y + s * 0.6);
                ctx.quadraticCurveTo(x - s * 0.3, y - s * 0.5, x + s * 0.1, y - s * 0.7);
                ctx.quadraticCurveTo(x + s * 0.7, y - s * 0.3, x + s * 0.6, y + s * 0.3);
                ctx.quadraticCurveTo(x + s * 0.3, y + s * 0.5, x - s * 0.6, y + s * 0.6);
                ctx.fill();
                break;
            case 'bolt':
                ctx.beginPath();
                ctx.moveTo(x + s * 0.1, y - s);
                ctx.lineTo(x - s * 0.4, y + s * 0.1);
                ctx.lineTo(x + s * 0.1, y + s * 0.1);
                ctx.lineTo(x - s * 0.1, y + s);
                ctx.lineTo(x + s * 0.4, y - s * 0.1);
                ctx.lineTo(x - s * 0.1, y - s * 0.1);
                ctx.closePath();
                ctx.fill();
                break;
            case 'star':
                drawStar(ctx, x, y, 5, s * 0.8, s * 0.4);
                ctx.fill();
                break;
            case 'moon':
                ctx.beginPath();
                ctx.arc(x, y, s * 0.6, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = gem.type.color;
                ctx.beginPath();
                ctx.arc(x + s * 0.3, y - s * 0.1, s * 0.5, 0, Math.PI * 2);
                ctx.fill();
                break;
        }
    }

    /**
     * Draw a star shape.
     */
    function drawStar(ctx, cx, cy, spikes, outerR, innerR) {
        var rot = Math.PI / 2 * 3;
        var step = Math.PI / spikes;
        ctx.beginPath();
        ctx.moveTo(cx, cy - outerR);
        for (var i = 0; i < spikes; i++) {
            ctx.lineTo(cx + Math.cos(rot) * outerR, cy + Math.sin(rot) * outerR);
            rot += step;
            ctx.lineTo(cx + Math.cos(rot) * innerR, cy + Math.sin(rot) * innerR);
            rot += step;
        }
        ctx.lineTo(cx, cy - outerR);
        ctx.closePath();
    }

    /**
     * Draw special gem indicator.
     */
    function drawSpecialIndicator(ctx, x, y, special, size) {
        var s = size * 0.15;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        switch (special) {
            case SPECIAL.BOMB:
                ctx.beginPath();
                ctx.arc(x, y, s + 2, 0, Math.PI * 2);
                ctx.stroke();
                break;
            case SPECIAL.RAINBOW:
                ctx.beginPath();
                for (var i = 0; i < 8; i++) {
                    var a = (Math.PI * 2 / 8) * i;
                    ctx.moveTo(x + Math.cos(a) * (s + 2), y + Math.sin(a) * (s + 2));
                    ctx.lineTo(x + Math.cos(a) * (s + 6), y + Math.sin(a) * (s + 6));
                }
                ctx.stroke();
                break;
            case SPECIAL.CROSS:
                ctx.beginPath();
                ctx.moveTo(x - s - 4, y);
                ctx.lineTo(x + s + 4, y);
                ctx.moveTo(x, y - s - 4);
                ctx.lineTo(x, y + s + 4);
                ctx.stroke();
                break;
        }
    }

    /**
     * Set callback for when gems are matched.
     * @param {function} cb - callback(gemsMatched, comboCount, matches)
     */
    function setOnMatch(cb) {
        onMatchCallback = cb;
    }

    /**
     * Set callback for when combo chain ends.
     * @param {function} cb - callback(totalCombos, totalGemsMatched)
     */
    function setOnComboEnd(cb) {
        onComboEndCallback = cb;
    }

    /**
     * Check if the puzzle is currently animating.
     * @returns {boolean}
     */
    function isAnimating() {
        return animating;
    }

    /**
     * Enable or disable input on the puzzle grid.
     * @param {boolean} enabled
     */
    function setInputEnabled(enabled) {
        inputEnabled = enabled;
    }

    /**
     * Lock a gem at a position (for boss mechanics).
     * @param {number} col
     * @param {number} row
     * @param {boolean} locked
     */
    function setGemLocked(col, row, locked) {
        if (grid[row] && grid[row][col]) {
            grid[row][col].locked = locked;
        }
    }

    /**
     * Hide a gem (face down, for boss mechanics).
     * @param {number} col
     * @param {number} row
     * @param {boolean} hidden
     */
    function setGemHidden(col, row, hidden) {
        if (grid[row] && grid[row][col]) {
            grid[row][col].hidden = hidden;
        }
    }

    /**
     * Convert a column of gems to a specific type (for boss mechanics).
     * @param {number} col
     * @param {Object} type - GEM_TYPES entry
     */
    function convertColumn(col, type) {
        for (var r = 0; r < ROWS; r++) {
            if (grid[r][col]) {
                grid[r][col].type = type;
            }
        }
    }

    /**
     * Get grid position and size info.
     * @returns {Object}
     */
    function getGridInfo() {
        return {
            x: gridX, y: gridY,
            cols: COLS, rows: ROWS,
            cellSize: CELL_SIZE
        };
    }

    /**
     * Get the current combo count.
     * @returns {number}
     */
    function getComboCount() {
        return comboCount;
    }

    /**
     * Get the grid data.
     * @returns {Array}
     */
    function getGrid() {
        return grid;
    }

    // Export to namespace
    window.Game.Puzzle = {
        init: init,
        update: update,
        render: render,
        handleTap: handleTap,
        handleSwipe: handleSwipe,
        setOnMatch: setOnMatch,
        setOnComboEnd: setOnComboEnd,
        isAnimating: isAnimating,
        setInputEnabled: setInputEnabled,
        setGemLocked: setGemLocked,
        setGemHidden: setGemHidden,
        convertColumn: convertColumn,
        getGridInfo: getGridInfo,
        getComboCount: getComboCount,
        getGrid: getGrid,
        GEM_TYPES: GEM_TYPES,
        GEM_TYPE_LIST: GEM_TYPE_LIST,
        SPECIAL: SPECIAL
    };
})();
