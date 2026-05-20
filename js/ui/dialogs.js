/**
 * @fileoverview Dialog/modal system for Infinity Dungeon.
 * Stack-based dialog manager with multiple dialog types.
 */
'use strict';

window.Game = window.Game || {};
window.Game.UI = window.Game.UI || {};

(function() {

var RARITY_COLORS = { common: '#aaaaaa', uncommon: '#4caf50', rare: '#2196f3', epic: '#9c27b0', legendary: '#ff9800' };

function DialogManager() { this._stack = []; this._dimAlpha = 0; }
DialogManager.prototype.init = function() { this._stack = []; this._dimAlpha = 0; };
DialogManager.prototype.push = function(d) { d._openAnim = 0; d._closing = false; this._stack.push(d); };
DialogManager.prototype.pop = function() { if (this._stack.length > 0) this._stack[this._stack.length - 1]._closing = true; };
DialogManager.prototype.clear = function() { this._stack = []; };
DialogManager.prototype.isActive = function() { return this._stack.length > 0; };
DialogManager.prototype.topDialog = function() { return this._stack.length > 0 ? this._stack[this._stack.length - 1] : null; };

DialogManager.prototype.handleTap = function(x, y) {
    if (this._stack.length === 0) return false;
    var top = this._stack[this._stack.length - 1];
    if (top.handleTap) { var r = top.handleTap(x, y); if (r === 'close') this.pop(); return true; }
    if (top.closeOnBackground) this.pop();
    return true;
};

DialogManager.prototype.update = function(dt) {
    var target = this._stack.length > 0 ? 0.6 : 0;
    this._dimAlpha += (target - this._dimAlpha) * Math.min(1, dt * 6);
    for (var i = this._stack.length - 1; i >= 0; i--) {
        var d = this._stack[i];
        if (d._closing) { d._openAnim = Math.max(0, d._openAnim - dt * 5); if (d._openAnim <= 0) { this._stack.splice(i, 1); if (d.onClose) d.onClose(); } }
        else { d._openAnim = Math.min(1, d._openAnim + dt * 5); }
        if (d.update) d.update(dt);
    }
};

DialogManager.prototype.render = function(ctx) {
    if (this._stack.length === 0 && this._dimAlpha <= 0.01) return;
    var renderer = Game.Engine && Game.Engine.Renderer;
    var w = renderer ? renderer.getWidth() : 360;
    var h = renderer ? renderer.getHeight() : 640;
    if (this._dimAlpha > 0) { ctx.fillStyle = 'rgba(0,0,0,' + this._dimAlpha.toFixed(2) + ')'; ctx.fillRect(0, 0, w, h); }
    for (var i = 0; i < this._stack.length; i++) { var d = this._stack[i]; if (d.render) { ctx.save(); ctx.globalAlpha = d._openAnim; d.render(ctx, w, h, d._openAnim); ctx.restore(); } }
};

function drawDialogBox(ctx, x, y, w, h, anim) {
    var scale = 0.8 + 0.2 * anim;
    ctx.save();
    ctx.translate(x + w/2, y + h/2);
    ctx.scale(scale, scale);
    ctx.translate(-(x + w/2), -(y + h/2));
    ctx.fillStyle = 'rgba(20, 20, 50, 0.95)';
    ctx.strokeStyle = 'rgba(100, 120, 180, 0.7)';
    ctx.lineWidth = 2;
    roundRect(ctx, x, y, w, h, 12);
    ctx.fill(); ctx.stroke();
    ctx.restore();
}

function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x+r,y); ctx.lineTo(x+w-r,y);
    ctx.quadraticCurveTo(x+w,y,x+w,y+r); ctx.lineTo(x+w,y+h-r);
    ctx.quadraticCurveTo(x+w,y+h,x+w-r,y+h); ctx.lineTo(x+r,y+h);
    ctx.quadraticCurveTo(x,y+h,x,y+h-r); ctx.lineTo(x,y+r);
    ctx.quadraticCurveTo(x,y,x+r,y); ctx.closePath();
}

function drawButton(ctx, x, y, w, h, text, color) {
    ctx.fillStyle = color || 'rgba(40, 80, 160, 0.9)';
    roundRect(ctx, x, y, w, h, 6);
    ctx.fill();
    ctx.strokeStyle = 'rgba(150, 180, 255, 0.5)';
    ctx.lineWidth = 1; ctx.stroke();
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(text, x + w/2, y + h/2);
}

function isInRect(px, py, rx, ry, rw, rh) { return px >= rx && px <= rx + rw && py >= ry && py <= ry + rh; }

// ConfirmDialog
function ConfirmDialog(title, message, onYes, onNo) {
    this.title = title; this.message = message;
    this.onYes = onYes; this.onNo = onNo;
    this.closeOnBackground = false;
    this._openAnim = 0; this._closing = false;
}
ConfirmDialog.prototype.render = function(ctx, sw, sh, anim) {
    var dw = 280, dh = 180;
    var dx = (sw - dw) / 2, dy = (sh - dh) / 2;
    drawDialogBox(ctx, dx, dy, dw, dh, anim);
    ctx.font = 'bold 16px sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#ffffff';
    ctx.fillText(this.title, sw/2, dy + 36);
    ctx.font = '13px sans-serif'; ctx.fillStyle = '#cccccc';
    ctx.fillText(this.message, sw/2, dy + 70);
    drawButton(ctx, dx + 20, dy + dh - 60, 110, 40, 'はい', 'rgba(40, 120, 80, 0.9)');
    drawButton(ctx, dx + dw - 130, dy + dh - 60, 110, 40, 'いいえ', 'rgba(120, 40, 40, 0.9)');
};
ConfirmDialog.prototype.handleTap = function(x, y) {
    var sw = (Game.Engine && Game.Engine.Renderer) ? Game.Engine.Renderer.getWidth() : 360;
    var sh = (Game.Engine && Game.Engine.Renderer) ? Game.Engine.Renderer.getHeight() : 640;
    var dw = 280, dh = 180, dx = (sw-dw)/2, dy = (sh-dh)/2;
    if (isInRect(x, y, dx+20, dy+dh-60, 110, 40)) { if (this.onYes) this.onYes(); return 'close'; }
    if (isInRect(x, y, dx+dw-130, dy+dh-60, 110, 40)) { if (this.onNo) this.onNo(); return 'close'; }
    return null;
};

// AlertDialog
function AlertDialog(title, message, onOk) {
    this.title = title; this.message = message; this.onOk = onOk;
    this.closeOnBackground = true;
    this._openAnim = 0; this._closing = false;
}
AlertDialog.prototype.render = function(ctx, sw, sh, anim) {
    var dw = 260, dh = 150;
    var dx = (sw - dw) / 2, dy = (sh - dh) / 2;
    drawDialogBox(ctx, dx, dy, dw, dh, anim);
    ctx.font = 'bold 16px sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#ffffff';
    ctx.fillText(this.title, sw/2, dy + 36);
    ctx.font = '13px sans-serif'; ctx.fillStyle = '#cccccc';
    ctx.fillText(this.message, sw/2, dy + 68);
    drawButton(ctx, dx + (dw-100)/2, dy + dh - 55, 100, 38, 'OK');
};
AlertDialog.prototype.handleTap = function(x, y) {
    var sw = (Game.Engine && Game.Engine.Renderer) ? Game.Engine.Renderer.getWidth() : 360;
    var sh = (Game.Engine && Game.Engine.Renderer) ? Game.Engine.Renderer.getHeight() : 640;
    var dw = 260, dh = 150, dx = (sw-dw)/2, dy = (sh-dh)/2;
    if (isInRect(x, y, dx+(dw-100)/2, dy+dh-55, 100, 38)) { if (this.onOk) this.onOk(); return 'close'; }
    return null;
};

// LootDialog
function LootDialog(item, onEquip, onDiscard) {
    this.item = item; this.onEquip = onEquip; this.onDiscard = onDiscard;
    this.closeOnBackground = false;
    this._openAnim = 0; this._closing = false;
    this._glowTime = 0;
}
LootDialog.prototype.update = function(dt) { this._glowTime += dt * 3; };
LootDialog.prototype.render = function(ctx, sw, sh, anim) {
    var dw = 300, dh = 260, dx = (sw-dw)/2, dy = (sh-dh)/2;
    var rarityColor = RARITY_COLORS[this.item.rarity] || RARITY_COLORS.common;
    var glowAlpha = 0.3 + Math.sin(this._glowTime) * 0.2;
    ctx.save();
    ctx.shadowColor = rarityColor; ctx.shadowBlur = 20 * glowAlpha;
    drawDialogBox(ctx, dx, dy, dw, dh, anim);
    ctx.restore();
    ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'center';
    ctx.fillStyle = '#ffeb3b'; ctx.fillText('アイテム獲得!', sw/2, dy + 24);
    ctx.font = 'bold 16px sans-serif'; ctx.fillStyle = rarityColor;
    ctx.fillText(this.item.name, sw/2, dy + 50);
    var typeLabels = { weapon: '武器', armor: '防具', accessory: 'アクセサリー', consumable: '消耗品' };
    ctx.font = '12px sans-serif'; ctx.fillStyle = '#aaaaaa';
    ctx.fillText(typeLabels[this.item.type] || this.item.type || '', sw/2, dy + 70);
    if (this.item.stats) {
        var statNames = { ATK: '攻撃力', DEF: '防御力', HP: 'HP', MP: 'MP', SPD: '素早さ' };
        var keys = Object.keys(this.item.stats); var sy = dy + 90;
        ctx.font = '13px sans-serif'; ctx.textAlign = 'left';
        for (var i = 0; i < keys.length; i++) {
            ctx.fillStyle = '#88ff88';
            ctx.fillText((statNames[keys[i]] || keys[i]) + ': +' + this.item.stats[keys[i]], dx + 30, sy + i * 20);
        }
    }
    if (this.item.description) {
        ctx.font = 'italic 11px sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#999999';
        ctx.fillText(this.item.description, sw/2, dy + dh - 80);
    }
    drawButton(ctx, dx + 15, dy + dh - 55, 125, 40, '装備', 'rgba(40, 100, 60, 0.9)');
    drawButton(ctx, dx + dw - 140, dy + dh - 55, 125, 40, '捨てる', 'rgba(100, 40, 40, 0.9)');
};
LootDialog.prototype.handleTap = function(x, y) {
    var sw = (Game.Engine && Game.Engine.Renderer) ? Game.Engine.Renderer.getWidth() : 360;
    var sh = (Game.Engine && Game.Engine.Renderer) ? Game.Engine.Renderer.getHeight() : 640;
    var dw = 300, dh = 260, dx = (sw-dw)/2, dy = (sh-dh)/2;
    if (isInRect(x, y, dx+15, dy+dh-55, 125, 40)) { if (this.onEquip) this.onEquip(this.item); return 'close'; }
    if (isInRect(x, y, dx+dw-140, dy+dh-55, 125, 40)) { if (this.onDiscard) this.onDiscard(this.item); return 'close'; }
    return null;
};

// LevelUpDialog
function LevelUpDialog(character, onConfirm) {
    this.character = character; this.onConfirm = onConfirm;
    this.closeOnBackground = false;
    this._openAnim = 0; this._closing = false;
    this.remaining = character.statPoints || 3;
    this.allocation = { HP: 0, ATK: 0, DEF: 0, SPD: 0, MP: 0 };
}
LevelUpDialog.prototype.render = function(ctx, sw, sh, anim) {
    var dw = 300, dh = 320, dx = (sw-dw)/2, dy = (sh-dh)/2;
    drawDialogBox(ctx, dx, dy, dw, dh, anim);
    ctx.font = 'bold 18px sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#ffeb3b';
    ctx.fillText('レベルアップ!', sw/2, dy + 32);
    ctx.font = '13px sans-serif'; ctx.fillStyle = '#aaaaaa';
    ctx.fillText('残りポイント: ' + this.remaining, sw/2, dy + 55);
    var stats = ['HP', 'ATK', 'DEF', 'SPD', 'MP'];
    var labels = { HP: 'HP', ATK: '攻撃力', DEF: '防御力', SPD: '素早さ', MP: 'MP' };
    var sy = dy + 75;
    for (var i = 0; i < stats.length; i++) {
        var key = stats[i]; var ly = sy + i * 40;
        ctx.font = '13px sans-serif'; ctx.textAlign = 'left'; ctx.fillStyle = '#ffffff';
        ctx.fillText(labels[key], dx + 20, ly + 14);
        ctx.fillStyle = '#88ff88';
        ctx.fillText('+' + this.allocation[key], dx + 120, ly + 14);
        drawButton(ctx, dx + 160, ly, 36, 28, '-', 'rgba(100,40,40,0.9)');
        drawButton(ctx, dx + 210, ly, 36, 28, '+', 'rgba(40,100,60,0.9)');
    }
    drawButton(ctx, dx + (dw-120)/2, dy + dh - 55, 120, 40, '確定');
};
LevelUpDialog.prototype.handleTap = function(x, y) {
    var sw = (Game.Engine && Game.Engine.Renderer) ? Game.Engine.Renderer.getWidth() : 360;
    var sh = (Game.Engine && Game.Engine.Renderer) ? Game.Engine.Renderer.getHeight() : 640;
    var dw = 300, dh = 320, dx = (sw-dw)/2, dy = (sh-dh)/2;
    var stats = ['HP', 'ATK', 'DEF', 'SPD', 'MP'];
    var sy = dy + 75;
    for (var i = 0; i < stats.length; i++) {
        var ly = sy + i * 40; var key = stats[i];
        if (isInRect(x, y, dx+160, ly, 36, 28) && this.allocation[key] > 0) { this.allocation[key]--; this.remaining++; return null; }
        if (isInRect(x, y, dx+210, ly, 36, 28) && this.remaining > 0) { this.allocation[key]++; this.remaining--; return null; }
    }
    if (isInRect(x, y, dx+(dw-120)/2, dy+dh-55, 120, 40) && this.remaining === 0) {
        if (this.onConfirm) this.onConfirm(this.allocation); return 'close';
    }
    return null;
};

// InventoryDialog
function InventoryDialog(items, onUse, onEquip, onDiscard) {
    this.items = items || []; this.onUse = onUse; this.onEquip = onEquip; this.onDiscard = onDiscard;
    this.closeOnBackground = true;
    this._openAnim = 0; this._closing = false;
    this.selectedIndex = -1; this.cols = 4; this.rows = 5; this.slotSize = 52;
}
InventoryDialog.prototype.render = function(ctx, sw, sh, anim) {
    var dw = 320, dh = 400, dx = (sw-dw)/2, dy = (sh-dh)/2;
    drawDialogBox(ctx, dx, dy, dw, dh, anim);
    ctx.font = 'bold 15px sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#ffffff';
    ctx.fillText('インベントリ', sw/2, dy + 28);
    var gridX = dx + (dw - this.cols * this.slotSize) / 2;
    var gridY = dy + 44;
    for (var r = 0; r < this.rows; r++) {
        for (var c2 = 0; c2 < this.cols; c2++) {
            var idx = r * this.cols + c2;
            var sx = gridX + c2 * this.slotSize, sy = gridY + r * this.slotSize;
            ctx.fillStyle = idx === this.selectedIndex ? 'rgba(80,80,160,0.8)' : 'rgba(30,30,50,0.8)';
            ctx.strokeStyle = 'rgba(80,80,120,0.6)'; ctx.lineWidth = 1;
            ctx.fillRect(sx+1, sy+1, this.slotSize-2, this.slotSize-2);
            ctx.strokeRect(sx+1, sy+1, this.slotSize-2, this.slotSize-2);
            if (idx < this.items.length && this.items[idx]) {
                var item = this.items[idx];
                var rc = RARITY_COLORS[item.rarity] || '#aaa';
                ctx.fillStyle = rc; ctx.font = '10px sans-serif'; ctx.textAlign = 'center';
                ctx.fillText(item.name ? item.name.substring(0,3) : '?', sx + this.slotSize/2, sy + this.slotSize/2 + 4);
            }
        }
    }
    if (this.selectedIndex >= 0 && this.selectedIndex < this.items.length && this.items[this.selectedIndex]) {
        var sel = this.items[this.selectedIndex];
        var infoY = gridY + this.rows * this.slotSize + 8;
        ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'left';
        ctx.fillStyle = RARITY_COLORS[sel.rarity] || '#fff';
        ctx.fillText(sel.name, dx + 16, infoY + 14);
        var btnY = infoY + 22;
        drawButton(ctx, dx + 16, btnY, 80, 32, '使う', 'rgba(40,100,60,0.9)');
        drawButton(ctx, dx + 110, btnY, 80, 32, '装備', 'rgba(40,60,120,0.9)');
        drawButton(ctx, dx + 204, btnY, 80, 32, '捨てる', 'rgba(100,40,40,0.9)');
    }
    drawButton(ctx, dx + dw - 70, dy + 8, 55, 28, '閉じる', 'rgba(80,40,40,0.9)');
};
InventoryDialog.prototype.handleTap = function(x, y) {
    var sw = (Game.Engine && Game.Engine.Renderer) ? Game.Engine.Renderer.getWidth() : 360;
    var sh = (Game.Engine && Game.Engine.Renderer) ? Game.Engine.Renderer.getHeight() : 640;
    var dw = 320, dh = 400, dx = (sw-dw)/2, dy = (sh-dh)/2;
    if (isInRect(x, y, dx+dw-70, dy+8, 55, 28)) return 'close';
    var gridX = dx + (dw - this.cols * this.slotSize) / 2;
    var gridY = dy + 44;
    for (var r = 0; r < this.rows; r++) {
        for (var c2 = 0; c2 < this.cols; c2++) {
            var sx = gridX + c2 * this.slotSize, sy = gridY + r * this.slotSize;
            if (isInRect(x, y, sx, sy, this.slotSize, this.slotSize)) { this.selectedIndex = r * this.cols + c2; return null; }
        }
    }
    if (this.selectedIndex >= 0 && this.selectedIndex < this.items.length) {
        var infoY = gridY + this.rows * this.slotSize + 8; var btnY = infoY + 22;
        if (isInRect(x, y, dx+16, btnY, 80, 32)) { if (this.onUse) this.onUse(this.selectedIndex); return null; }
        if (isInRect(x, y, dx+110, btnY, 80, 32)) { if (this.onEquip) this.onEquip(this.selectedIndex); return null; }
        if (isInRect(x, y, dx+204, btnY, 80, 32)) { if (this.onDiscard) this.onDiscard(this.selectedIndex); return null; }
    }
    return null;
};

// EquipmentDialog
function EquipmentDialog(equipment, onChangeSlot) {
    this.equipment = equipment || {}; this.onChangeSlot = onChangeSlot;
    this.closeOnBackground = true;
    this._openAnim = 0; this._closing = false;
    this.slots = ['weapon', 'armor', 'accessory1', 'accessory2'];
    this.slotLabels = { weapon: '武器', armor: '防具', accessory1: '装飾1', accessory2: '装飾2' };
}
EquipmentDialog.prototype.render = function(ctx, sw, sh, anim) {
    var dw = 300, dh = 320, dx = (sw-dw)/2, dy = (sh-dh)/2;
    drawDialogBox(ctx, dx, dy, dw, dh, anim);
    ctx.font = 'bold 15px sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#ffffff';
    ctx.fillText('装備', sw/2, dy + 28);
    // Character silhouette
    ctx.fillStyle = 'rgba(60,60,100,0.5)';
    ctx.fillRect(dx + 110, dy + 50, 80, 120);
    ctx.strokeStyle = '#6688aa'; ctx.lineWidth = 1;
    ctx.strokeRect(dx + 110, dy + 50, 80, 120);
    ctx.font = '24px sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#888';
    ctx.fillText('人', dx + 150, dy + 120);
    // Slot buttons
    var slotPositions = [{ x: dx + 20, y: dy + 60 }, { x: dx + 20, y: dy + 120 }, { x: dx + 210, y: dy + 60 }, { x: dx + 210, y: dy + 120 }];
    for (var i = 0; i < this.slots.length; i++) {
        var sp = slotPositions[i]; var slot = this.slots[i];
        var equipped = this.equipment[slot];
        ctx.fillStyle = equipped ? 'rgba(40,60,100,0.9)' : 'rgba(30,30,50,0.8)';
        ctx.strokeStyle = equipped ? '#4488cc' : '#555';
        ctx.lineWidth = 1;
        ctx.fillRect(sp.x, sp.y, 70, 50); ctx.strokeRect(sp.x, sp.y, 70, 50);
        ctx.font = '10px sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#aaa';
        ctx.fillText(this.slotLabels[slot], sp.x + 35, sp.y + 14);
        if (equipped) {
            ctx.fillStyle = RARITY_COLORS[equipped.rarity] || '#fff';
            ctx.font = '11px sans-serif';
            ctx.fillText(equipped.name ? equipped.name.substring(0,5) : '', sp.x + 35, sp.y + 34);
        } else {
            ctx.fillStyle = '#666'; ctx.font = '11px sans-serif';
            ctx.fillText('空', sp.x + 35, sp.y + 34);
        }
    }
    // Stats summary
    ctx.font = '12px sans-serif'; ctx.textAlign = 'left'; ctx.fillStyle = '#cccccc';
    ctx.fillText('ステータス合計:', dx + 20, dy + dh - 70);
    drawButton(ctx, dx + (dw-80)/2, dy + dh - 50, 80, 34, '閉じる', 'rgba(80,40,40,0.9)');
};
EquipmentDialog.prototype.handleTap = function(x, y) {
    var sw = (Game.Engine && Game.Engine.Renderer) ? Game.Engine.Renderer.getWidth() : 360;
    var sh = (Game.Engine && Game.Engine.Renderer) ? Game.Engine.Renderer.getHeight() : 640;
    var dw = 300, dh = 320, dx = (sw-dw)/2, dy = (sh-dh)/2;
    if (isInRect(x, y, dx+(dw-80)/2, dy+dh-50, 80, 34)) return 'close';
    var slotPositions = [{ x: dx+20, y: dy+60 }, { x: dx+20, y: dy+120 }, { x: dx+210, y: dy+60 }, { x: dx+210, y: dy+120 }];
    for (var i = 0; i < slotPositions.length; i++) {
        if (isInRect(x, y, slotPositions[i].x, slotPositions[i].y, 70, 50)) {
            if (this.onChangeSlot) this.onChangeSlot(this.slots[i]); return null;
        }
    }
    return null;
};

// SkillTreeDialog
function SkillTreeDialog(skillTree, skillPoints, onUnlock) {
    this.skillTree = skillTree || { branches: [] }; this.skillPoints = skillPoints || 0;
    this.onUnlock = onUnlock; this.closeOnBackground = true;
    this._openAnim = 0; this._closing = false;
    this.activeBranch = 0; this._pulseTime = 0;
}
SkillTreeDialog.prototype.update = function(dt) { this._pulseTime += dt * 3; };
SkillTreeDialog.prototype.render = function(ctx, sw, sh, anim) {
    var dw = 320, dh = 420, dx = (sw-dw)/2, dy = (sh-dh)/2;
    drawDialogBox(ctx, dx, dy, dw, dh, anim);
    ctx.font = 'bold 15px sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#ffffff';
    ctx.fillText('スキルツリー', sw/2, dy + 24);
    ctx.font = '12px sans-serif'; ctx.fillStyle = '#ffeb3b';
    ctx.fillText('SP: ' + this.skillPoints, sw/2, dy + 42);
    // Branch tabs
    var branches = this.skillTree.branches || [{name:'攻撃'},{name:'防御'},{name:'特殊'}];
    var tabW = 90;
    for (var b = 0; b < branches.length; b++) {
        var tx = dx + 15 + b * (tabW + 5);
        ctx.fillStyle = b === this.activeBranch ? 'rgba(60,80,140,0.9)' : 'rgba(30,30,50,0.8)';
        ctx.fillRect(tx, dy + 52, tabW, 28);
        ctx.font = '12px sans-serif'; ctx.textAlign = 'center';
        ctx.fillStyle = b === this.activeBranch ? '#ffffff' : '#888888';
        ctx.fillText(branches[b].name || ('枝' + (b+1)), tx + tabW/2, dy + 70);
    }
    // Skill nodes
    var branch = branches[this.activeBranch];
    var nodes = branch ? (branch.nodes || branch.skills || []) : [];
    var nodeY = dy + 95; var nodeSize = 44; var nodeGap = 12;
    for (var n = 0; n < Math.min(5, nodes.length || 5); n++) {
        var node = nodes[n] || { name: 'スキル' + (n+1), unlocked: false, available: n === 0 };
        var ny = nodeY + n * (nodeSize + nodeGap);
        var nx = sw / 2 - nodeSize / 2;
        if (node.unlocked) { ctx.fillStyle = 'rgba(40,100,60,0.9)'; ctx.strokeStyle = '#4caf50'; }
        else if (node.available && this.skillPoints > 0) {
            var pulse = 0.5 + Math.sin(this._pulseTime) * 0.3;
            ctx.fillStyle = 'rgba(60,60,120,' + pulse + ')'; ctx.strokeStyle = '#64b5f6';
        } else { ctx.fillStyle = 'rgba(40,40,50,0.8)'; ctx.strokeStyle = '#555'; }
        ctx.lineWidth = 2; ctx.fillRect(nx, ny, nodeSize, nodeSize); ctx.strokeRect(nx, ny, nodeSize, nodeSize);
        ctx.font = '10px sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = node.unlocked ? '#fff' : '#aaa';
        ctx.fillText(node.name || '', sw/2, ny + nodeSize/2 + 4);
        if (n < 4) { ctx.strokeStyle = '#444'; ctx.lineWidth = 1; ctx.beginPath();
            ctx.moveTo(sw/2, ny + nodeSize); ctx.lineTo(sw/2, ny + nodeSize + nodeGap); ctx.stroke(); }
    }
    drawButton(ctx, dx + dw - 70, dy + 8, 55, 26, '閉じる', 'rgba(80,40,40,0.9)');
};
SkillTreeDialog.prototype.handleTap = function(x, y) {
    var sw = (Game.Engine && Game.Engine.Renderer) ? Game.Engine.Renderer.getWidth() : 360;
    var sh = (Game.Engine && Game.Engine.Renderer) ? Game.Engine.Renderer.getHeight() : 640;
    var dw = 320, dh = 420, dx = (sw-dw)/2, dy = (sh-dh)/2;
    if (isInRect(x, y, dx+dw-70, dy+8, 55, 26)) return 'close';
    var branches = this.skillTree.branches || [{},{},{}];
    var tabW = 90;
    for (var b = 0; b < branches.length; b++) {
        if (isInRect(x, y, dx+15+b*(tabW+5), dy+52, tabW, 28)) { this.activeBranch = b; return null; }
    }
    var nodeY = dy + 95; var nodeSize = 44; var nodeGap = 12;
    var branch = branches[this.activeBranch];
    var nodes = branch ? (branch.nodes || branch.skills || []) : [];
    for (var n = 0; n < Math.min(5, nodes.length || 5); n++) {
        var ny = nodeY + n * (nodeSize + nodeGap); var nx = sw/2 - nodeSize/2;
        if (isInRect(x, y, nx, ny, nodeSize, nodeSize)) {
            var node = nodes[n];
            if (node && !node.unlocked && node.available && this.skillPoints > 0) {
                if (this.onUnlock) this.onUnlock(this.activeBranch, n);
            }
            return null;
        }
    }
    return null;
};

// SettingsDialog
function SettingsDialog(settings, onSave, onDeleteSave) {
    this.settings = Object.assign({ musicVolume: 0.7, sfxVolume: 1.0 }, settings);
    this.onSave = onSave; this.onDeleteSave = onDeleteSave;
    this.closeOnBackground = true;
    this._openAnim = 0; this._closing = false;
}
SettingsDialog.prototype.render = function(ctx, sw, sh, anim) {
    var dw = 280, dh = 280, dx = (sw-dw)/2, dy = (sh-dh)/2;
    drawDialogBox(ctx, dx, dy, dw, dh, anim);
    ctx.font = 'bold 15px sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#ffffff';
    ctx.fillText('設定', sw/2, dy + 28);
    // BGM volume
    ctx.font = '13px sans-serif'; ctx.textAlign = 'left'; ctx.fillStyle = '#cccccc';
    ctx.fillText('BGM音量', dx + 20, dy + 65);
    this._drawSlider(ctx, dx + 20, dy + 75, 240, this.settings.musicVolume);
    // SFX volume
    ctx.fillText('SE音量', dx + 20, dy + 115);
    this._drawSlider(ctx, dx + 20, dy + 125, 240, this.settings.sfxVolume);
    // Delete save
    drawButton(ctx, dx + (dw-200)/2, dy + 170, 200, 36, 'セーブデータ削除', 'rgba(140,30,30,0.9)');
    drawButton(ctx, dx + (dw-100)/2, dy + dh - 50, 100, 34, '閉じる', 'rgba(60,60,80,0.9)');
};
SettingsDialog.prototype._drawSlider = function(ctx, x, y, w, value) {
    ctx.fillStyle = 'rgba(40,40,60,0.8)';
    ctx.fillRect(x, y, w, 16);
    ctx.fillStyle = '#4488cc';
    ctx.fillRect(x, y, w * value, 16);
    ctx.strokeStyle = '#666'; ctx.lineWidth = 1;
    ctx.strokeRect(x, y, w, 16);
    ctx.fillStyle = '#ffffff'; ctx.font = '10px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(Math.round(value * 100) + '%', x + w/2, y + 12);
};
SettingsDialog.prototype.handleTap = function(x, y) {
    var sw = (Game.Engine && Game.Engine.Renderer) ? Game.Engine.Renderer.getWidth() : 360;
    var sh = (Game.Engine && Game.Engine.Renderer) ? Game.Engine.Renderer.getHeight() : 640;
    var dw = 280, dh = 280, dx = (sw-dw)/2, dy = (sh-dh)/2;
    if (isInRect(x, y, dx+(dw-100)/2, dy+dh-50, 100, 34)) { if (this.onSave) this.onSave(this.settings); return 'close'; }
    if (isInRect(x, y, dx+(dw-200)/2, dy+170, 200, 36)) { if (this.onDeleteSave) this.onDeleteSave(); return null; }
    // Slider interaction
    if (isInRect(x, y, dx+20, dy+75, 240, 16)) { this.settings.musicVolume = Math.max(0, Math.min(1, (x - dx - 20) / 240)); return null; }
    if (isInRect(x, y, dx+20, dy+125, 240, 16)) { this.settings.sfxVolume = Math.max(0, Math.min(1, (x - dx - 20) / 240)); return null; }
    return null;
};

// AchievementPopup (auto-dismiss)
function AchievementPopup(achievement) {
    this.achievement = achievement;
    this.closeOnBackground = true;
    this._openAnim = 0; this._closing = false;
    this._timer = 0; this._duration = 3.0;
    this._slideY = -60;
}
AchievementPopup.prototype.update = function(dt) {
    this._timer += dt;
    this._slideY = Math.min(0, this._slideY + dt * 200);
    if (this._timer >= this._duration) { this._closing = true; }
};
AchievementPopup.prototype.render = function(ctx, sw, sh, anim) {
    var dw = 260, dh = 50;
    var dx = (sw - dw) / 2, dy = 20 + this._slideY;
    ctx.fillStyle = 'rgba(30, 50, 80, 0.95)';
    ctx.strokeStyle = '#ffd700'; ctx.lineWidth = 2;
    roundRect(ctx, dx, dy, dw, dh, 8);
    ctx.fill(); ctx.stroke();
    ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'left'; ctx.fillStyle = '#ffd700';
    ctx.fillText('実績解除!', dx + 12, dy + 18);
    ctx.font = '13px sans-serif'; ctx.fillStyle = '#ffffff';
    ctx.fillText(this.achievement.name || '', dx + 12, dy + 38);
    if (this.achievement.reward) {
        ctx.textAlign = 'right'; ctx.fillStyle = '#88ff88'; ctx.font = '11px sans-serif';
        ctx.fillText(this.achievement.reward, dx + dw - 12, dy + 38);
    }
};
AchievementPopup.prototype.handleTap = function() { return 'close'; };

// Export all
Game.UI.Dialogs = new DialogManager();
Game.UI.Dialogs.ConfirmDialog = ConfirmDialog;
Game.UI.Dialogs.AlertDialog = AlertDialog;
Game.UI.Dialogs.LootDialog = LootDialog;
Game.UI.Dialogs.LevelUpDialog = LevelUpDialog;
Game.UI.Dialogs.InventoryDialog = InventoryDialog;
Game.UI.Dialogs.EquipmentDialog = EquipmentDialog;
Game.UI.Dialogs.SkillTreeDialog = SkillTreeDialog;
Game.UI.Dialogs.SettingsDialog = SettingsDialog;
Game.UI.Dialogs.AchievementPopup = AchievementPopup;

})();
