/**
 * @fileoverview Combat State Machine.
 * Orchestrates the battle flow: player puzzle turn, match resolution,
 * damage calculation with elemental modifiers, enemy turn, victory/defeat.
 */
'use strict';

window.Game = window.Game || {};
window.Game.Combat = window.Game.Combat || {};

(function() {
    /** Combat states */
    var STATE = {
        IDLE: 'IDLE',
        PLAYER_TURN: 'PLAYER_TURN',
        RESOLVING: 'RESOLVING',
        ENEMY_TURN: 'ENEMY_TURN',
        VICTORY: 'VICTORY',
        DEFEAT: 'DEFEAT'
    };

    /** Elemental advantage wheel */
    var ELEMENT_ADVANTAGE = {
        fire: { strong: 'earth', weak: 'water' },
        water: { strong: 'fire', weak: 'lightning' },
        earth: { strong: 'lightning', weak: 'fire' },
        lightning: { strong: 'water', weak: 'earth' },
        light: { strong: 'dark', weak: 'dark' },
        dark: { strong: 'light', weak: 'light' }
    };

    /** Combat state */
    var state = STATE.IDLE;
    var player = null;
    var enemies = [];
    var currentEnemyIndex = 0;
    var turnCount = 0;
    var rewards = null;
    var combatLog = [];
    var animTimer = 0;
    var enemyActionDelay = 0.8;
    var enemyActionTimer = 0;
    var onVictoryCallback = null;
    var onDefeatCallback = null;
    var damageQueue = [];
    var isBossFight = false;

    /**
     * Initialize a combat encounter.
     * @param {Object} playerData - Player stats {hp, maxHp, mp, maxMp, atk, def, element, critRate}
     * @param {Array} enemyList - Array of enemy objects
     * @param {Object} [options] - Options {isBoss: boolean}
     */
    function startCombat(playerData, enemyList, options) {
        options = options || {};
        player = {
            hp: playerData.hp || playerData.maxHp,
            maxHp: playerData.maxHp || 100,
            mp: playerData.mp || 0,
            maxMp: playerData.maxMp || 100,
            atk: playerData.atk || 10,
            def: playerData.def || 5,
            element: playerData.element || 'fire',
            critRate: playerData.critRate || 0.05,
            buffs: [],
            debuffs: []
        };

        enemies = [];
        for (var i = 0; i < enemyList.length; i++) {
            var e = enemyList[i];
            enemies.push({
                id: e.id || i,
                name: e.name || 'Enemy',
                hp: e.hp || e.baseHP || 50,
                maxHp: e.hp || e.baseHP || 50,
                atk: e.atk || e.baseATK || 8,
                def: e.def || e.baseDEF || 3,
                element: e.element || 'fire',
                speed: e.speed || 1,
                patterns: e.patterns || [{ type: 'basic_attack', weight: 1 }],
                intent: null,
                intentIcon: null,
                alive: true,
                flashTimer: 0,
                shakeX: 0,
                drops: e.drops || [],
                spriteData: e.spriteData || { color: '#ff4444', shape: 'circle' },
                isBoss: e.isBoss || false,
                phases: e.phases || null,
                currentPhase: 0,
                buffs: [],
                debuffs: []
            });
        }

        isBossFight = options.isBoss || false;
        turnCount = 0;
        rewards = { xp: 0, gold: 0, items: [] };
        combatLog = [];
        damageQueue = [];
        currentEnemyIndex = 0;
        state = STATE.PLAYER_TURN;

        // Select initial enemy intents
        for (var j = 0; j < enemies.length; j++) {
            selectEnemyIntent(enemies[j]);
        }

        // Initialize puzzle
        Game.Puzzle.init();
        Game.Puzzle.setOnMatch(onPlayerMatch);
        Game.Puzzle.setOnComboEnd(onComboEnd);
        Game.Puzzle.setInputEnabled(true);

        if (isBossFight) {
            Game.Engine.Audio.playBossSting();
        }

        log('戦闘開始！');
    }

    /**
     * Called when player makes matches on the puzzle grid.
     * @param {number} gemsMatched - Number of gems cleared
     * @param {number} comboCount - Current combo number
     * @param {Array} matches - Match data
     */
    function onPlayerMatch(gemsMatched, comboCount, matches) {
        // Calculate damage per element matched
        var elementDamage = {};
        for (var i = 0; i < matches.length; i++) {
            var match = matches[i];
            for (var j = 0; j < match.gems.length; j++) {
                var gemType = match.gems[j].type.name;
                if (!elementDamage[gemType]) {
                    elementDamage[gemType] = 0;
                }
                elementDamage[gemType]++;
            }
        }

        // Generate MP
        var mpGain = gemsMatched + (comboCount > 1 ? comboCount : 0);
        player.mp = Math.min(player.maxMp, player.mp + mpGain);
    }

    /**
     * Called when combo chain ends - apply all accumulated damage.
     * @param {number} totalCombos
     * @param {number} totalGemsMatched
     */
    function onComboEnd(totalCombos, totalGemsMatched) {
        if (state !== STATE.PLAYER_TURN) return;
        state = STATE.RESOLVING;

        // Calculate total damage
        var comboMultiplier = 1.0 + (totalCombos - 1) * 0.5;
        var baseDamage = totalGemsMatched * player.atk;
        var isCrit = Math.random() < player.critRate;
        var critMultiplier = isCrit ? 2.0 : 1.0;

        // Apply damage to first alive enemy (simple targeting)
        var target = getFirstAliveEnemy();
        if (target) {
            var elemMod = getElementalModifier(player.element, target.element);
            var totalDamage = Math.floor(baseDamage * comboMultiplier * elemMod * critMultiplier);
            totalDamage = Math.max(1, totalDamage - target.def);

            applyDamageToEnemy(target, totalDamage, isCrit);

            if (elemMod > 1) {
                log('効果抜群！ x' + elemMod.toFixed(1));
            } else if (elemMod < 1) {
                log('効果いまひとつ... x' + elemMod.toFixed(1));
            }
            if (isCrit) {
                log('クリティカルヒット！');
            }
            if (totalCombos > 1) {
                log(totalCombos + 'コンボ！ x' + comboMultiplier.toFixed(1));
            }
        }

        // Check for victory
        if (areAllEnemiesDead()) {
            onVictory();
        } else {
            // Transition to enemy turn after brief delay
            enemyActionTimer = enemyActionDelay;
            currentEnemyIndex = 0;
        }
    }

    /**
     * Calculate elemental damage modifier.
     * @param {string} attackerElement
     * @param {string} defenderElement
     * @returns {number} Modifier (2.0, 0.5, or 1.0)
     */
    function getElementalModifier(attackerElement, defenderElement) {
        var adv = ELEMENT_ADVANTAGE[attackerElement];
        if (!adv) return 1.0;
        if (adv.strong === defenderElement) return 2.0;
        if (adv.weak === defenderElement) return 0.5;
        return 1.0;
    }

    /**
     * Apply damage to an enemy.
     * @param {Object} enemy
     * @param {number} damage
     * @param {boolean} [critical=false]
     */
    function applyDamageToEnemy(enemy, damage, critical) {
        enemy.hp -= damage;
        enemy.flashTimer = 0.2;
        enemy.shakeX = 8;

        // Show damage number
        Game.Engine.Particles.emitDamageNumber(0, 0, damage, critical ? '#ffff00' : '#ff4444', critical);
        Game.Engine.Audio.playAttack();

        if (enemy.hp <= 0) {
            enemy.hp = 0;
            enemy.alive = false;
            log(enemy.name + 'を倒した！');

            // Calculate rewards
            var baseXP = Math.floor(enemy.maxHp * 1.5);
            var baseGold = Math.floor(enemy.maxHp * 0.8);
            rewards.xp += baseXP;
            rewards.gold += baseGold;

            // Loot rolls
            if (enemy.drops && enemy.drops.length > 0) {
                for (var i = 0; i < enemy.drops.length; i++) {
                    if (Math.random() < enemy.drops[i].rate) {
                        rewards.items.push(enemy.drops[i].itemId);
                    }
                }
            }

            // Death effects
            Game.Engine.Particles.burst(0, 0, 12, {
                color: enemy.spriteData.color || '#ff4444',
                minSpeed: 80,
                maxSpeed: 200,
                minLife: 0.4,
                maxLife: 1.0,
                minSize: 3,
                maxSize: 8,
                gravity: 150,
                friction: 0.96
            });

            // Check boss phase transitions
            if (enemy.isBoss && enemy.phases && enemy.hp > 0) {
                checkBossPhase(enemy);
            }
        }
    }

    /**
     * Apply damage to the player.
     * @param {number} damage
     * @param {string} [element] - Damage element
     */
    function applyDamageToPlayer(damage, element) {
        var defReduction = Math.floor(player.def * 0.5);
        var finalDamage = Math.max(1, damage - defReduction);

        // Check for elemental weakness
        if (element) {
            var elemMod = getElementalModifier(element, player.element);
            finalDamage = Math.floor(finalDamage * elemMod);
        }

        // Check for DEF debuff
        for (var i = 0; i < player.debuffs.length; i++) {
            if (player.debuffs[i].type === 'def_down') {
                finalDamage = Math.floor(finalDamage * 1.3);
            }
        }

        player.hp -= finalDamage;
        Game.Engine.Renderer.startShake(5, 0.2);
        Game.Engine.Renderer.startFlash('#ff0000', 0.2, 0.3);
        Game.Engine.Particles.emitDamageNumber(0, 0, finalDamage, '#ff2222', false);

        if (player.hp <= 0) {
            player.hp = 0;
            onDefeat();
        }
    }

    /**
     * Select next action intent for an enemy.
     * @param {Object} enemy
     */
    function selectEnemyIntent(enemy) {
        if (!enemy.alive) return;
        var patterns = enemy.patterns;
        if (!patterns || patterns.length === 0) {
            enemy.intent = { type: 'basic_attack' };
            enemy.intentIcon = 'sword';
            return;
        }

        // Weighted random selection
        var totalWeight = 0;
        for (var i = 0; i < patterns.length; i++) {
            totalWeight += (patterns[i].weight || 1);
        }
        var roll = Math.random() * totalWeight;
        var cumulative = 0;
        var selected = patterns[0];
        for (var j = 0; j < patterns.length; j++) {
            cumulative += (patterns[j].weight || 1);
            if (roll <= cumulative) {
                selected = patterns[j];
                break;
            }
        }

        enemy.intent = selected;
        enemy.intentIcon = getIntentIcon(selected.type);
    }

    /**
     * Get icon identifier for an intent type.
     * @param {string} intentType
     * @returns {string}
     */
    function getIntentIcon(intentType) {
        switch (intentType) {
            case 'basic_attack': return 'sword';
            case 'heavy_attack': return 'heavy';
            case 'elemental_attack': return 'element';
            case 'buff_self': return 'buff';
            case 'debuff_player': return 'debuff';
            case 'heal_self': return 'heal';
            default: return 'sword';
        }
    }

    /**
     * Execute an enemy's intended action.
     * @param {Object} enemy
     */
    function executeEnemyAction(enemy) {
        if (!enemy.alive || !enemy.intent) return;

        var action = enemy.intent;
        var damage;

        // Check for ATK buffs
        var atkMod = 1.0;
        for (var i = 0; i < enemy.buffs.length; i++) {
            if (enemy.buffs[i].type === 'atk_up') atkMod += 0.5;
        }

        switch (action.type) {
            case 'basic_attack':
                damage = Math.floor(enemy.atk * atkMod);
                applyDamageToPlayer(damage, enemy.element);
                log(enemy.name + 'の攻撃！ ' + damage + 'ダメージ');
                break;

            case 'heavy_attack':
                damage = Math.floor(enemy.atk * 2.0 * atkMod);
                applyDamageToPlayer(damage, enemy.element);
                log(enemy.name + 'の強攻撃！ ' + damage + 'ダメージ');
                Game.Engine.Renderer.startShake(8, 0.3);
                break;

            case 'elemental_attack':
                damage = Math.floor(enemy.atk * 1.5 * atkMod);
                applyDamageToPlayer(damage, enemy.element);
                log(enemy.name + 'の属性攻撃！ ' + damage + 'ダメージ');
                break;

            case 'buff_self':
                enemy.buffs.push({ type: 'atk_up', turns: 3 });
                log(enemy.name + 'は力を溜めた！ 攻撃力UP');
                Game.Engine.Particles.emitSparkles(0, 0, 6, '#ff8800');
                break;

            case 'debuff_player':
                player.debuffs.push({ type: 'def_down', turns: 2 });
                log(enemy.name + 'の弱体化！ 防御力DOWN');
                Game.Engine.Particles.emitImpact(0, 0, '#aa00aa');
                break;

            case 'heal_self':
                var healAmount = Math.floor(enemy.maxHp * 0.2);
                enemy.hp = Math.min(enemy.maxHp, enemy.hp + healAmount);
                log(enemy.name + 'は回復した！ +' + healAmount + 'HP');
                Game.Engine.Particles.emitHeal(0, 0, 4);
                break;

            default:
                damage = Math.floor(enemy.atk * atkMod);
                applyDamageToPlayer(damage, enemy.element);
                break;
        }

        // Select next intent
        selectEnemyIntent(enemy);
    }

    /**
     * Check and handle boss phase transitions.
     * @param {Object} boss
     */
    function checkBossPhase(boss) {
        if (!boss.phases) return;
        var hpPercent = boss.hp / boss.maxHp;
        var newPhase = 0;
        if (hpPercent <= 0.25) newPhase = 3;
        else if (hpPercent <= 0.5) newPhase = 2;
        else if (hpPercent <= 0.75) newPhase = 1;

        if (newPhase > boss.currentPhase) {
            boss.currentPhase = newPhase;
            if (boss.phases[newPhase]) {
                boss.patterns = boss.phases[newPhase].patterns || boss.patterns;
                log(boss.name + ' - フェーズ' + (newPhase + 1) + '！');
                Game.Engine.Renderer.startShake(10, 0.5);
                Game.Engine.Renderer.startFlash('#ff4400', 0.3, 0.5);
            }
        }
    }

    /**
     * Update combat state.
     * @param {number} dt - Delta time
     */
    function update(dt) {
        if (state === STATE.IDLE) return;

        // Update puzzle
        if (state === STATE.PLAYER_TURN || state === STATE.RESOLVING) {
            Game.Puzzle.update(dt);
        }

        // Handle enemy turn timing
        if (state === STATE.RESOLVING && !Game.Puzzle.isAnimating()) {
            if (areAllEnemiesDead()) {
                onVictory();
                return;
            }
            state = STATE.ENEMY_TURN;
            currentEnemyIndex = 0;
            enemyActionTimer = enemyActionDelay;
        }

        if (state === STATE.ENEMY_TURN) {
            enemyActionTimer -= dt;
            if (enemyActionTimer <= 0) {
                // Execute next enemy action
                while (currentEnemyIndex < enemies.length && !enemies[currentEnemyIndex].alive) {
                    currentEnemyIndex++;
                }
                if (currentEnemyIndex < enemies.length) {
                    executeEnemyAction(enemies[currentEnemyIndex]);
                    currentEnemyIndex++;
                    enemyActionTimer = enemyActionDelay;
                } else {
                    // All enemies acted, back to player turn
                    endEnemyTurn();
                }
            }
        }

        // Update enemy flash/shake
        for (var i = 0; i < enemies.length; i++) {
            var e = enemies[i];
            if (e.flashTimer > 0) e.flashTimer -= dt;
            if (e.shakeX > 0) e.shakeX *= 0.85;
            if (e.shakeX < 0.5) e.shakeX = 0;
        }

        // Update buff/debuff timers at turn transitions
    }

    /**
     * End enemy turn, tick buffs/debuffs, start player turn.
     */
    function endEnemyTurn() {
        turnCount++;

        // Tick player debuffs
        for (var i = player.debuffs.length - 1; i >= 0; i--) {
            player.debuffs[i].turns--;
            if (player.debuffs[i].turns <= 0) {
                player.debuffs.splice(i, 1);
            }
        }

        // Tick enemy buffs
        for (var j = 0; j < enemies.length; j++) {
            if (!enemies[j].alive) continue;
            for (var k = enemies[j].buffs.length - 1; k >= 0; k--) {
                enemies[j].buffs[k].turns--;
                if (enemies[j].buffs[k].turns <= 0) {
                    enemies[j].buffs.splice(k, 1);
                }
            }
        }

        state = STATE.PLAYER_TURN;
        Game.Puzzle.setInputEnabled(true);
    }

    /**
     * Handle victory condition.
     */
    function onVictory() {
        state = STATE.VICTORY;
        Game.Puzzle.setInputEnabled(false);
        log('勝利！');
        Game.Engine.Particles.emitSparkles(0, 0, 20, '#ffdd44');

        if (isBossFight) {
            Game.Engine.Audio.playRareDrop();
        } else {
            Game.Engine.Audio.playLevelUp();
        }

        if (onVictoryCallback) {
            onVictoryCallback(rewards);
        }
    }

    /**
     * Handle defeat condition.
     */
    function onDefeat() {
        state = STATE.DEFEAT;
        Game.Puzzle.setInputEnabled(false);
        log('敗北...');

        // Partial gold on defeat
        rewards.gold = Math.floor(rewards.gold * 0.3);
        rewards.xp = 0;
        rewards.items = [];

        if (onDefeatCallback) {
            onDefeatCallback(rewards);
        }
    }

    /**
     * Render combat UI elements.
     */
    function render() {
        if (state === STATE.IDLE) return;

        var Renderer = Game.Engine.Renderer;
        var size = Renderer.getSize();

        // Render puzzle grid
        Game.Puzzle.render();

        // Render enemy area
        renderEnemies(Renderer, size);

        // Render player HP/MP bars
        renderPlayerBars(Renderer, size);

        // Render combo display
        var combo = Game.Puzzle.getComboCount();
        if (combo > 1 && state === STATE.PLAYER_TURN) {
            Renderer.drawText(combo + 'コンボ！', size.width / 2, gridY() - 20, {
                color: '#ffdd44',
                font: 'bold 18px sans-serif',
                outline: '#000000',
                outlineWidth: 2
            });
        }

        // Render state indicators
        if (state === STATE.ENEMY_TURN) {
            Renderer.drawText('敵のターン', size.width / 2, size.height * 0.5, {
                color: '#ff4444',
                font: 'bold 16px sans-serif',
                outline: '#000000',
                outlineWidth: 2
            });
        } else if (state === STATE.VICTORY) {
            renderVictoryScreen(Renderer, size);
        } else if (state === STATE.DEFEAT) {
            renderDefeatScreen(Renderer, size);
        }
    }

    /**
     * Render enemies in the combat area.
     */
    function renderEnemies(Renderer, size) {
        var spacing = size.width / (enemies.length + 1);
        var enemyY = size.height * 0.18;

        for (var i = 0; i < enemies.length; i++) {
            var enemy = enemies[i];
            if (!enemy.alive) continue;

            var ex = spacing * (i + 1) + (enemy.shakeX * (Math.random() > 0.5 ? 1 : -1));
            var ey = enemyY;

            // Draw enemy sprite
            var alpha = enemy.flashTimer > 0 ? 0.5 + Math.sin(enemy.flashTimer * 30) * 0.5 : 1.0;
            Renderer.setAlpha(alpha);
            Renderer.drawRoundedRect(
                ex - 25, ey - 25, 50, 50, 8,
                enemy.spriteData.color || '#ff4444',
                '#ffffff'
            );
            Renderer.resetAlpha();

            // Draw enemy HP bar
            var hpRatio = enemy.hp / enemy.maxHp;
            Renderer.drawBar(ex - 25, ey + 30, 50, 6, hpRatio, '#ff4444', '#333333', '#555555');

            // Draw enemy name
            Renderer.drawText(enemy.name, ex, ey + 45, {
                color: '#ffffff',
                font: '11px sans-serif',
                outline: '#000000',
                outlineWidth: 1
            });

            // Draw intent icon
            if (enemy.intent && state === STATE.PLAYER_TURN) {
                var intentColor = '#ffffff';
                var intentText = '?';
                switch (enemy.intentIcon) {
                    case 'sword': intentText = '⚔'; intentColor = '#ff4444'; break;
                    case 'heavy': intentText = '💥'; intentColor = '#ff8800'; break;
                    case 'element': intentText = '✦'; intentColor = '#44aaff'; break;
                    case 'buff': intentText = '↑'; intentColor = '#44ff44'; break;
                    case 'debuff': intentText = '↓'; intentColor = '#aa44ff'; break;
                    case 'heal': intentText = '♥'; intentColor = '#44ff88'; break;
                }
                Renderer.drawText(intentText, ex, ey - 38, {
                    color: intentColor,
                    font: '16px sans-serif',
                    outline: '#000000',
                    outlineWidth: 2
                });
            }
        }
    }

    /**
     * Render player HP and MP bars.
     */
    function renderPlayerBars(Renderer, size) {
        var barX = 20;
        var barY = size.height - 50;
        var barW = size.width - 40;
        var barH = 14;

        // HP bar
        Renderer.drawBar(barX, barY, barW, barH, player.hp / player.maxHp, '#44cc44', '#222222', '#444444');
        Renderer.drawText('HP ' + player.hp + '/' + player.maxHp, barX + barW / 2, barY + barH / 2, {
            color: '#ffffff',
            font: '10px sans-serif',
            outline: '#000000',
            outlineWidth: 1
        });

        // MP bar
        Renderer.drawBar(barX, barY + barH + 4, barW, barH - 4, player.mp / player.maxMp, '#4488ff', '#222222', '#444444');
        Renderer.drawText('MP ' + player.mp + '/' + player.maxMp, barX + barW / 2, barY + barH + 4 + (barH - 4) / 2, {
            color: '#ffffff',
            font: '9px sans-serif',
            outline: '#000000',
            outlineWidth: 1
        });
    }

    /**
     * Render victory screen.
     */
    function renderVictoryScreen(Renderer, size) {
        Renderer.drawRoundedRect(size.width * 0.1, size.height * 0.3, size.width * 0.8, size.height * 0.35, 12, 'rgba(0,0,0,0.85)', '#ffdd44');
        Renderer.drawText('勝利！', size.width / 2, size.height * 0.38, {
            color: '#ffdd44', font: 'bold 28px sans-serif', outline: '#000000', outlineWidth: 3
        });
        Renderer.drawText('経験値: ' + rewards.xp, size.width / 2, size.height * 0.46, {
            color: '#aaffaa', font: '16px sans-serif'
        });
        Renderer.drawText('ゴールド: ' + rewards.gold, size.width / 2, size.height * 0.52, {
            color: '#ffdd88', font: '16px sans-serif'
        });
        if (rewards.items.length > 0) {
            Renderer.drawText('アイテム獲得: ' + rewards.items.length + '個', size.width / 2, size.height * 0.58, {
                color: '#88ddff', font: '14px sans-serif'
            });
        }
    }

    /**
     * Render defeat screen.
     */
    function renderDefeatScreen(Renderer, size) {
        Renderer.drawRoundedRect(size.width * 0.1, size.height * 0.3, size.width * 0.8, size.height * 0.3, 12, 'rgba(0,0,0,0.85)', '#ff4444');
        Renderer.drawText('敗北...', size.width / 2, size.height * 0.4, {
            color: '#ff4444', font: 'bold 28px sans-serif', outline: '#000000', outlineWidth: 3
        });
        Renderer.drawText('ダンジョンから帰還', size.width / 2, size.height * 0.5, {
            color: '#aaaaaa', font: '16px sans-serif'
        });
    }

    // ========================================
    // Utility Functions
    // ========================================

    function getFirstAliveEnemy() {
        for (var i = 0; i < enemies.length; i++) {
            if (enemies[i].alive) return enemies[i];
        }
        return null;
    }

    function areAllEnemiesDead() {
        for (var i = 0; i < enemies.length; i++) {
            if (enemies[i].alive) return false;
        }
        return true;
    }

    function gridY() {
        var info = Game.Puzzle.getGridInfo();
        return info.y;
    }

    function log(message) {
        combatLog.push({ text: message, time: Date.now() });
        if (combatLog.length > 20) combatLog.shift();
    }

    /**
     * Get current combat state.
     * @returns {string}
     */
    function getState() {
        return state;
    }

    /**
     * Get player data.
     * @returns {Object}
     */
    function getPlayer() {
        return player;
    }

    /**
     * Get enemies array.
     * @returns {Array}
     */
    function getEnemies() {
        return enemies;
    }

    /**
     * Get rewards.
     * @returns {Object}
     */
    function getRewards() {
        return rewards;
    }

    /**
     * Get combat log.
     * @returns {Array}
     */
    function getLog() {
        return combatLog;
    }

    /**
     * Set victory callback.
     * @param {function} cb
     */
    function setOnVictory(cb) {
        onVictoryCallback = cb;
    }

    /**
     * Set defeat callback.
     * @param {function} cb
     */
    function setOnDefeat(cb) {
        onDefeatCallback = cb;
    }

    /**
     * End combat and cleanup.
     */
    function endCombat() {
        state = STATE.IDLE;
        Game.Puzzle.setInputEnabled(false);
        enemies = [];
        player = null;
    }

    // Export to namespace
    window.Game.Combat = {
        STATE: STATE,
        startCombat: startCombat,
        update: update,
        render: render,
        getState: getState,
        getPlayer: getPlayer,
        getEnemies: getEnemies,
        getRewards: getRewards,
        getLog: getLog,
        setOnVictory: setOnVictory,
        setOnDefeat: setOnDefeat,
        endCombat: endCombat,
        getElementalModifier: getElementalModifier,
        ELEMENT_ADVANTAGE: ELEMENT_ADVANTAGE
    };
})();
