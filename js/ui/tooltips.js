/**
 * @fileoverview Tooltip system for Infinity Dungeon.
 * Shows contextual information on long-press (mobile) or hover (desktop).
 */
'use strict';

window.Game = window.Game || {};
window.Game.UI = window.Game.UI || {};

(function() {

    var RARITY_COLORS = {
        common: '#aaaaaa',
        uncommon: '#4caf50',
        rare: '#2196f3',
        epic: '#9c27b0',
        legendary: '#ff9800'
    };

    var LONG_PRESS_DURATION = 500;

    function TooltipManager() {
        this._active = false;
        this._tooltip = null;
        this._fadeAlpha = 0;
        this._fadeTarget = 0;
        this._position = { x: 0, y: 0 };
        this._content = null;
        this._longPressTimer = null;
        this._pendingTarget = null;
        this._maxWidth = 220;
        this._padding = 12;
        this._lineHeight = 18;
    }

    TooltipManager.prototype.init = function() {
        this._tooltip = null;
        this._active = false;
        this._fadeAlpha = 0;
    };

    TooltipManager.prototype.showItemTooltip = function(item, x, y, equippedItem) {
        var lines = [];
        var titleColor = RARITY_COLORS[item.rarity] || RARITY_COLORS.common;

        lines.push({ text: item.name, color: titleColor, bold: true, size: 16 });
        lines.push({ text: this._getItemTypeLabel(item.type), color: '#888888', size: 12 });
        lines.push({ text: '', size: 6 });

        if (item.stats) {
            var statNames = { ATK: '攻撃力', DEF: '防御力', HP: 'HP', MP: 'MP', SPD: '素早さ', critRate: '会心率', critDmg: '会心ダメージ' };
            var keys = Object.keys(item.stats);
            for (var i = 0; i < keys.length; i++) {
                var key = keys[i];
                var val = item.stats[key];
                var label = statNames[key] || key;
                var comparison = '';
                var compColor = '#ffffff';

                if (equippedItem && equippedItem.stats && equippedItem.stats[key] !== undefined) {
                    var diff = val - equippedItem.stats[key];
                    if (diff > 0) {
                        comparison = ' (+' + diff + ')';
                        compColor = '#4caf50';
                    } else if (diff < 0) {
                        comparison = ' (' + diff + ')';
                        compColor = '#f44336';
                    }
                }
                lines.push({ text: label + ': +' + val + comparison, color: compColor, size: 13 });
            }
        }

        if (item.setBonus) {
            lines.push({ text: '', size: 6 });
            lines.push({ text: 'セットボーナス: ' + item.setBonus, color: '#ffeb3b', size: 12 });
        }

        if (item.description) {
            lines.push({ text: '', size: 6 });
            lines.push({ text: item.description, color: '#999999', size: 11, italic: true });
        }

        this._showTooltip(lines, x, y);
    };

    TooltipManager.prototype.showSkillTooltip = function(skill, x, y) {
        var lines = [];
        lines.push({ text: skill.name, color: '#64b5f6', bold: true, size: 16 });
        lines.push({ text: 'MP消費: ' + skill.mpCost, color: '#90caf9', size: 13 });

        if (skill.cooldown) {
            lines.push({ text: 'クールダウン: ' + skill.cooldown + 'ターン', color: '#aaaaaa', size: 13 });
        }

        lines.push({ text: '', size: 6 });
        lines.push({ text: skill.description, color: '#ffffff', size: 13 });

        if (skill.nextRank) {
            lines.push({ text: '', size: 6 });
            lines.push({ text: '次のランク:', color: '#ffeb3b', size: 12 });
            lines.push({ text: skill.nextRank, color: '#fff9c4', size: 11 });
        }

        this._showTooltip(lines, x, y);
    };

    TooltipManager.prototype.showEnemyTooltip = function(enemy, x, y) {
        var lines = [];
        var elementColors = { fire: '#ff5722', water: '#2196f3', earth: '#795548', wind: '#4caf50', light: '#ffeb3b', dark: '#9c27b0', none: '#ffffff' };
        var elementNames = { fire: '火', water: '水', earth: '地', wind: '風', light: '光', dark: '闇', none: '無' };

        lines.push({ text: enemy.name, color: '#ff8a80', bold: true, size: 16 });
        var elemColor = elementColors[enemy.element] || elementColors.none;
        var elemName = elementNames[enemy.element] || '無';
        lines.push({ text: '属性: ' + elemName, color: elemColor, size: 13 });
        lines.push({ text: '', size: 6 });

        var hpPercent = Math.floor((enemy.currentHP / enemy.maxHP) * 100);
        var hpColor = hpPercent > 50 ? '#4caf50' : hpPercent > 25 ? '#ff9800' : '#f44336';
        lines.push({ text: 'HP: ' + enemy.currentHP + '/' + enemy.maxHP, color: hpColor, size: 13 });

        this._showTooltip(lines, x, y);
    };

    TooltipManager.prototype._showTooltip = function(lines, x, y) {
        this._content = lines;
        this._active = true;
        this._fadeTarget = 1;

        var renderer = Game.Engine && Game.Engine.Renderer;
        var screenW = renderer ? renderer.getWidth() : 360;
        var screenH = renderer ? renderer.getHeight() : 640;

        var tooltipH = this._calculateHeight(lines);
        var tooltipW = this._maxWidth + this._padding * 2;

        var posX = x - tooltipW / 2;
        var posY = y - tooltipH - 16;

        if (posX < 8) posX = 8;
        if (posX + tooltipW > screenW - 8) posX = screenW - 8 - tooltipW;
        if (posY < 8) {
            posY = y + 24;
        }
        if (posY + tooltipH > screenH - 8) {
            posY = screenH - 8 - tooltipH;
        }

        this._position.x = posX;
        this._position.y = posY;
    };

    TooltipManager.prototype._calculateHeight = function(lines) {
        var h = this._padding * 2;
        for (var i = 0; i < lines.length; i++) {
            h += lines[i].size ? lines[i].size + 4 : this._lineHeight;
        }
        return h;
    };

    TooltipManager.prototype._getItemTypeLabel = function(type) {
        var labels = { weapon: '武器', armor: '防具', accessory: 'アクセサリー', consumable: '消耗品', material: '素材' };
        return labels[type] || type || '';
    };

    TooltipManager.prototype.hide = function() {
        this._fadeTarget = 0;
    };

    TooltipManager.prototype.dismiss = function() {
        this._active = false;
        this._fadeAlpha = 0;
        this._fadeTarget = 0;
        this._content = null;
    };

    TooltipManager.prototype.startLongPress = function(target, x, y) {
        var self = this;
        this._pendingTarget = { target: target, x: x, y: y };
        this.cancelLongPress();
        this._longPressTimer = setTimeout(function() {
            if (self._pendingTarget) {
                var t = self._pendingTarget;
                if (t.target.type === 'item') {
                    self.showItemTooltip(t.target.data, t.x, t.y, t.target.equipped);
                } else if (t.target.type === 'skill') {
                    self.showSkillTooltip(t.target.data, t.x, t.y);
                } else if (t.target.type === 'enemy') {
                    self.showEnemyTooltip(t.target.data, t.x, t.y);
                }
            }
        }, LONG_PRESS_DURATION);
    };

    TooltipManager.prototype.cancelLongPress = function() {
        if (this._longPressTimer) {
            clearTimeout(this._longPressTimer);
            this._longPressTimer = null;
        }
        this._pendingTarget = null;
    };

    TooltipManager.prototype.update = function(dt) {
        if (this._fadeTarget > this._fadeAlpha) {
            this._fadeAlpha = Math.min(1, this._fadeAlpha + dt * 6);
        } else if (this._fadeTarget < this._fadeAlpha) {
            this._fadeAlpha = Math.max(0, this._fadeAlpha - dt * 6);
            if (this._fadeAlpha <= 0) {
                this._active = false;
                this._content = null;
            }
        }
    };

    TooltipManager.prototype.render = function(ctx) {
        if (!this._active || !this._content || this._fadeAlpha <= 0) return;

        ctx.save();
        ctx.globalAlpha = this._fadeAlpha;

        var x = this._position.x;
        var y = this._position.y;
        var w = this._maxWidth + this._padding * 2;
        var h = this._calculateHeight(this._content);

        ctx.fillStyle = 'rgba(20, 20, 40, 0.95)';
        ctx.strokeStyle = 'rgba(100, 100, 140, 0.8)';
        ctx.lineWidth = 1;
        this._roundRect(ctx, x, y, w, h, 8);
        ctx.fill();
        ctx.stroke();

        var curY = y + this._padding;
        for (var i = 0; i < this._content.length; i++) {
            var line = this._content[i];
            var fontSize = line.size || 13;
            var fontStyle = '';
            if (line.bold) fontStyle += 'bold ';
            if (line.italic) fontStyle += 'italic ';
            ctx.font = fontStyle + fontSize + 'px sans-serif';
            ctx.fillStyle = line.color || '#ffffff';

            if (line.text) {
                ctx.fillText(line.text, x + this._padding, curY + fontSize);
            }
            curY += fontSize + 4;
        }

        ctx.restore();
    };

    TooltipManager.prototype._roundRect = function(ctx, x, y, w, h, r) {
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.lineTo(x + w - r, y);
        ctx.quadraticCurveTo(x + w, y, x + w, y + r);
        ctx.lineTo(x + w, y + h - r);
        ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
        ctx.lineTo(x + r, y + h);
        ctx.quadraticCurveTo(x, y + h, x, y + h - r);
        ctx.lineTo(x, y + r);
        ctx.quadraticCurveTo(x, y, x + r, y);
        ctx.closePath();
    };

    TooltipManager.prototype.isActive = function() {
        return this._active;
    };

    Game.UI.Tooltips = new TooltipManager();

})();
