/**
 * @fileoverview Enemy System with AI.
 * Provides the Enemy class with stats, attack patterns, intent display,
 * damage visualization, and death animations.
 */
'use strict';

window.Game = window.Game || {};
window.Game.Enemy = window.Game.Enemy || {};

(function() {
    /**
     * Attack pattern types.
     */
    var PATTERN_TYPES = {
        BASIC_ATTACK: 'basic_attack',
        HEAVY_ATTACK: 'heavy_attack',
        ELEMENTAL_ATTACK: 'elemental_attack',
        BUFF_SELF: 'buff_self',
        DEBUFF_PLAYER: 'debuff_player',
        HEAL_SELF: 'heal_self'
    };

    /**
     * Intent icon mapping for display.
     */
    var INTENT_ICONS = {
        basic_attack: { symbol: '⚔', color: '#ff4444', label: '攻撃' },
        heavy_attack: { symbol: '💥', color: '#ff8800', label: '強攻撃' },
        elemental_attack: { symbol: '✦', color: '#44aaff', label: '属性攻撃' },
        buff_self: { symbol: '↑', color: '#44ff44', label: '強化' },
        debuff_player: { symbol: '↓', color: '#aa44ff', label: '弱体化' },
        heal_self: { symbol: '♥', color: '#44ff88', label: '回復' }
    };

    /**
     * Create an enemy instance from a data definition.
     * @param {Object} data - Enemy data from the database
     * @param {number} [floorLevel=1] - Current dungeon floor for scaling
     * @returns {Object} Enemy instance
     */
    function createEnemy(data, floorLevel) {
        floorLevel = floorLevel || 1;
        var scaleFactor = 1 + (floorLevel - 1) * 0.12;

        return {
            id: data.id,
            name: data.name || '敵',
            hp: Math.floor((data.baseHP || 50) * scaleFactor),
            maxHp: Math.floor((data.baseHP || 50) * scaleFactor),
            atk: Math.floor((data.baseATK || 8) * scaleFactor),
            def: Math.floor((data.baseDEF || 3) * scaleFactor),
            element: data.element || 'fire',
            speed: data.speed || 1.0,
            patterns: data.patterns || [{ type: PATTERN_TYPES.BASIC_ATTACK, weight: 1 }],
            drops: data.drops || [],
            spriteData: data.spriteData || { color: '#ff4444', shape: 'circle', accentColor: '#ffffff' },
            description: data.description || '',
            intent: null,
            intentIcon: null,
            alive: true,
            flashTimer: 0,
            shakeX: 0,
            fadeAlpha: 1.0,
            isBoss: false,
            buffs: [],
            debuffs: [],
            turnCount: 0,
            currentPhase: 0,
            phases: null
        };
    }

    /**
     * Create an encounter group of enemies for a floor.
     * @param {number} floor - Current dungeon floor
     * @param {Array} [forcedEnemies] - Specific enemy data to use
     * @returns {Array} Array of enemy instances
     */
    function createEncounter(floor, forcedEnemies) {
        if (forcedEnemies && forcedEnemies.length > 0) {
            var result = [];
            for (var i = 0; i < forcedEnemies.length; i++) {
                result.push(createEnemy(forcedEnemies[i], floor));
            }
            return result;
        }

        // Get enemy database
        var db = window.Game.Data && window.Game.Data.Enemies ? window.Game.Data.Enemies : null;
        if (!db || !db.enemies) return [createEnemy({}, floor)];

        // Determine theme based on floor
        var theme = getThemeForFloor(floor);
        var eligible = [];
        for (var j = 0; j < db.enemies.length; j++) {
            if (db.enemies[j].theme === theme) {
                eligible.push(db.enemies[j]);
            }
        }
        if (eligible.length === 0) eligible = db.enemies;

        // Random number of enemies (1-3)
        var count = Math.min(3, Math.max(1, Math.floor(Math.random() * 3) + 1));
        // Reduce count for early floors
        if (floor <= 3) count = Math.min(2, count);

        var encounter = [];
        for (var k = 0; k < count; k++) {
            var idx = Math.floor(Math.random() * eligible.length);
            encounter.push(createEnemy(eligible[idx], floor));
        }
        return encounter;
    }

    /**
     * Get dungeon theme for a given floor.
     * @param {number} floor
     * @returns {string}
     */
    function getThemeForFloor(floor) {
        if (floor <= 5) return 'cave';
        if (floor <= 10) return 'forest';
        if (floor <= 15) return 'castle';
        if (floor <= 20) return 'volcano';
        return 'abyss';
    }

    /**
     * Select the next action for an enemy based on weighted patterns.
     * @param {Object} enemy - Enemy instance
     * @returns {Object} Selected pattern
     */
    function selectAction(enemy) {
        var patterns = enemy.patterns;
        if (!patterns || patterns.length === 0) {
            return { type: PATTERN_TYPES.BASIC_ATTACK };
        }

        var totalWeight = 0;
        for (var i = 0; i < patterns.length; i++) {
            totalWeight += (patterns[i].weight || 1);
        }

        var roll = Math.random() * totalWeight;
        var cumulative = 0;
        for (var j = 0; j < patterns.length; j++) {
            cumulative += (patterns[j].weight || 1);
            if (roll <= cumulative) {
                return patterns[j];
            }
        }
        return patterns[0];
    }

    /**
     * Execute enemy action and return damage/effect info.
     * @param {Object} enemy - Enemy instance
     * @param {Object} action - Action to execute
     * @param {Object} playerStats - Current player stats
     * @returns {Object} Result {type, damage, element, message}
     */
    function executeAction(enemy, action, playerStats) {
        var result = {
            type: action.type,
            damage: 0,
            element: enemy.element,
            message: '',
            effect: null
        };

        var atkMod = 1.0;
        for (var i = 0; i < enemy.buffs.length; i++) {
            if (enemy.buffs[i].type === 'atk_up') atkMod += 0.5;
        }

        switch (action.type) {
            case PATTERN_TYPES.BASIC_ATTACK:
                result.damage = Math.floor(enemy.atk * atkMod);
                result.message = enemy.name + 'の攻撃！';
                break;

            case PATTERN_TYPES.HEAVY_ATTACK:
                result.damage = Math.floor(enemy.atk * 2.0 * atkMod);
                result.message = enemy.name + 'の強攻撃！';
                break;

            case PATTERN_TYPES.ELEMENTAL_ATTACK:
                result.damage = Math.floor(enemy.atk * 1.5 * atkMod);
                result.message = enemy.name + 'の属性攻撃！';
                break;

            case PATTERN_TYPES.BUFF_SELF:
                result.damage = 0;
                result.effect = { target: 'self', type: 'atk_up', turns: 3 };
                enemy.buffs.push({ type: 'atk_up', turns: 3 });
                result.message = enemy.name + 'は力を溜めた！';
                break;

            case PATTERN_TYPES.DEBUFF_PLAYER:
                result.damage = 0;
                result.effect = { target: 'player', type: 'def_down', turns: 2 };
                result.message = enemy.name + 'の弱体化！';
                break;

            case PATTERN_TYPES.HEAL_SELF:
                var healAmt = Math.floor(enemy.maxHp * 0.2);
                enemy.hp = Math.min(enemy.maxHp, enemy.hp + healAmt);
                result.damage = -healAmt;
                result.message = enemy.name + 'は回復した！ +' + healAmt;
                break;

            default:
                result.damage = Math.floor(enemy.atk * atkMod);
                result.message = enemy.name + 'の攻撃！';
                break;
        }

        enemy.turnCount++;
        return result;
    }

    /**
     * Apply damage to an enemy with visual effects.
     * @param {Object} enemy
     * @param {number} damage
     * @param {boolean} [critical=false]
     * @returns {boolean} Whether the enemy died
     */
    function takeDamage(enemy, damage, critical) {
        enemy.hp = Math.max(0, enemy.hp - damage);
        enemy.flashTimer = 0.25;
        enemy.shakeX = critical ? 12 : 6;

        if (enemy.hp <= 0) {
            enemy.alive = false;
            return true;
        }
        return false;
    }

    /**
     * Tick buffs and debuffs at end of turn.
     * @param {Object} enemy
     */
    function tickBuffs(enemy) {
        for (var i = enemy.buffs.length - 1; i >= 0; i--) {
            enemy.buffs[i].turns--;
            if (enemy.buffs[i].turns <= 0) {
                enemy.buffs.splice(i, 1);
            }
        }
        for (var j = enemy.debuffs.length - 1; j >= 0; j--) {
            enemy.debuffs[j].turns--;
            if (enemy.debuffs[j].turns <= 0) {
                enemy.debuffs.splice(j, 1);
            }
        }
    }

    /**
     * Render an enemy sprite at a given position.
     * @param {Object} enemy
     * @param {number} x - Screen X
     * @param {number} y - Screen Y
     * @param {number} size - Sprite size
     */
    function renderEnemy(enemy, x, y, size) {
        var Renderer = Game.Engine.Renderer;
        var ctx = Renderer.getContext();
        var spriteData = enemy.spriteData;
        var shape = spriteData.shape || 'circle';
        var color = spriteData.color || '#ff4444';
        var accent = spriteData.accentColor || '#ffffff';

        // Apply flash effect
        var alpha = 1.0;
        if (enemy.flashTimer > 0) {
            alpha = 0.4 + Math.sin(enemy.flashTimer * 40) * 0.4;
        }
        if (!enemy.alive) {
            alpha = enemy.fadeAlpha;
        }

        // Apply shake
        var shakeOffset = 0;
        if (enemy.shakeX > 0.5) {
            shakeOffset = (Math.random() - 0.5) * enemy.shakeX * 2;
        }

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(x + shakeOffset, y);

        var s = size / 2;

        switch (shape) {
            case 'diamond':
                ctx.beginPath();
                ctx.moveTo(0, -s);
                ctx.lineTo(s, 0);
                ctx.lineTo(0, s);
                ctx.lineTo(-s, 0);
                ctx.closePath();
                ctx.fillStyle = color;
                ctx.fill();
                ctx.strokeStyle = accent;
                ctx.lineWidth = 2;
                ctx.stroke();
                break;

            case 'triangle':
                ctx.beginPath();
                ctx.moveTo(0, -s);
                ctx.lineTo(s, s * 0.7);
                ctx.lineTo(-s, s * 0.7);
                ctx.closePath();
                ctx.fillStyle = color;
                ctx.fill();
                ctx.strokeStyle = accent;
                ctx.lineWidth = 2;
                ctx.stroke();
                break;

            case 'hexagon':
                ctx.beginPath();
                for (var i = 0; i < 6; i++) {
                    var angle = (Math.PI / 3) * i - Math.PI / 6;
                    var hx = Math.cos(angle) * s;
                    var hy = Math.sin(angle) * s;
                    if (i === 0) ctx.moveTo(hx, hy);
                    else ctx.lineTo(hx, hy);
                }
                ctx.closePath();
                ctx.fillStyle = color;
                ctx.fill();
                ctx.strokeStyle = accent;
                ctx.lineWidth = 2;
                ctx.stroke();
                break;

            case 'square':
                ctx.fillStyle = color;
                ctx.fillRect(-s, -s, size, size);
                ctx.strokeStyle = accent;
                ctx.lineWidth = 2;
                ctx.strokeRect(-s, -s, size, size);
                break;

            default: // circle
                ctx.beginPath();
                ctx.arc(0, 0, s, 0, Math.PI * 2);
                ctx.fillStyle = color;
                ctx.fill();
                ctx.strokeStyle = accent;
                ctx.lineWidth = 2;
                ctx.stroke();
                // Eyes
                ctx.fillStyle = accent;
                ctx.beginPath();
                ctx.arc(-s * 0.25, -s * 0.15, s * 0.12, 0, Math.PI * 2);
                ctx.arc(s * 0.25, -s * 0.15, s * 0.12, 0, Math.PI * 2);
                ctx.fill();
                break;
        }

        ctx.restore();
    }

    /**
     * Render intent icon above an enemy.
     * @param {Object} enemy
     * @param {number} x - Screen X
     * @param {number} y - Screen Y above enemy
     */
    function renderIntent(enemy, x, y) {
        if (!enemy.intent || !enemy.alive) return;
        var Renderer = Game.Engine.Renderer;
        var icon = INTENT_ICONS[enemy.intent.type] || INTENT_ICONS.basic_attack;

        Renderer.drawText(icon.symbol, x, y, {
            color: icon.color,
            font: '18px sans-serif',
            outline: '#000000',
            outlineWidth: 2
        });
    }

    /**
     * Update enemy animation state.
     * @param {Object} enemy
     * @param {number} dt - Delta time
     */
    function updateEnemy(enemy, dt) {
        if (enemy.flashTimer > 0) {
            enemy.flashTimer -= dt;
        }
        if (enemy.shakeX > 0.5) {
            enemy.shakeX *= 0.88;
        } else {
            enemy.shakeX = 0;
        }
        if (!enemy.alive && enemy.fadeAlpha > 0) {
            enemy.fadeAlpha -= dt * 2;
            if (enemy.fadeAlpha < 0) enemy.fadeAlpha = 0;
        }
    }

    /**
     * Get the display data for enemy HP bar rendering.
     * @param {Object} enemy
     * @returns {Object} {current, max, ratio, color}
     */
    function getHPBarData(enemy) {
        var ratio = enemy.hp / enemy.maxHp;
        var color = '#44cc44';
        if (ratio < 0.3) color = '#ff4444';
        else if (ratio < 0.6) color = '#ffaa44';
        return { current: enemy.hp, max: enemy.maxHp, ratio: ratio, color: color };
    }

    // Export to namespace
    window.Game.Enemy = {
        PATTERN_TYPES: PATTERN_TYPES,
        INTENT_ICONS: INTENT_ICONS,
        createEnemy: createEnemy,
        createEncounter: createEncounter,
        getThemeForFloor: getThemeForFloor,
        selectAction: selectAction,
        executeAction: executeAction,
        takeDamage: takeDamage,
        tickBuffs: tickBuffs,
        renderEnemy: renderEnemy,
        renderIntent: renderIntent,
        updateEnemy: updateEnemy,
        getHPBarData: getHPBarData
    };
})();
