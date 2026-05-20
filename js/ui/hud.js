/**
 * @fileoverview Heads-up display for Infinity Dungeon.
 * Shows player status, combat info, combo counter, damage numbers.
 */
'use strict';

window.Game = window.Game || {};
window.Game.UI = window.Game.UI || {};

(function() {

    var damageNumbers = [];
    var comboState = {
        count: 0,
        displayCount: 0,
        scale: 1,
        alpha: 1,
        timer: 0,
        maxTimer: 2.0
    };
    var effectivenessPopup = {
        text: '',
        alpha: 0,
        y: 0,
        timer: 0
    };
    var turnIndicator = {
        text: '',
        alpha: 0,
        timer: 0
    };

    function HUD() {
        this._visible = false;
        this._mode = 'dungeon';
        this._playerData = null;
        this._enemyData = null;
        this._floorNumber = 1;
        this._gold = 0;
        this._roomInfo = null;
        this._exploredRooms = 0;
        this._totalRooms = 0;
        this._skillButtons = [];
        this._minimapToggle = true;
    }

    HUD.prototype.init = function() {
        this._visible = false;
        this._mode = 'dungeon';
        damageNumbers = [];
        comboState.count = 0;
        comboState.alpha = 0;
    };

    HUD.prototype.show = function(mode) {
        this._visible = true;
        this._mode = mode || 'dungeon';
    };

    HUD.prototype.hide = function() {
        this._visible = false;
    };

    HUD.prototype.setMode = function(mode) {
        this._mode = mode;
    };

    HUD.prototype.setPlayerData = function(data) {
        this._playerData = data;
    };

    HUD.prototype.setEnemyData = function(data) {
        this._enemyData = data;
    };

    HUD.prototype.setFloorInfo = function(floor, gold) {
        this._floorNumber = floor;
        this._gold = gold;
    };

    HUD.prototype.setRoomInfo = function(roomName, explored, total) {
        this._roomInfo = roomName;
        this._exploredRooms = explored;
        this._totalRooms = total;
    };

    HUD.prototype.setSkillButtons = function(skills) {
        this._skillButtons = skills || [];
    };

    HUD.prototype.addDamageNumber = function(amount, x, y, options) {
        options = options || {};
        var color = options.color || '#ffffff';
        var size = Math.min(32, 16 + Math.floor(amount / 20) * 2);

        if (options.element) {
            var elementColors = { fire: '#ff5722', water: '#42a5f5', earth: '#8d6e63', wind: '#66bb6a', light: '#ffee58', dark: '#ab47bc' };
            color = elementColors[options.element] || color;
        }
        if (options.critical) {
            color = '#ffeb3b';
            size = Math.min(36, size + 6);
        }
        if (options.heal) {
            color = '#4caf50';
        }

        damageNumbers.push({
            text: (options.heal ? '+' : '-') + amount,
            x: x + (Math.random() - 0.5) * 20,
            y: y,
            vx: (Math.random() - 0.5) * 30,
            vy: -80 - Math.random() * 40,
            alpha: 1,
            scale: options.critical ? 1.5 : 1.0,
            color: color,
            size: size,
            timer: 0,
            maxTime: 1.2
        });
    };

    HUD.prototype.setCombo = function(count) {
        if (count > comboState.count) {
            comboState.scale = 1.8;
        }
        comboState.count = count;
        comboState.displayCount = count;
        comboState.alpha = 1;
        comboState.timer = 0;
    };

    HUD.prototype.resetCombo = function() {
        comboState.count = 0;
        comboState.timer = comboState.maxTimer;
    };

    HUD.prototype.showEffectiveness = function(type) {
        if (type === 'super') {
            effectivenessPopup.text = '効果抜群!';
            effectivenessPopup.alpha = 1;
        } else if (type === 'resist') {
            effectivenessPopup.text = 'いまひとつ...';
            effectivenessPopup.alpha = 1;
        }
        effectivenessPopup.timer = 0;
        effectivenessPopup.y = 0;
    };

    HUD.prototype.showTurnIndicator = function(text) {
        turnIndicator.text = text;
        turnIndicator.alpha = 1;
        turnIndicator.timer = 0;
    };

    HUD.prototype.update = function(dt) {
        if (!this._visible) return;

        for (var i = damageNumbers.length - 1; i >= 0; i--) {
            var d = damageNumbers[i];
            d.timer += dt;
            d.x += d.vx * dt;
            d.y += d.vy * dt;
            d.vy += 200 * dt;
            d.alpha = Math.max(0, 1 - d.timer / d.maxTime);
            d.scale = Math.max(0.8, d.scale - dt * 2);
            if (d.timer >= d.maxTime) {
                damageNumbers.splice(i, 1);
            }
        }

        if (comboState.count > 0) {
            comboState.timer += dt;
            comboState.scale = Math.max(1.0, comboState.scale - dt * 3);
            if (comboState.timer >= comboState.maxTimer) {
                comboState.alpha = Math.max(0, comboState.alpha - dt * 3);
            }
        }

        if (effectivenessPopup.alpha > 0) {
            effectivenessPopup.timer += dt;
            effectivenessPopup.y -= dt * 20;
            if (effectivenessPopup.timer > 1.5) {
                effectivenessPopup.alpha = Math.max(0, effectivenessPopup.alpha - dt * 3);
            }
        }

        if (turnIndicator.alpha > 0) {
            turnIndicator.timer += dt;
            if (turnIndicator.timer > 1.0) {
                turnIndicator.alpha = Math.max(0, turnIndicator.alpha - dt * 3);
            }
        }
    };

    HUD.prototype.render = function(ctx) {
        if (!this._visible) return;

        var renderer = Game.Engine && Game.Engine.Renderer;
        var w = renderer ? renderer.getWidth() : 360;
        var h = renderer ? renderer.getHeight() : 640;

        this._renderTopBar(ctx, w);

        if (this._mode === 'combat') {
            this._renderCombatHUD(ctx, w, h);
        } else if (this._mode === 'dungeon') {
            this._renderDungeonHUD(ctx, w, h);
        }

        this._renderDamageNumbers(ctx);
        this._renderComboCounter(ctx, w, h);
        this._renderEffectivenessPopup(ctx, w, h);
        this._renderTurnIndicator(ctx, w, h);
    };

    HUD.prototype._renderTopBar = function(ctx, w) {
        ctx.fillStyle = 'rgba(10, 10, 30, 0.8)';
        ctx.fillRect(0, 0, w, 44);

        ctx.font = 'bold 14px sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#ffffff';
        ctx.fillText('B' + this._floorNumber + 'F', 12, 22);

        ctx.fillStyle = '#ffd700';
        ctx.fillText('\u25cf ' + this._gold, 70, 22);

        ctx.font = '12px sans-serif';
        ctx.textAlign = 'right';
        ctx.fillStyle = '#aaaaaa';
        ctx.fillText('\u25a1 MAP', w - 12, 22);
    };

    HUD.prototype._renderCombatHUD = function(ctx, w, h) {
        if (this._playerData) {
            this._renderPlayerBars(ctx, 8, 50, 140);
        }
        if (this._enemyData) {
            this._renderEnemyInfo(ctx, w);
        }
        this._renderSkillButtons(ctx, w, h);
    };

    HUD.prototype._renderDungeonHUD = function(ctx, w, h) {
        if (this._playerData) {
            this._renderPlayerBars(ctx, 8, 50, 140);
        }

        if (this._roomInfo) {
            ctx.font = '13px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillStyle = '#cccccc';
            ctx.fillText(this._roomInfo, w / 2, h - 60);
        }

        if (this._totalRooms > 0) {
            ctx.font = '11px sans-serif';
            ctx.textAlign = 'right';
            ctx.fillStyle = '#999999';
            ctx.fillText('\u90e8\u5c4b ' + this._exploredRooms + '/' + this._totalRooms, w - 12, 60);
        }
    };

    HUD.prototype._renderPlayerBars = function(ctx, x, y, width) {
        var p = this._playerData;
        if (!p) return;

        var hpPercent = p.maxHP > 0 ? p.currentHP / p.maxHP : 0;
        var mpPercent = p.maxMP > 0 ? p.currentMP / p.maxMP : 0;
        var xpPercent = p.xpToNext > 0 ? p.xp / p.xpToNext : 0;

        ctx.fillStyle = 'rgba(10, 10, 30, 0.7)';
        ctx.fillRect(x, y, width, 56);

        ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'left';
        ctx.fillStyle = '#ffffff';
        ctx.fillText('Lv.' + (p.level || 1) + ' ' + (p.className || ''), x + 4, y + 12);

        var barY = y + 18;
        var barW = width - 8;
        var barH = 10;

        var hpColor;
        if (hpPercent > 0.5) hpColor = '#4caf50';
        else if (hpPercent > 0.25) hpColor = '#ff9800';
        else hpColor = '#f44336';

        this._drawBar(ctx, x + 4, barY, barW, barH, hpPercent, hpColor, 'rgba(60,20,20,0.8)');
        ctx.font = '9px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#ffffff';
        ctx.fillText(p.currentHP + '/' + p.maxHP, x + 4 + barW / 2, barY + barH - 1);

        barY += barH + 3;
        this._drawBar(ctx, x + 4, barY, barW, barH, mpPercent, '#2196f3', 'rgba(20,20,60,0.8)');
        ctx.fillText(p.currentMP + '/' + p.maxMP, x + 4 + barW / 2, barY + barH - 1);

        barY += barH + 3;
        this._drawBar(ctx, x + 4, barY, barW, 5, xpPercent, '#9c27b0', 'rgba(30,10,40,0.8)');
    };

    HUD.prototype._drawBar = function(ctx, x, y, w, h, percent, color, bgColor) {
        ctx.fillStyle = bgColor;
        ctx.fillRect(x, y, w, h);
        ctx.fillStyle = color;
        ctx.fillRect(x, y, w * Math.max(0, Math.min(1, percent)), h);
        ctx.strokeStyle = 'rgba(255,255,255,0.2)';
        ctx.lineWidth = 0.5;
        ctx.strokeRect(x, y, w, h);
    };

    HUD.prototype._renderEnemyInfo = function(ctx, w) {
        var e = this._enemyData;
        if (!e) return;

        var barX = w - 160;
        var barY = 52;
        var barW = 148;

        ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'right';
        ctx.fillStyle = '#ff8a80';
        ctx.fillText(e.name, w - 12, barY);

        barY += 4;
        var hpPercent = e.maxHP > 0 ? e.currentHP / e.maxHP : 0;
        this._drawBar(ctx, barX, barY, barW, 8, hpPercent, '#e53935', 'rgba(60,10,10,0.8)');

        ctx.font = '9px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#ffffff';
        ctx.fillText(e.currentHP + '/' + e.maxHP, barX + barW / 2, barY + 7);

        if (e.intent) {
            ctx.font = '11px sans-serif';
            ctx.textAlign = 'right';
            ctx.fillStyle = '#ffcc80';
            var intentLabels = { attack: '\u2694 \u653b\u6483', defend: '\u26e8 \u9632\u5fa1', buff: '\u2b06 \u5f37\u5316', special: '\u26a1 \u7279\u6280' };
            ctx.fillText(intentLabels[e.intent] || '', w - 12, barY + 20);
        }
    };

    HUD.prototype._renderSkillButtons = function(ctx, w, h) {
        if (!this._skillButtons || this._skillButtons.length === 0) return;

        var btnSize = 48;
        var startX = w - (this._skillButtons.length * (btnSize + 8));
        var btnY = h - 80;

        for (var i = 0; i < this._skillButtons.length; i++) {
            var skill = this._skillButtons[i];
            var bx = startX + i * (btnSize + 8);

            ctx.fillStyle = skill.available ? 'rgba(30, 60, 120, 0.9)' : 'rgba(40, 40, 50, 0.9)';
            ctx.strokeStyle = skill.available ? '#64b5f6' : '#555555';
            ctx.lineWidth = 2;
            ctx.fillRect(bx, btnY, btnSize, btnSize);
            ctx.strokeRect(bx, btnY, btnSize, btnSize);

            ctx.font = '10px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillStyle = skill.available ? '#ffffff' : '#888888';
            ctx.fillText(skill.name || '', bx + btnSize / 2, btnY + btnSize / 2 + 4);

            if (skill.cooldown > 0) {
                ctx.fillStyle = 'rgba(0,0,0,0.6)';
                ctx.fillRect(bx, btnY, btnSize, btnSize);
                ctx.font = 'bold 16px sans-serif';
                ctx.fillStyle = '#ffffff';
                ctx.fillText(skill.cooldown, bx + btnSize / 2, btnY + btnSize / 2 + 6);
            }
        }
    };

    HUD.prototype._renderDamageNumbers = function(ctx) {
        for (var i = 0; i < damageNumbers.length; i++) {
            var d = damageNumbers[i];
            ctx.save();
            ctx.globalAlpha = d.alpha;
            ctx.font = 'bold ' + Math.floor(d.size * d.scale) + 'px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillStyle = d.color;
            ctx.strokeStyle = 'rgba(0,0,0,0.7)';
            ctx.lineWidth = 3;
            ctx.strokeText(d.text, d.x, d.y);
            ctx.fillText(d.text, d.x, d.y);
            ctx.restore();
        }
    };

    HUD.prototype._renderComboCounter = function(ctx, w, h) {
        if (comboState.count <= 0 || comboState.alpha <= 0) return;

        ctx.save();
        ctx.globalAlpha = comboState.alpha;

        var cx = w / 2;
        var cy = h * 0.35;
        var fontSize = Math.floor(48 * comboState.scale);

        ctx.font = 'bold ' + fontSize + 'px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#ffeb3b';
        ctx.strokeStyle = 'rgba(0,0,0,0.8)';
        ctx.lineWidth = 4;
        ctx.strokeText(comboState.displayCount, cx, cy);
        ctx.fillText(comboState.displayCount, cx, cy);

        ctx.font = 'bold 16px sans-serif';
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = 'rgba(0,0,0,0.7)';
        ctx.lineWidth = 2;
        var label = 'x' + comboState.displayCount + ' \u30b3\u30f3\u30dc!';
        ctx.strokeText(label, cx, cy + fontSize / 2 + 14);
        ctx.fillText(label, cx, cy + fontSize / 2 + 14);

        ctx.restore();
    };

    HUD.prototype._renderEffectivenessPopup = function(ctx, w, h) {
        if (effectivenessPopup.alpha <= 0) return;

        ctx.save();
        ctx.globalAlpha = effectivenessPopup.alpha;
        ctx.font = 'bold 20px sans-serif';
        ctx.textAlign = 'center';

        var isSuper = effectivenessPopup.text.indexOf('\u62b5\u6297') < 0;
        ctx.fillStyle = isSuper ? '#ff9800' : '#78909c';
        ctx.strokeStyle = 'rgba(0,0,0,0.7)';
        ctx.lineWidth = 3;

        var ey = h * 0.25 + effectivenessPopup.y;
        ctx.strokeText(effectivenessPopup.text, w / 2, ey);
        ctx.fillText(effectivenessPopup.text, w / 2, ey);
        ctx.restore();
    };

    HUD.prototype._renderTurnIndicator = function(ctx, w, h) {
        if (turnIndicator.alpha <= 0) return;

        ctx.save();
        ctx.globalAlpha = turnIndicator.alpha;
        ctx.font = 'bold 16px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#ffffff';
        ctx.fillText(turnIndicator.text, w / 2, h * 0.5);
        ctx.restore();
    };

    HUD.prototype.handleTap = function(x, y) {
        var renderer = Game.Engine && Game.Engine.Renderer;
        var w = renderer ? renderer.getWidth() : 360;

        if (y < 44 && x > w - 60) {
            if (Game.UI.MiniMap) {
                Game.UI.MiniMap.toggle();
            }
            return 'minimap_toggle';
        }

        if (this._mode === 'combat' && this._skillButtons.length > 0) {
            var h = renderer ? renderer.getHeight() : 640;
            var btnSize = 48;
            var startX = w - (this._skillButtons.length * (btnSize + 8));
            var btnY = h - 80;

            for (var i = 0; i < this._skillButtons.length; i++) {
                var bx = startX + i * (btnSize + 8);
                if (x >= bx && x <= bx + btnSize && y >= btnY && y <= btnY + btnSize) {
                    if (this._skillButtons[i].available) {
                        return { action: 'skill', index: i };
                    }
                }
            }
        }

        return null;
    };

    Game.UI.HUD = new HUD();

})();
