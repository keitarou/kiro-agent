/**
 * @fileoverview All game screens for Infinity Dungeon.
 * Each screen has render(), update(), enter(), exit() methods.
 */
'use strict';

window.Game = window.Game || {};
window.Game.UI = window.Game.UI || {};

(function() {

var screenW = 360, screenH = 640;
function getSize() {
    var r = Game.Engine && Game.Engine.Renderer;
    if (r) { screenW = r.getWidth(); screenH = r.getHeight(); }
}

function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x+r,y); ctx.lineTo(x+w-r,y);
    ctx.quadraticCurveTo(x+w,y,x+w,y+r); ctx.lineTo(x+w,y+h-r);
    ctx.quadraticCurveTo(x+w,y+h,x+w-r,y+h); ctx.lineTo(x+r,y+h);
    ctx.quadraticCurveTo(x,y+h,x,y+h-r); ctx.lineTo(x,y+r);
    ctx.quadraticCurveTo(x,y,x+r,y); ctx.closePath();
}

function drawButton(ctx, x, y, w, h, text, opts) {
    opts = opts || {};
    ctx.fillStyle = opts.bg || 'rgba(40, 80, 160, 0.9)';
    roundRect(ctx, x, y, w, h, opts.radius || 8);
    ctx.fill();
    ctx.strokeStyle = opts.border || 'rgba(100, 150, 255, 0.5)';
    ctx.lineWidth = 2; ctx.stroke();
    ctx.font = opts.font || 'bold 16px sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = opts.color || '#ffffff';
    ctx.fillText(text, x + w/2, y + h/2);
}

// ========== TitleScreen ==========
var TitleScreen = {
    _time: 0,
    _bgOffset: 0,
    _pulseTime: 0
};

TitleScreen.enter = function() {
    this._time = 0; this._bgOffset = 0; this._pulseTime = 0;
};

TitleScreen.exit = function() {};

TitleScreen.update = function(dt) {
    this._time += dt;
    this._bgOffset += dt * 15;
    this._pulseTime += dt * 2.5;
};

TitleScreen.render = function(ctx) {
    getSize();
    // Dark background with scrolling tiles
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, screenW, screenH);
    // Scrolling dungeon tile pattern
    ctx.fillStyle = 'rgba(30, 30, 50, 0.8)';
    var tileSize = 40;
    var offsetY = this._bgOffset % tileSize;
    for (var ty = -tileSize + offsetY; ty < screenH + tileSize; ty += tileSize) {
        for (var tx = 0; tx < screenW; tx += tileSize) {
            ctx.strokeStyle = 'rgba(50, 50, 80, 0.4)';
            ctx.lineWidth = 1;
            ctx.strokeRect(tx, ty, tileSize, tileSize);
        }
    }
    // Title glow effect
    var glowAlpha = 0.4 + Math.sin(this._time * 1.5) * 0.2;
    ctx.save();
    ctx.shadowColor = '#6644ff';
    ctx.shadowBlur = 30 * glowAlpha;
    ctx.font = 'bold 32px sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('インフィニティ', screenW/2, screenH * 0.32);
    ctx.fillText('ダンジョン', screenW/2, screenH * 0.32 + 42);
    ctx.restore();
    // Subtitle
    ctx.font = '16px sans-serif';
    ctx.fillStyle = '#8888aa';
    ctx.textAlign = 'center';
    ctx.fillText('Infinity Dungeon', screenW/2, screenH * 0.32 + 80);
    // Pulsing tap prompt
    var pulseAlpha = 0.4 + Math.sin(this._pulseTime) * 0.4;
    ctx.globalAlpha = pulseAlpha;
    ctx.font = '18px sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('タップして開始', screenW/2, screenH * 0.75);
    ctx.globalAlpha = 1;
    // Version
    ctx.font = '10px sans-serif'; ctx.fillStyle = '#555555';
    ctx.fillText('v1.0.0', screenW/2, screenH - 20);
};

TitleScreen.handleTap = function(x, y) {
    if (Game.State) Game.State.changeState('HUB');
};

// ========== HubScreen ==========
var HubScreen = {
    _time: 0,
    _facilities: [
        { id: 'blacksmith', name: '鍛冶屋', level: 1, cost: 500, x: 0.15, y: 0.3 },
        { id: 'potion', name: '薬屋', level: 1, cost: 300, x: 0.85, y: 0.3 },
        { id: 'training', name: '訓練場', level: 1, cost: 800, x: 0.15, y: 0.5 },
        { id: 'library', name: '図書館', level: 1, cost: 600, x: 0.85, y: 0.5 }
    ],
    _classes: ['warrior', 'mage', 'rogue', 'healer'],
    _classNames: { warrior: '戦士', mage: '魔法使い', rogue: '盗賊', healer: '僧侶' },
    _selectedClass: 'warrior'
};

HubScreen.enter = function() {
    this._time = 0;
    var prog = (Game.State && Game.State.persistent) ? Game.State.persistent.progression : null;
    if (prog) {
        for (var i = 0; i < this._facilities.length; i++) {
            var f = this._facilities[i];
            var info = prog.getUpgradeInfo ? prog.getUpgradeInfo(f.id) : null;
            if (info) {
                f.level = info.currentLevel || 0;
                f.cost = info.nextCost || 0;
            }
        }
    }
};

HubScreen.exit = function() {};

HubScreen.update = function(dt) { this._time += dt; };

HubScreen.render = function(ctx) {
    getSize();
    ctx.fillStyle = '#0f1020';
    ctx.fillRect(0, 0, screenW, screenH);
    // Town gradient sky
    var grad = ctx.createLinearGradient(0, 0, 0, screenH * 0.4);
    grad.addColorStop(0, '#1a1a3a'); grad.addColorStop(1, '#0f1020');
    ctx.fillStyle = grad; ctx.fillRect(0, 0, screenW, screenH * 0.4);
    // Top info bar
    ctx.fillStyle = 'rgba(10,10,30,0.8)'; ctx.fillRect(0, 0, screenW, 40);
    ctx.font = 'bold 14px sans-serif'; ctx.textAlign = 'left'; ctx.fillStyle = '#ffd700';
    var gold = (Game.State && Game.State.persistent && Game.State.persistent.progression) ? Game.State.persistent.progression.gold || 0 : 0;
    ctx.fillText('● ' + gold, 12, 25);
    ctx.textAlign = 'right'; ctx.fillStyle = '#aaaaaa'; ctx.font = '12px sans-serif';
    var bestFloor = (Game.State && Game.State.persistent && Game.State.persistent.progression) ? Game.State.persistent.progression.highestFloor || 0 : 0;
    ctx.fillText('最高階: B' + bestFloor + 'F', screenW - 12, 25);
    // Settings gear
    ctx.font = '20px sans-serif'; ctx.textAlign = 'right'; ctx.fillStyle = '#888888';
    ctx.fillText('⚙', screenW - 12, 62);
    // Facilities
    for (var i = 0; i < this._facilities.length; i++) {
        var f = this._facilities[i];
        var fx = screenW * f.x - 50, fy = screenH * f.y - 25;
        ctx.fillStyle = 'rgba(30,40,70,0.9)';
        roundRect(ctx, fx, fy, 100, 60, 8); ctx.fill();
        ctx.strokeStyle = 'rgba(80,100,160,0.6)'; ctx.lineWidth = 1; ctx.stroke();
        ctx.font = 'bold 12px sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#ffffff';
        ctx.fillText(f.name, fx + 50, fy + 20);
        ctx.font = '10px sans-serif'; ctx.fillStyle = '#aaaaaa';
        ctx.fillText('Lv.' + f.level, fx + 50, fy + 36);
        ctx.fillStyle = '#ffd700'; ctx.font = '10px sans-serif';
        ctx.fillText(f.cost + 'G', fx + 50, fy + 50);
    }
    // Character select
    var classY = screenH * 0.68;
    ctx.font = '12px sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#aaaaaa';
    ctx.fillText('クラス選択', screenW/2, classY - 10);
    var classW = 60, classGap = 10;
    var classStartX = (screenW - (this._classes.length * classW + (this._classes.length - 1) * classGap)) / 2;
    for (var c2 = 0; c2 < this._classes.length; c2++) {
        var cx = classStartX + c2 * (classW + classGap);
        var isSelected = this._classes[c2] === this._selectedClass;
        ctx.fillStyle = isSelected ? 'rgba(40,80,140,0.9)' : 'rgba(30,30,50,0.8)';
        ctx.strokeStyle = isSelected ? '#4488ff' : '#555';
        ctx.lineWidth = isSelected ? 2 : 1;
        roundRect(ctx, cx, classY, classW, 50, 6); ctx.fill(); ctx.stroke();
        ctx.font = '11px sans-serif'; ctx.textAlign = 'center';
        ctx.fillStyle = isSelected ? '#ffffff' : '#888888';
        ctx.fillText(this._classNames[this._classes[c2]], cx + classW/2, classY + 30);
    }
    // Enter Dungeon button
    var btnW = 200, btnH = 50;
    var btnX = (screenW - btnW) / 2, btnY = screenH * 0.84;
    drawButton(ctx, btnX, btnY, btnW, btnH, 'ダンジョンへ', { bg: 'rgba(40,100,60,0.9)', border: '#4caf50', font: 'bold 18px sans-serif' });
    // Daily challenge
    ctx.font = '12px sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#ff9800';
    ctx.fillText('本日の挑戦', screenW/2, screenH * 0.94);
};

HubScreen.handleTap = function(x, y) {
    getSize();
    // Settings gear
    if (x > screenW - 40 && y > 45 && y < 72) {
        if (Game.UI.Dialogs) { Game.UI.Dialogs.push(new Game.UI.Dialogs.SettingsDialog({})); }
        return;
    }
    // Facilities
    for (var i = 0; i < this._facilities.length; i++) {
        var f = this._facilities[i];
        var fx = screenW * f.x - 50, fy = screenH * f.y - 25;
        if (x >= fx && x <= fx + 100 && y >= fy && y <= fy + 60) {
            var prog = (Game.State && Game.State.persistent) ? Game.State.persistent.progression : null;
            if (prog && prog.purchaseUpgrade) {
                prog.purchaseUpgrade(f.id);
                this.enter(); // Refresh display
            }
            return;
        }
    }
    // Class select
    var classY = screenH * 0.68;
    var classW = 60, classGap = 10;
    var classStartX = (screenW - (this._classes.length * classW + (this._classes.length - 1) * classGap)) / 2;
    for (var c2 = 0; c2 < this._classes.length; c2++) {
        var cx = classStartX + c2 * (classW + classGap);
        if (x >= cx && x <= cx + classW && y >= classY && y <= classY + 50) {
            this._selectedClass = this._classes[c2]; return;
        }
    }
    // Enter dungeon
    var btnW = 200, btnH = 50;
    var btnX = (screenW - btnW) / 2, btnY = screenH * 0.84;
    if (x >= btnX && x <= btnX + btnW && y >= btnY && y <= btnY + btnH) {
        if (Game.State) Game.State.changeState('DUNGEON_EXPLORE');
    }
};

// ========== DungeonScreen ==========
var DungeonScreen = {
    _time: 0,
    _currentRoom: null,
    _floorData: null,
    _adjacentRooms: []
};

DungeonScreen.enter = function() {
    this._time = 0;
    this._updateRoomData();
};

DungeonScreen.exit = function() {};

DungeonScreen._updateRoomData = function() {
    if (Game.Dungeon && Game.Dungeon.getCurrentFloor) {
        this._floorData = Game.Dungeon.getCurrentFloor();
        if (this._floorData) {
            var pos = this._floorData.playerPosition || 0;
            this._currentRoom = this._floorData.rooms ? this._floorData.rooms[pos] : null;
            this._adjacentRooms = this._getAdjacentRooms(pos);
        }
    }
};

DungeonScreen._getAdjacentRooms = function(pos) {
    if (!this._floorData || !this._floorData.connections) return [];
    var adj = [];
    var conns = this._floorData.connections;
    for (var i = 0; i < conns.length; i++) {
        if (conns[i][0] === pos) adj.push(conns[i][1]);
        else if (conns[i][1] === pos) adj.push(conns[i][0]);
    }
    return adj;
};

DungeonScreen.update = function(dt) { this._time += dt; };

DungeonScreen.render = function(ctx) {
    getSize();
    ctx.fillStyle = '#0a0a1a'; ctx.fillRect(0, 0, screenW, screenH);
    var floor = this._floorData ? this._floorData.floor : 1;
    var theme = this._floorData ? (this._floorData.theme || '') : '';
    // Floor header
    ctx.fillStyle = 'rgba(10,10,30,0.9)'; ctx.fillRect(0, 0, screenW, 50);
    ctx.font = 'bold 14px sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#ffffff';
    ctx.fillText('B' + floor + 'F - ' + (theme || 'ダンジョン'), screenW/2, 22);
    // Room type and description
    var roomTypeLabels = { monster: '敵部屋', treasure: '宝箱部屋', shop: '店', rest: '休憩所', stairs: '階段', boss: 'ボス部屋', start: '入口', trap: '罠部屋' };
    var roomType = this._currentRoom ? this._currentRoom.type : 'start';
    ctx.font = '13px sans-serif'; ctx.fillStyle = '#aaaaaa';
    ctx.fillText(roomTypeLabels[roomType] || roomType, screenW/2, 42);
    // Room content area (center)
    var contentY = screenH * 0.25, contentH = screenH * 0.35;
    ctx.fillStyle = 'rgba(20,20,40,0.6)';
    roundRect(ctx, 20, contentY, screenW - 40, contentH, 12); ctx.fill();
    // Room-type specific content
    var roomIcons = { monster: '☠', treasure: '✷', shop: '¤', rest: '♥', stairs: '↑', boss: '★', start: '○', trap: '⚠' };
    ctx.font = '48px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(roomIcons[roomType] || '?', screenW/2, contentY + contentH/2);
    ctx.textBaseline = 'alphabetic';
    // Action buttons based on room type
    var btnY = screenH * 0.66;
    var actionButtons = this._getActionButtons(roomType);
    var btnW = 140, btnH = 48, btnGap = 12;
    var totalBtnW = actionButtons.length * btnW + (actionButtons.length - 1) * btnGap;
    var btnStartX = (screenW - totalBtnW) / 2;
    for (var i = 0; i < actionButtons.length; i++) {
        var bx = btnStartX + i * (btnW + btnGap);
        drawButton(ctx, bx, btnY, btnW, btnH, actionButtons[i].label, { bg: actionButtons[i].color || 'rgba(40,80,160,0.9)' });
    }
    // Adjacent room arrows
    this._renderAdjacentIndicators(ctx);
};

DungeonScreen._getActionButtons = function(roomType) {
    switch (roomType) {
        case 'monster': return [{ label: '戦う', color: 'rgba(160,40,40,0.9)', action: 'fight' }];
        case 'treasure': return [{ label: '開ける', color: 'rgba(160,140,20,0.9)', action: 'open' }];
        case 'shop': return [{ label: '買い物', color: 'rgba(20,100,160,0.9)', action: 'shop' }];
        case 'rest': return [{ label: '休む', color: 'rgba(40,120,60,0.9)', action: 'rest' }];
        case 'stairs': return [{ label: '次の階へ', color: 'rgba(100,60,160,0.9)', action: 'descend' }];
        case 'boss': return [{ label: '挑む', color: 'rgba(140,20,100,0.9)', action: 'fight' }];
        default: return [{ label: '進む', color: 'rgba(60,60,100,0.9)', action: 'proceed' }];
    }
};

DungeonScreen._renderAdjacentIndicators = function(ctx) {
    if (this._adjacentRooms.length === 0) return;
    var arrowY = screenH * 0.82;
    ctx.font = '24px sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#4488cc';
    var positions = [];
    var count = this._adjacentRooms.length;
    for (var i = 0; i < count; i++) {
        var angle = (i / count) * Math.PI - Math.PI / 2;
        var ax = screenW / 2 + Math.cos(angle) * 80;
        ctx.fillText('▶', ax, arrowY);
    }
    ctx.font = '11px sans-serif'; ctx.fillStyle = '#888888';
    ctx.fillText('移動可能: ' + count + '部屋', screenW/2, arrowY + 24);
};

DungeonScreen.handleTap = function(x, y) {
    getSize();
    var roomType = this._currentRoom ? this._currentRoom.type : 'start';
    var btnY = screenH * 0.66;
    var actionButtons = this._getActionButtons(roomType);
    var btnW = 140, btnH = 48, btnGap = 12;
    var totalBtnW = actionButtons.length * btnW + (actionButtons.length - 1) * btnGap;
    var btnStartX = (screenW - totalBtnW) / 2;
    for (var i = 0; i < actionButtons.length; i++) {
        var bx = btnStartX + i * (btnW + btnGap);
        if (x >= bx && x <= bx + btnW && y >= btnY && y <= btnY + btnH) {
            var action = actionButtons[i].action;
            if (action === 'fight' && Game.State) Game.State.changeState('COMBAT');
            else if (action === 'shop' && Game.State) Game.State.changeState('SHOP');
            else if (action === 'rest' && Game.State) Game.State.changeState('REST');
            return;
        }
    }
    // Arrow navigation
    var arrowY = screenH * 0.82;
    if (y > arrowY - 20 && y < arrowY + 30 && this._adjacentRooms.length > 0) {
        if (Game.Dungeon && Game.Dungeon.moveToRoom) {
            Game.Dungeon.moveToRoom(this._adjacentRooms[0]);
            this._updateRoomData();
        }
    }
};

// ========== CombatScreen ==========
var CombatScreen = {
    _time: 0,
    _enemy: null,
    _player: null,
    _comboCount: 0,
    _turnText: ''
};

CombatScreen.enter = function() {
    this._time = 0;
    this._comboCount = 0;
    if (Game.Combat && Game.Combat.getEnemy) this._enemy = Game.Combat.getEnemy();
    if (Game.State && Game.State.run) this._player = Game.State.run.character;
};

CombatScreen.exit = function() {};

CombatScreen.update = function(dt) { this._time += dt; };

CombatScreen.render = function(ctx) {
    getSize();
    ctx.fillStyle = '#0a0a1a'; ctx.fillRect(0, 0, screenW, screenH);
    // Enemy display (top area)
    var enemyAreaH = screenH * 0.35;
    ctx.fillStyle = 'rgba(20,10,30,0.8)';
    ctx.fillRect(0, 0, screenW, enemyAreaH);
    if (this._enemy) {
        // Enemy sprite area
        ctx.font = '60px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillStyle = '#ffffff';
        ctx.fillText(this._enemy.icon || '☠', screenW/2, enemyAreaH * 0.45);
        ctx.textBaseline = 'alphabetic';
        // Enemy name and element
        ctx.font = 'bold 14px sans-serif'; ctx.fillStyle = '#ff8a80';
        ctx.fillText(this._enemy.name || '敵', screenW/2, enemyAreaH * 0.75);
        // Enemy HP bar
        var ehpW = 180, ehpH = 12;
        var ehpX = (screenW - ehpW) / 2, ehpY = enemyAreaH * 0.82;
        var ehpPercent = this._enemy.maxHP > 0 ? this._enemy.currentHP / this._enemy.maxHP : 1;
        ctx.fillStyle = 'rgba(40,10,10,0.8)'; ctx.fillRect(ehpX, ehpY, ehpW, ehpH);
        ctx.fillStyle = '#e53935'; ctx.fillRect(ehpX, ehpY, ehpW * ehpPercent, ehpH);
        ctx.strokeStyle = 'rgba(255,255,255,0.3)'; ctx.lineWidth = 1; ctx.strokeRect(ehpX, ehpY, ehpW, ehpH);
        ctx.font = '9px sans-serif'; ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center';
        ctx.fillText(this._enemy.currentHP + '/' + this._enemy.maxHP, screenW/2, ehpY + ehpH - 1);
        // Element icon
        if (this._enemy.element) {
            var elemIcons = { fire: '火', water: '水', earth: '地', wind: '風', light: '光', dark: '闇' };
            ctx.font = '12px sans-serif'; ctx.textAlign = 'left'; ctx.fillStyle = '#ffcc80';
            ctx.fillText(elemIcons[this._enemy.element] || '', ehpX - 20, ehpY + 10);
        }
        // Intent icon
        if (this._enemy.intent) {
            var intentIcons = { attack: '⚔', defend: '⛨', buff: '⬆', special: '⚡' };
            ctx.font = '16px sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#ffcc80';
            ctx.fillText(intentIcons[this._enemy.intent] || '', screenW/2, 20);
        }
    }
    // Puzzle grid area (bottom)
    var puzzleY = enemyAreaH + 10;
    ctx.fillStyle = 'rgba(10,10,20,0.5)';
    ctx.fillRect(10, puzzleY, screenW - 20, screenH - puzzleY - 70);
    ctx.font = '11px sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#666666';
    ctx.fillText('パズルグリッド', screenW/2, puzzleY + 20);
    // Player HP/MP overlay (bottom-left)
    if (this._player) {
        var plY = screenH - 60;
        ctx.fillStyle = 'rgba(10,10,30,0.9)'; ctx.fillRect(0, plY, 150, 60);
        var hpP = this._player.maxHP > 0 ? this._player.currentHP / this._player.maxHP : 1;
        var mpP = this._player.maxMP > 0 ? this._player.currentMP / this._player.maxMP : 1;
        ctx.fillStyle = 'rgba(60,20,20,0.8)'; ctx.fillRect(5, plY + 8, 140, 10);
        ctx.fillStyle = hpP > 0.5 ? '#4caf50' : hpP > 0.25 ? '#ff9800' : '#f44336';
        ctx.fillRect(5, plY + 8, 140 * hpP, 10);
        ctx.fillStyle = 'rgba(20,20,60,0.8)'; ctx.fillRect(5, plY + 22, 140, 10);
        ctx.fillStyle = '#2196f3'; ctx.fillRect(5, plY + 22, 140 * mpP, 10);
        ctx.font = '9px sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#fff';
        ctx.fillText('HP ' + (this._player.currentHP || 0) + '/' + (this._player.maxHP || 0), 75, plY + 16);
        ctx.fillText('MP ' + (this._player.currentMP || 0) + '/' + (this._player.maxMP || 0), 75, plY + 30);
    }
    // Flee button (bottom-right)
    drawButton(ctx, screenW - 80, screenH - 55, 70, 40, '逃げる', { bg: 'rgba(100,40,40,0.9)', font: '12px sans-serif' });
};

CombatScreen.handleTap = function(x, y) {
    getSize();
    // Flee button
    if (x >= screenW - 80 && y >= screenH - 55 && x <= screenW - 10 && y <= screenH - 15) {
        if (Game.State) Game.State.changeState('DUNGEON_EXPLORE');
        return;
    }
};

// ========== ShopScreen ==========
var ShopScreen = {
    _time: 0,
    _items: [],
    _gold: 0
};

ShopScreen.enter = function() {
    this._time = 0;
    this._items = [];
    this._gold = (Game.State && Game.State.run) ? Game.State.run.goldEarned || 0 : 0;
    // Generate shop items
    if (Game.Loot && Game.Loot.generateShopItems) {
        this._items = Game.Loot.generateShopItems(3);
    } else {
        this._items = [
            { name: '回復薬', price: 50, type: 'consumable', rarity: 'common', stats: { HP: 30 } },
            { name: '鉄の剣', price: 150, type: 'weapon', rarity: 'uncommon', stats: { ATK: 8 } },
            { name: '革の盾', price: 120, type: 'armor', rarity: 'common', stats: { DEF: 5 } }
        ];
    }
};

ShopScreen.exit = function() {};
ShopScreen.update = function(dt) { this._time += dt; };

ShopScreen.render = function(ctx) {
    getSize();
    ctx.fillStyle = '#0f1020'; ctx.fillRect(0, 0, screenW, screenH);
    // Header
    ctx.fillStyle = 'rgba(10,10,30,0.9)'; ctx.fillRect(0, 0, screenW, 44);
    ctx.font = 'bold 16px sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#ffffff';
    ctx.fillText('ショップ', screenW/2, 28);
    ctx.font = '13px sans-serif'; ctx.textAlign = 'right'; ctx.fillStyle = '#ffd700';
    ctx.fillText('● ' + this._gold, screenW - 16, 28);
    // Item grid
    var itemY = 60, itemH = 100, itemGap = 12;
    for (var i = 0; i < this._items.length; i++) {
        var item = this._items[i];
        var iy = itemY + i * (itemH + itemGap);
        var rarityColor = { common: '#aaaaaa', uncommon: '#4caf50', rare: '#2196f3', epic: '#9c27b0', legendary: '#ff9800' }[item.rarity] || '#aaa';
        ctx.fillStyle = 'rgba(25,25,50,0.9)';
        roundRect(ctx, 16, iy, screenW - 32, itemH, 8); ctx.fill();
        ctx.strokeStyle = rarityColor; ctx.lineWidth = 1; ctx.stroke();
        // Item name
        ctx.font = 'bold 14px sans-serif'; ctx.textAlign = 'left'; ctx.fillStyle = rarityColor;
        ctx.fillText(item.name, 28, iy + 24);
        // Stats preview
        if (item.stats) {
            var statText = '';
            var keys = Object.keys(item.stats);
            for (var j = 0; j < keys.length; j++) { statText += keys[j] + '+' + item.stats[keys[j]] + ' '; }
            ctx.font = '12px sans-serif'; ctx.fillStyle = '#88ff88';
            ctx.fillText(statText, 28, iy + 48);
        }
        // Price and buy button
        ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'right'; ctx.fillStyle = '#ffd700';
        ctx.fillText(item.price + 'G', screenW - 28, iy + 24);
        var canBuy = this._gold >= item.price;
        drawButton(ctx, screenW - 110, iy + itemH - 40, 80, 30, '購入', { bg: canBuy ? 'rgba(40,100,60,0.9)' : 'rgba(50,50,50,0.9)', font: '12px sans-serif' });
    }
    // Back button
    drawButton(ctx, (screenW - 100)/2, screenH - 60, 100, 44, '戻る', { bg: 'rgba(80,40,40,0.9)' });
};

ShopScreen.handleTap = function(x, y) {
    getSize();
    // Buy buttons
    var itemY = 60, itemH = 100, itemGap = 12;
    for (var i = 0; i < this._items.length; i++) {
        var iy = itemY + i * (itemH + itemGap);
        if (x >= screenW - 110 && x <= screenW - 30 && y >= iy + itemH - 40 && y <= iy + itemH - 10) {
            if (this._gold >= this._items[i].price) {
                this._gold -= this._items[i].price;
                var runInv = (Game.State && Game.State.run) ? Game.State.run.inventory : null;
                if (runInv && runInv.addItem) {
                    runInv.addItem(this._items[i]);
                }
                if (Game.State && Game.State.run) {
                    Game.State.run.goldEarned -= this._items[i].price;
                }
            }
            return;
        }
    }
    // Back button
    if (x >= (screenW-100)/2 && x <= (screenW+100)/2 && y >= screenH - 60 && y <= screenH - 16) {
        if (Game.State) Game.State.changeState('DUNGEON_EXPLORE');
    }
};

// ========== RestScreen ==========
var RestScreen = {
    _time: 0,
    _fireParticles: []
};

RestScreen.enter = function() {
    this._time = 0;
    this._fireParticles = [];
    for (var i = 0; i < 12; i++) {
        this._fireParticles.push({ x: 0, y: 0, vx: (Math.random()-0.5)*20, vy: -30 - Math.random()*40, life: Math.random(), maxLife: 0.8 + Math.random()*0.4 });
    }
};

RestScreen.exit = function() {};

RestScreen.update = function(dt) {
    this._time += dt;
    for (var i = 0; i < this._fireParticles.length; i++) {
        var p2 = this._fireParticles[i];
        p2.life += dt;
        if (p2.life >= p2.maxLife) { p2.life = 0; p2.x = 0; p2.y = 0; p2.vx = (Math.random()-0.5)*20; p2.vy = -30 - Math.random()*40; }
    }
};

RestScreen.render = function(ctx) {
    getSize();
    ctx.fillStyle = '#0a0a12'; ctx.fillRect(0, 0, screenW, screenH);
    // Campfire visual
    var fireX = screenW / 2, fireY = screenH * 0.45;
    for (var i = 0; i < this._fireParticles.length; i++) {
        var p2 = this._fireParticles[i];
        var prog = p2.life / p2.maxLife;
        var px = fireX + p2.x + p2.vx * prog;
        var py = fireY + p2.y + p2.vy * prog;
        var alpha = 1 - prog;
        ctx.fillStyle = 'rgba(255,' + Math.floor(100 + 100*(1-prog)) + ',30,' + alpha.toFixed(2) + ')';
        ctx.beginPath(); ctx.arc(px, py, 4 * (1-prog*0.5), 0, Math.PI*2); ctx.fill();
    }
    ctx.font = '40px sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#ff6600';
    ctx.fillText('火', fireX, fireY + 30);
    // Current HP display
    var player = (Game.State && Game.State.run) ? Game.State.run.character : null;
    var currentHP = player ? (player.currentHP || 0) : 50;
    var maxHP = player ? (player.maxHP || 100) : 100;
    ctx.font = '16px sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#ffffff';
    ctx.fillText('HP: ' + currentHP + ' / ' + maxHP, screenW/2, screenH * 0.62);
    // Rest button
    var healAmount = Math.floor(maxHP * 0.3);
    drawButton(ctx, (screenW-220)/2, screenH * 0.7, 220, 50, '休む (+' + healAmount + ' HP回復)', { bg: 'rgba(40,120,60,0.9)', border: '#4caf50' });
    // Back button
    drawButton(ctx, (screenW-100)/2, screenH * 0.84, 100, 44, '戻る', { bg: 'rgba(80,40,40,0.9)' });
};

RestScreen.handleTap = function(x, y) {
    getSize();
    // Rest button
    if (x >= (screenW-220)/2 && x <= (screenW+220)/2 && y >= screenH*0.7 && y <= screenH*0.7 + 50) {
        var player = (Game.State && Game.State.run) ? Game.State.run.character : null;
        if (player) {
            var heal = Math.floor((player.maxHP || 100) * 0.3);
            player.currentHP = Math.min(player.maxHP || 100, (player.currentHP || 0) + heal);
        }
        if (Game.State) Game.State.changeState('DUNGEON_EXPLORE');
        return;
    }
    // Back button
    if (x >= (screenW-100)/2 && x <= (screenW+100)/2 && y >= screenH*0.84 && y <= screenH*0.84 + 44) {
        if (Game.State) Game.State.changeState('DUNGEON_EXPLORE');
    }
};

// ========== GameOverScreen ==========
var GameOverScreen = {
    _time: 0,
    _stats: null,
    _fadeAlpha: 0
};

GameOverScreen.enter = function() {
    this._time = 0; this._fadeAlpha = 0;
    this._stats = {
        floor: (Game.State && Game.State.run) ? Game.State.run.floor || 1 : 1,
        enemies: (Game.State && Game.State.run) ? Game.State.run.enemiesDefeated || 0 : 0,
        gold: (Game.State && Game.State.run) ? Game.State.run.goldEarned || 0 : 0,
        bestCombo: (Game.State && Game.State.run) ? Game.State.run.bestCombo || 0 : 0
    };
};

GameOverScreen.exit = function() {};

GameOverScreen.update = function(dt) {
    this._time += dt;
    this._fadeAlpha = Math.min(1, this._fadeAlpha + dt * 1.5);
};

GameOverScreen.render = function(ctx) {
    getSize();
    ctx.fillStyle = '#0a0008'; ctx.fillRect(0, 0, screenW, screenH);
    ctx.save(); ctx.globalAlpha = this._fadeAlpha;
    // Defeated text
    ctx.font = 'bold 28px sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#ff4444';
    ctx.fillText('倒れた...', screenW/2, screenH * 0.2);
    // Stats summary
    var sy = screenH * 0.35;
    ctx.font = '14px sans-serif'; ctx.fillStyle = '#cccccc'; ctx.textAlign = 'left';
    var stats = [
        { label: '到達階層', value: 'B' + this._stats.floor + 'F' },
        { label: '撃破敵数', value: this._stats.enemies + '体' },
        { label: '獲得ゴールド', value: this._stats.gold + 'G' },
        { label: '最高コンボ', value: this._stats.bestCombo + 'x' }
    ];
    for (var i = 0; i < stats.length; i++) {
        ctx.fillStyle = '#aaaaaa'; ctx.textAlign = 'left';
        ctx.fillText(stats[i].label, screenW * 0.2, sy + i * 32);
        ctx.fillStyle = '#ffffff'; ctx.textAlign = 'right';
        ctx.fillText(stats[i].value, screenW * 0.8, sy + i * 32);
    }
    // Gold earned persists
    ctx.font = 'bold 16px sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#ffd700';
    ctx.fillText('● ' + this._stats.gold + 'G 獲得', screenW/2, screenH * 0.6);
    // Buttons
    drawButton(ctx, (screenW-180)/2, screenH * 0.7, 180, 48, 'もう一度', { bg: 'rgba(40,80,160,0.9)' });
    drawButton(ctx, (screenW-180)/2, screenH * 0.82, 180, 48, 'タイトルへ', { bg: 'rgba(60,40,80,0.9)' });
    ctx.restore();
};

GameOverScreen.handleTap = function(x, y) {
    getSize();
    if (this._fadeAlpha < 0.8) return;
    if (x >= (screenW-180)/2 && x <= (screenW+180)/2) {
        if (y >= screenH*0.7 && y <= screenH*0.7 + 48) { if (Game.State) Game.State.changeState('HUB'); return; }
        if (y >= screenH*0.82 && y <= screenH*0.82 + 48) { if (Game.State) Game.State.changeState('TITLE'); return; }
    }
};

// ========== VictoryScreen ==========
var VictoryScreen = {
    _time: 0,
    _confetti: [],
    _loot: null
};

VictoryScreen.enter = function() {
    this._time = 0;
    this._confetti = [];
    for (var i = 0; i < 40; i++) {
        this._confetti.push({
            x: Math.random() * 360, y: -20 - Math.random() * 200,
            vx: (Math.random() - 0.5) * 60, vy: 60 + Math.random() * 80,
            size: 3 + Math.random() * 4,
            color: ['#ff4444','#44ff44','#4444ff','#ffff44','#ff44ff','#44ffff'][Math.floor(Math.random()*6)],
            rotation: Math.random() * Math.PI * 2, rotSpeed: (Math.random()-0.5) * 5
        });
    }
    this._loot = (Game.State && Game.State.run) ? Game.State.run.lastLoot || null : null;
};

VictoryScreen.exit = function() {};

VictoryScreen.update = function(dt) {
    this._time += dt;
    for (var i = 0; i < this._confetti.length; i++) {
        var c2 = this._confetti[i];
        c2.x += c2.vx * dt; c2.y += c2.vy * dt;
        c2.rotation += c2.rotSpeed * dt;
        if (c2.y > 700) { c2.y = -20; c2.x = Math.random() * 360; }
    }
};

VictoryScreen.render = function(ctx) {
    getSize();
    ctx.fillStyle = '#0a0a20'; ctx.fillRect(0, 0, screenW, screenH);
    // Confetti
    for (var i = 0; i < this._confetti.length; i++) {
        var c2 = this._confetti[i];
        ctx.save(); ctx.translate(c2.x, c2.y); ctx.rotate(c2.rotation);
        ctx.fillStyle = c2.color; ctx.fillRect(-c2.size/2, -c2.size/2, c2.size, c2.size);
        ctx.restore();
    }
    // Victory text
    ctx.font = 'bold 28px sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#ffd700';
    ctx.fillText('ボス撃破！', screenW/2, screenH * 0.18);
    // Loot display
    if (this._loot) {
        ctx.font = '14px sans-serif'; ctx.fillStyle = '#ffffff';
        ctx.fillText('獲得アイテム:', screenW/2, screenH * 0.35);
        var rarityColors = { common: '#aaa', uncommon: '#4caf50', rare: '#2196f3', epic: '#9c27b0', legendary: '#ff9800' };
        ctx.font = 'bold 16px sans-serif';
        ctx.fillStyle = rarityColors[this._loot.rarity] || '#fff';
        ctx.fillText(this._loot.name || '?', screenW/2, screenH * 0.42);
    }
    // Buttons
    drawButton(ctx, (screenW-200)/2, screenH * 0.6, 200, 48, '次の階へ', { bg: 'rgba(40,100,60,0.9)', border: '#4caf50' });
    drawButton(ctx, (screenW-200)/2, screenH * 0.74, 200, 48, '帰還', { bg: 'rgba(80,60,40,0.9)', border: '#ff9800' });
};

VictoryScreen.handleTap = function(x, y) {
    getSize();
    if (x >= (screenW-200)/2 && x <= (screenW+200)/2) {
        if (y >= screenH*0.6 && y <= screenH*0.6 + 48) {
            if (Game.Dungeon && Game.Dungeon.nextFloor) Game.Dungeon.nextFloor();
            if (Game.State) Game.State.changeState('DUNGEON_EXPLORE');
            return;
        }
        if (y >= screenH*0.74 && y <= screenH*0.74 + 48) {
            if (Game.State) Game.State.changeState('HUB');
            return;
        }
    }
};

// ========== Export Screens ==========
Game.UI.Screens = {
    TitleScreen: TitleScreen,
    HubScreen: HubScreen,
    DungeonScreen: DungeonScreen,
    CombatScreen: CombatScreen,
    ShopScreen: ShopScreen,
    RestScreen: RestScreen,
    GameOverScreen: GameOverScreen,
    VictoryScreen: VictoryScreen,

    _current: null,

    getScreen: function(stateName) {
        var map = {
            'TITLE': TitleScreen,
            'HUB': HubScreen,
            'DUNGEON_EXPLORE': DungeonScreen,
            'COMBAT': CombatScreen,
            'SHOP': ShopScreen,
            'REST': RestScreen,
            'GAME_OVER': GameOverScreen,
            'VICTORY': VictoryScreen
        };
        return map[stateName] || null;
    },

    switchTo: function(stateName) {
        if (this._current && this._current.exit) this._current.exit();
        this._current = this.getScreen(stateName);
        if (this._current && this._current.enter) this._current.enter();
    },

    update: function(dt) {
        if (this._current && this._current.update) this._current.update(dt);
    },

    render: function(ctx) {
        if (this._current && this._current.render) this._current.render(ctx);
    },

    handleTap: function(x, y) {
        if (this._current && this._current.handleTap) this._current.handleTap(x, y);
    }
};

})();
