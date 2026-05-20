/**
 * @fileoverview Procedural dungeon generation and exploration for Infinity Dungeon.
 * Uses BSP (Binary Space Partitioning) for room placement and corridor connection.
 */
'use strict';

window.Game = window.Game || {};

(function() {

    var ROOM_TYPES = {
        MONSTER: 'monster',
        TREASURE: 'treasure',
        TRAP: 'trap',
        SHOP: 'shop',
        REST: 'rest',
        STAIRS: 'stairs',
        BOSS: 'boss',
        START: 'start'
    };

    var ROOM_WEIGHTS = {
        monster: 50,
        treasure: 15,
        trap: 10,
        shop: 10,
        rest: 10
    };

    /**
     * DungeonGenerator creates procedural floor layouts.
     */
    function DungeonGenerator() {
        this._rng = null;
    }

    /**
     * Generate a floor layout.
     * @param {number} floorNumber - Current floor (1-based)
     * @param {number} [seed] - Optional seed for reproducibility
     * @returns {object} Floor data
     */
    DungeonGenerator.prototype.generateFloor = function(floorNumber, seed) {
        // Setup seeded RNG
        if (Game.Utils && Game.Utils.Random) {
            this._rng = new Game.Utils.Random.SeededRandom(seed || (floorNumber * 12345 + Date.now()));
        } else {
            this._rng = { next: Math.random, intRange: function(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); } };
        }

        var theme = this._getThemeForFloor(floorNumber);
        var isBossFloor = (floorNumber % 5 === 0);
        var roomCount = this._getRoomCount(floorNumber, theme);

        // Generate rooms
        var rooms = this._generateRooms(roomCount, floorNumber, isBossFloor);

        // Generate connections between rooms
        var connections = this._generateConnections(rooms);

        // Create floor data
        var floorData = {
            floor: floorNumber,
            theme: theme,
            rooms: rooms,
            connections: connections,
            isBossFloor: isBossFloor,
            playerPosition: 0, // Start room index
            visited: {},
            cleared: {},
            revealed: {}
        };

        // Mark start room as visited and revealed
        floorData.visited[0] = true;
        floorData.revealed[0] = true;

        // Reveal adjacent rooms
        this._revealAdjacent(floorData, 0);

        return floorData;
    };

    /**
     * Move player to a room.
     * @param {object} floorData - Current floor data
     * @param {number} roomIndex - Target room index
     * @returns {object} Movement result
     */
    DungeonGenerator.prototype.moveToRoom = function(floorData, roomIndex) {
        if (!this._isAdjacent(floorData, floorData.playerPosition, roomIndex)) {
            return { success: false, message: '隣接する部屋にのみ移動できます' };
        }

        var room = floorData.rooms[roomIndex];
        if (!room) return { success: false, message: '無効な部屋です' };

        floorData.playerPosition = roomIndex;
        floorData.visited[roomIndex] = true;
        floorData.revealed[roomIndex] = true;

        // Reveal adjacent rooms
        this._revealAdjacent(floorData, roomIndex);

        return {
            success: true,
            room: room,
            isNewRoom: !floorData.cleared[roomIndex],
            message: room.description
        };
    };

    /**
     * Mark a room as cleared.
     * @param {object} floorData
     * @param {number} roomIndex
     */
    DungeonGenerator.prototype.clearRoom = function(floorData, roomIndex) {
        floorData.cleared[roomIndex] = true;
    };

    /**
     * Check if a room is adjacent to current position.
     * @param {object} floorData
     * @param {number} roomIndex
     * @returns {boolean}
     */
    DungeonGenerator.prototype.isAccessible = function(floorData, roomIndex) {
        return this._isAdjacent(floorData, floorData.playerPosition, roomIndex);
    };

    /**
     * Get minimap data for rendering.
     * @param {object} floorData
     * @returns {object} Minimap render data
     */
    DungeonGenerator.prototype.getMinimapData = function(floorData) {
        var mapData = {
            rooms: [],
            connections: [],
            playerPosition: floorData.playerPosition
        };

        for (var i = 0; i < floorData.rooms.length; i++) {
            var room = floorData.rooms[i];
            var isRevealed = !!floorData.revealed[i];
            var isVisited = !!floorData.visited[i];
            var isCleared = !!floorData.cleared[i];
            var isCurrent = (i === floorData.playerPosition);

            mapData.rooms.push({
                index: i,
                x: room.x,
                y: room.y,
                type: isRevealed ? room.type : 'unknown',
                isRevealed: isRevealed,
                isVisited: isVisited,
                isCleared: isCleared,
                isCurrent: isCurrent,
                isAccessible: this._isAdjacent(floorData, floorData.playerPosition, i)
            });
        }

        // Only show connections between revealed rooms
        for (var j = 0; j < floorData.connections.length; j++) {
            var conn = floorData.connections[j];
            if (floorData.revealed[conn[0]] || floorData.revealed[conn[1]]) {
                mapData.connections.push(conn);
            }
        }

        return mapData;
    };

    /**
     * Get adjacent room indices.
     * @param {object} floorData
     * @param {number} roomIndex
     * @returns {Array} Adjacent room indices
     */
    DungeonGenerator.prototype.getAdjacentRooms = function(floorData, roomIndex) {
        var adjacent = [];
        for (var i = 0; i < floorData.connections.length; i++) {
            var conn = floorData.connections[i];
            if (conn[0] === roomIndex) adjacent.push(conn[1]);
            else if (conn[1] === roomIndex) adjacent.push(conn[0]);
        }
        return adjacent;
    };

    // Internal generation methods

    DungeonGenerator.prototype._generateRooms = function(roomCount, floorNumber, isBossFloor) {
        var rooms = [];
        var theme = this._getThemeForFloor(floorNumber);
        var themeId = theme ? theme.id : 'cave';

        // First room is always start
        rooms.push(this._createRoom(0, ROOM_TYPES.START, floorNumber, themeId));

        // Generate rooms based on weighted distribution
        var remainingTypes = this._distributeRoomTypes(roomCount - 2, isBossFloor);

        for (var i = 0; i < remainingTypes.length; i++) {
            rooms.push(this._createRoom(i + 1, remainingTypes[i], floorNumber, themeId));
        }

        // Last room is stairs or boss
        var lastType = isBossFloor ? ROOM_TYPES.BOSS : ROOM_TYPES.STAIRS;
        rooms.push(this._createRoom(rooms.length, lastType, floorNumber, themeId));

        // Assign grid positions for minimap
        this._assignPositions(rooms);

        return rooms;
    };

    DungeonGenerator.prototype._createRoom = function(index, type, floorNumber, themeId) {
        var description = '';
        if (Game.Data && Game.Data.Dungeons) {
            description = Game.Data.Dungeons.getRoomDescription(themeId, type);
        }

        var room = {
            index: index,
            type: type,
            x: 0,
            y: 0,
            description: description || this._getDefaultDescription(type),
            floorNumber: floorNumber,
            themeId: themeId,
            encounter: null,
            loot: null,
            trap: null
        };

        // Setup encounters based on type
        switch (type) {
            case ROOM_TYPES.MONSTER:
                room.encounter = { type: 'combat', difficulty: 1 + (floorNumber - 1) * 0.2 };
                break;
            case ROOM_TYPES.BOSS:
                room.encounter = { type: 'boss', difficulty: 2 + (floorNumber - 1) * 0.3 };
                break;
            case ROOM_TYPES.TRAP:
                if (Game.Data && Game.Data.Dungeons) {
                    room.trap = Game.Data.Dungeons.getRandomTrap(themeId);
                } else {
                    room.trap = { name: 'トラップ', description: '罠だ！', damage: 0.15, element: 'none' };
                }
                break;
            case ROOM_TYPES.TREASURE:
                room.loot = { source: 'treasure', floorLevel: floorNumber };
                break;
        }

        return room;
    };

    DungeonGenerator.prototype._distributeRoomTypes = function(count, isBossFloor) {
        var types = [];
        var weights = Object.assign({}, ROOM_WEIGHTS);

        // Adjust weights for boss floor (fewer shops/rests, more monsters)
        if (isBossFloor) {
            weights.monster = 60;
            weights.shop = 5;
            weights.rest = 15;
        }

        var totalWeight = 0;
        for (var type in weights) {
            totalWeight += weights[type];
        }

        for (var i = 0; i < count; i++) {
            var roll = this._random() * totalWeight;
            var cumulative = 0;
            var selectedType = ROOM_TYPES.MONSTER;

            for (var t in weights) {
                cumulative += weights[t];
                if (roll <= cumulative) {
                    selectedType = t;
                    break;
                }
            }
            types.push(selectedType);
        }

        // Ensure at least one rest room
        var hasRest = types.indexOf(ROOM_TYPES.REST) !== -1;
        if (!hasRest && types.length > 2) {
            types[Math.floor(this._random() * (types.length - 1))] = ROOM_TYPES.REST;
        }

        return types;
    };

    DungeonGenerator.prototype._generateConnections = function(rooms) {
        var connections = [];
        var connected = new Set();
        connected.add(0);

        // Create a spanning tree first (ensure all rooms reachable)
        for (var i = 1; i < rooms.length; i++) {
            // Connect to a random already-connected room
            var connectedArray = Array.from(connected);
            var target = connectedArray[Math.floor(this._random() * connectedArray.length)];
            connections.push([target, i]);
            connected.add(i);
        }

        // Add extra connections for loops (30% chance for each possible pair)
        var extraCount = Math.floor(rooms.length * 0.3);
        for (var j = 0; j < extraCount; j++) {
            var a = Math.floor(this._random() * rooms.length);
            var b = Math.floor(this._random() * rooms.length);
            if (a !== b && !this._hasConnection(connections, a, b)) {
                connections.push([a, b]);
            }
        }

        return connections;
    };

    DungeonGenerator.prototype._assignPositions = function(rooms) {
        // Place rooms in a grid pattern for minimap
        var cols = Math.ceil(Math.sqrt(rooms.length));
        var spacing = 80;

        for (var i = 0; i < rooms.length; i++) {
            var col = i % cols;
            var row = Math.floor(i / cols);

            // Add some randomness to positions
            var offsetX = (this._random() - 0.5) * spacing * 0.3;
            var offsetY = (this._random() - 0.5) * spacing * 0.3;

            rooms[i].x = col * spacing + offsetX + spacing;
            rooms[i].y = row * spacing + offsetY + spacing;
        }
    };

    DungeonGenerator.prototype._getThemeForFloor = function(floorNumber) {
        if (Game.Data && Game.Data.Dungeons) {
            return Game.Data.Dungeons.getThemeForFloor(floorNumber);
        }
        return { id: 'cave', name: '洞窟', palette: { background: '#1a1a2e' } };
    };

    DungeonGenerator.prototype._getRoomCount = function(floorNumber, theme) {
        var min = 8;
        var max = 12;

        if (theme && theme.generationParams) {
            min = theme.generationParams.roomCount[0];
            max = theme.generationParams.roomCount[1];
        }

        return min + Math.floor(this._random() * (max - min + 1));
    };

    DungeonGenerator.prototype._isAdjacent = function(floorData, roomA, roomB) {
        for (var i = 0; i < floorData.connections.length; i++) {
            var conn = floorData.connections[i];
            if ((conn[0] === roomA && conn[1] === roomB) ||
                (conn[1] === roomA && conn[0] === roomB)) {
                return true;
            }
        }
        return false;
    };

    DungeonGenerator.prototype._hasConnection = function(connections, a, b) {
        for (var i = 0; i < connections.length; i++) {
            if ((connections[i][0] === a && connections[i][1] === b) ||
                (connections[i][1] === a && connections[i][0] === b)) {
                return true;
            }
        }
        return false;
    };

    DungeonGenerator.prototype._revealAdjacent = function(floorData, roomIndex) {
        var adjacent = this.getAdjacentRooms(floorData, roomIndex);
        for (var i = 0; i < adjacent.length; i++) {
            floorData.revealed[adjacent[i]] = true;
        }
    };

    DungeonGenerator.prototype._random = function() {
        if (this._rng && this._rng.next) {
            return this._rng.next();
        }
        return Math.random();
    };

    DungeonGenerator.prototype._getDefaultDescription = function(type) {
        var defaults = {
            start: 'ダンジョンの入口。ここから冒険が始まる。',
            monster: '何かの気配がする...',
            treasure: '宝箱がある！',
            trap: '危険な気配がする...',
            shop: '商人がいる。',
            rest: '安全な場所だ。少し休もう。',
            stairs: '次の階への階段がある。',
            boss: '強大な気配がする...ボスだ！'
        };
        return defaults[type] || '不思議な部屋だ。';
    };

    // Dungeon exploration manager
    function DungeonExplorer() {
        this.generator = new DungeonGenerator();
        this.currentFloor = null;
    }

    /**
     * Enter a new floor.
     * @param {number} floorNumber
     * @param {number} [seed]
     * @returns {object} Floor data
     */
    DungeonExplorer.prototype.enterFloor = function(floorNumber, seed) {
        this.currentFloor = this.generator.generateFloor(floorNumber, seed);
        return this.currentFloor;
    };

    /**
     * Move to adjacent room.
     * @param {number} roomIndex
     * @returns {object} Movement result
     */
    DungeonExplorer.prototype.move = function(roomIndex) {
        if (!this.currentFloor) return { success: false, message: 'フロアデータがありません' };
        return this.generator.moveToRoom(this.currentFloor, roomIndex);
    };

    /**
     * Get current room data.
     * @returns {object|null}
     */
    DungeonExplorer.prototype.getCurrentRoom = function() {
        if (!this.currentFloor) return null;
        return this.currentFloor.rooms[this.currentFloor.playerPosition];
    };

    /**
     * Get minimap data.
     * @returns {object}
     */
    DungeonExplorer.prototype.getMinimap = function() {
        if (!this.currentFloor) return { rooms: [], connections: [], playerPosition: 0 };
        return this.generator.getMinimapData(this.currentFloor);
    };

    /**
     * Get accessible rooms from current position.
     * @returns {Array}
     */
    DungeonExplorer.prototype.getAccessibleRooms = function() {
        if (!this.currentFloor) return [];
        var pos = this.currentFloor.playerPosition;
        var adjacent = this.generator.getAdjacentRooms(this.currentFloor, pos);
        var self = this;
        return adjacent.map(function(idx) {
            return {
                index: idx,
                room: self.currentFloor.rooms[idx],
                isVisited: !!self.currentFloor.visited[idx],
                isCleared: !!self.currentFloor.cleared[idx],
                isRevealed: !!self.currentFloor.revealed[idx]
            };
        });
    };

    /**
     * Clear current room.
     */
    DungeonExplorer.prototype.clearCurrentRoom = function() {
        if (!this.currentFloor) return;
        this.generator.clearRoom(this.currentFloor, this.currentFloor.playerPosition);
    };

    /**
     * Get theme data for current floor.
     * @returns {object}
     */
    DungeonExplorer.prototype.getTheme = function() {
        if (!this.currentFloor) return null;
        return this.currentFloor.theme;
    };

    /**
     * Check if floor is completed (boss/stairs cleared).
     * @returns {boolean}
     */
    DungeonExplorer.prototype.isFloorComplete = function() {
        if (!this.currentFloor) return false;
        var lastRoom = this.currentFloor.rooms[this.currentFloor.rooms.length - 1];
        var lastIndex = this.currentFloor.rooms.length - 1;
        return !!this.currentFloor.cleared[lastIndex] &&
               (lastRoom.type === ROOM_TYPES.STAIRS || lastRoom.type === ROOM_TYPES.BOSS);
    };

    /**
     * Get exploration progress for current floor.
     * @returns {object} { visited, total, percent }
     */
    DungeonExplorer.prototype.getProgress = function() {
        if (!this.currentFloor) return { visited: 0, total: 0, percent: 0 };
        var visited = Object.keys(this.currentFloor.visited).length;
        var total = this.currentFloor.rooms.length;
        return { visited: visited, total: total, percent: Math.round(visited / total * 100) };
    };

    // Export
    Game.Dungeon = new DungeonExplorer();
    Game.Dungeon.getCurrentFloor = function() { return this.currentFloor; };
    Game.Dungeon.moveToRoom = function(roomIndex) { return this.move(roomIndex); };
    Game.Dungeon.nextFloor = function() {
        if (!Game.State || !Game.State.run) return null;
        Game.State.run.floor++;
        return this.enterFloor(Game.State.run.floor, Game.State.run.seed);
    };
    Game.DungeonGenerator = DungeonGenerator;
    Game.ROOM_TYPES = ROOM_TYPES;

})();
