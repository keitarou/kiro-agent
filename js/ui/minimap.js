/**
 * @fileoverview Dungeon minimap for Infinity Dungeon.
 * Shows explored dungeon layout with room type icons.
 */
'use strict';

window.Game = window.Game || {};
window.Game.UI = window.Game.UI || {};

(function() {

    var ROOM_COLORS = {
        monster: '#e53935',
        treasure: '#fdd835',
        shop: '#2196f3',
        rest: '#4caf50',
        stairs: '#ffffff',
        boss: '#9c27b0',
        start: '#78909c',
        trap: '#ff9800',
        unknown: '#616161'
    };

    var ROOM_ICONS = {
        monster: '\u2620',
        treasure: '\u2737',
        shop: '\u00a4',
        rest: '\u2665',
        stairs: '\u2191',
        boss: '\u2605',
        start: '\u25cb',
        trap: '\u26a0'
    };

    function MiniMap() {
        this._visible = false;
        this._fullscreen = false;
        this._floorData = null;
        this._roomSize = 16;
        this._roomGap = 6;
        this._position = { x: 0, y: 0 };
        this._size = { w: 120, h: 120 };
        this._pulseTime = 0;
        this._panOffset = { x: 0, y: 0 };
        this._animAlpha = 0;
    }

    MiniMap.prototype.init = function() {
        this._visible = false;
        this._fullscreen = false;
        this._floorData = null;
    };

    MiniMap.prototype.setFloorData = function(floorData) {
        this._floorData = floorData;
        this._panOffset = { x: 0, y: 0 };
    };

    MiniMap.prototype.toggle = function() {
        this._visible = !this._visible;
        if (!this._visible) {
            this._fullscreen = false;
        }
    };

    MiniMap.prototype.show = function() {
        this._visible = true;
    };

    MiniMap.prototype.hide = function() {
        this._visible = false;
        this._fullscreen = false;
    };

    MiniMap.prototype.toggleFullscreen = function() {
        this._fullscreen = !this._fullscreen;
    };

    MiniMap.prototype.isVisible = function() {
        return this._visible;
    };

    MiniMap.prototype.isFullscreen = function() {
        return this._fullscreen;
    };

    MiniMap.prototype.handleTap = function(x, y) {
        if (!this._visible || !this._floorData) return null;

        var renderer = Game.Engine && Game.Engine.Renderer;
        var screenW = renderer ? renderer.getWidth() : 360;
        var screenH = renderer ? renderer.getHeight() : 640;

        if (this._fullscreen) {
            var centerX = screenW / 2 + this._panOffset.x;
            var centerY = screenH / 2 + this._panOffset.y;
            return this._findTappedRoom(x, y, centerX, centerY, 24, 10);
        } else {
            var mapX = screenW - this._size.w - 10;
            var mapY = 60;
            if (x >= mapX && x <= mapX + this._size.w && y >= mapY && y <= mapY + this._size.h) {
                this.toggleFullscreen();
                return 'expanded';
            }
        }
        return null;
    };

    MiniMap.prototype._findTappedRoom = function(tapX, tapY, centerX, centerY, roomSize, gap) {
        if (!this._floorData || !this._floorData.rooms) return null;

        var rooms = this._floorData.rooms;
        var playerPos = this._floorData.playerPosition;
        var connections = this._floorData.connections || [];

        for (var i = 0; i < rooms.length; i++) {
            if (!this._floorData.visited[i] && !this._floorData.revealed[i]) continue;

            var pos = this._getRoomPosition(i, rooms.length, centerX, centerY, roomSize, gap);
            var dx = tapX - pos.x;
            var dy = tapY - pos.y;

            if (Math.abs(dx) <= roomSize / 2 + 4 && Math.abs(dy) <= roomSize / 2 + 4) {
                if (this._isAdjacent(playerPos, i, connections)) {
                    return { action: 'navigate', roomIndex: i };
                }
                return { action: 'info', roomIndex: i };
            }
        }
        return null;
    };

    MiniMap.prototype._isAdjacent = function(roomA, roomB, connections) {
        for (var i = 0; i < connections.length; i++) {
            var c = connections[i];
            if ((c[0] === roomA && c[1] === roomB) || (c[0] === roomB && c[1] === roomA)) {
                return true;
            }
        }
        return false;
    };

    MiniMap.prototype._getRoomPosition = function(index, totalRooms, centerX, centerY, roomSize, gap) {
        var cols = Math.ceil(Math.sqrt(totalRooms));
        var row = Math.floor(index / cols);
        var col = index % cols;
        var gridW = cols * (roomSize + gap);
        var gridH = Math.ceil(totalRooms / cols) * (roomSize + gap);

        return {
            x: centerX - gridW / 2 + col * (roomSize + gap) + roomSize / 2,
            y: centerY - gridH / 2 + row * (roomSize + gap) + roomSize / 2
        };
    };

    MiniMap.prototype.update = function(dt) {
        this._pulseTime += dt * 3;
        if (this._pulseTime > Math.PI * 2) this._pulseTime -= Math.PI * 2;

        var targetAlpha = this._visible ? 1 : 0;
        if (this._animAlpha < targetAlpha) {
            this._animAlpha = Math.min(1, this._animAlpha + dt * 5);
        } else if (this._animAlpha > targetAlpha) {
            this._animAlpha = Math.max(0, this._animAlpha - dt * 5);
        }
    };

    MiniMap.prototype.render = function(ctx) {
        if (this._animAlpha <= 0 || !this._floorData) return;

        ctx.save();
        ctx.globalAlpha = this._animAlpha;

        if (this._fullscreen) {
            this._renderFullscreen(ctx);
        } else {
            this._renderMini(ctx);
        }

        ctx.restore();
    };

    MiniMap.prototype._renderMini = function(ctx) {
        var renderer = Game.Engine && Game.Engine.Renderer;
        var screenW = renderer ? renderer.getWidth() : 360;

        var mapX = screenW - this._size.w - 10;
        var mapY = 60;

        ctx.fillStyle = 'rgba(10, 10, 30, 0.85)';
        ctx.strokeStyle = 'rgba(80, 80, 120, 0.6)';
        ctx.lineWidth = 1;
        ctx.fillRect(mapX, mapY, this._size.w, this._size.h);
        ctx.strokeRect(mapX, mapY, this._size.w, this._size.h);

        var centerX = mapX + this._size.w / 2;
        var centerY = mapY + this._size.h / 2;
        this._renderRooms(ctx, centerX, centerY, this._roomSize, this._roomGap);
    };

    MiniMap.prototype._renderFullscreen = function(ctx) {
        var renderer = Game.Engine && Game.Engine.Renderer;
        var screenW = renderer ? renderer.getWidth() : 360;
        var screenH = renderer ? renderer.getHeight() : 640;

        ctx.fillStyle = 'rgba(5, 5, 20, 0.92)';
        ctx.fillRect(0, 0, screenW, screenH);

        ctx.font = 'bold 18px sans-serif';
        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'center';
        ctx.fillText('ダンジョンマップ', screenW / 2, 30);

        ctx.font = '12px sans-serif';
        ctx.fillStyle = '#aaaaaa';
        ctx.fillText('タップで移動 / 画面外タップで閉じる', screenW / 2, 50);

        var centerX = screenW / 2 + this._panOffset.x;
        var centerY = screenH / 2 + this._panOffset.y;
        this._renderRooms(ctx, centerX, centerY, 24, 10);

        this._renderLegend(ctx, screenW, screenH);
    };

    MiniMap.prototype._renderRooms = function(ctx, centerX, centerY, roomSize, gap) {
        if (!this._floorData || !this._floorData.rooms) return;

        var rooms = this._floorData.rooms;
        var connections = this._floorData.connections || [];
        var playerPos = this._floorData.playerPosition;

        ctx.strokeStyle = 'rgba(100, 100, 140, 0.5)';
        ctx.lineWidth = 2;
        for (var i = 0; i < connections.length; i++) {
            var c = connections[i];
            var fromVisible = this._floorData.visited[c[0]] || this._floorData.revealed[c[0]];
            var toVisible = this._floorData.visited[c[1]] || this._floorData.revealed[c[1]];
            if (fromVisible && toVisible) {
                var posA = this._getRoomPosition(c[0], rooms.length, centerX, centerY, roomSize, gap);
                var posB = this._getRoomPosition(c[1], rooms.length, centerX, centerY, roomSize, gap);
                ctx.beginPath();
                ctx.moveTo(posA.x, posA.y);
                ctx.lineTo(posB.x, posB.y);
                ctx.stroke();
            }
        }

        for (var j = 0; j < rooms.length; j++) {
            var isVisited = this._floorData.visited[j];
            var isRevealed = this._floorData.revealed[j];
            if (!isVisited && !isRevealed) continue;

            var room = rooms[j];
            var pos = this._getRoomPosition(j, rooms.length, centerX, centerY, roomSize, gap);
            var color = isVisited ? (ROOM_COLORS[room.type] || ROOM_COLORS.unknown) : ROOM_COLORS.unknown;

            if (j === playerPos) {
                var pulseScale = 1 + Math.sin(this._pulseTime) * 0.15;
                ctx.fillStyle = '#ffffff';
                ctx.beginPath();
                ctx.arc(pos.x, pos.y, (roomSize / 2 + 3) * pulseScale, 0, Math.PI * 2);
                ctx.fill();
            }

            ctx.fillStyle = isVisited ? color : 'rgba(60, 60, 80, 0.8)';
            ctx.fillRect(pos.x - roomSize / 2, pos.y - roomSize / 2, roomSize, roomSize);

            ctx.strokeStyle = color;
            ctx.lineWidth = 1;
            ctx.strokeRect(pos.x - roomSize / 2, pos.y - roomSize / 2, roomSize, roomSize);

            if (isVisited && roomSize >= 16) {
                var icon = ROOM_ICONS[room.type] || '?';
                ctx.font = Math.floor(roomSize * 0.6) + 'px sans-serif';
                ctx.fillStyle = '#ffffff';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(icon, pos.x, pos.y + 1);
            } else if (isRevealed && !isVisited) {
                ctx.font = Math.floor(roomSize * 0.6) + 'px sans-serif';
                ctx.fillStyle = '#888888';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText('?', pos.x, pos.y + 1);
            }
        }
    };

    MiniMap.prototype._renderLegend = function(ctx, screenW, screenH) {
        var legendY = screenH - 80;
        var legendItems = [
            { color: ROOM_COLORS.monster, label: '敵' },
            { color: ROOM_COLORS.treasure, label: '宝' },
            { color: ROOM_COLORS.shop, label: '店' },
            { color: ROOM_COLORS.rest, label: '休' },
            { color: ROOM_COLORS.boss, label: 'ボス' },
            { color: ROOM_COLORS.stairs, label: '階段' }
        ];

        var startX = 20;
        ctx.font = '11px sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';

        for (var i = 0; i < legendItems.length; i++) {
            var lx = startX + i * 55;
            ctx.fillStyle = legendItems[i].color;
            ctx.fillRect(lx, legendY, 10, 10);
            ctx.fillStyle = '#cccccc';
            ctx.fillText(legendItems[i].label, lx + 14, legendY + 5);
        }
    };

    Game.UI.MiniMap = new MiniMap();

})();
