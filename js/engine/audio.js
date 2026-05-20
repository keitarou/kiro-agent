/**
 * @fileoverview Web Audio API sound system with procedural sound effects.
 * Generates attack sounds, combo sounds, pickup chimes, boss stings,
 * UI clicks, and ambient loops. Initializes AudioContext on first user gesture.
 */
'use strict';

window.Game = window.Game || {};
window.Game.Engine = window.Game.Engine || {};

(function() {
    var audioCtx = null;
    var masterGain = null;
    var sfxGain = null;
    var musicGain = null;
    var initialized = false;
    var muted = false;

    var settings = {
        masterVolume: 0.7,
        sfxVolume: 0.8,
        musicVolume: 0.5
    };

    // Active sound nodes for cleanup
    var activeSounds = [];
    var ambientSource = null;
    var ambientBuffer = null;

    /**
     * Initialize audio context on user gesture.
     * Must be called from a user interaction event handler.
     * @returns {boolean} Success
     */
    function init() {
        if (initialized) return true;

        try {
            var AudioContext = window.AudioContext || window.webkitAudioContext;
            audioCtx = new AudioContext();

            // Create gain nodes
            masterGain = audioCtx.createGain();
            masterGain.gain.value = settings.masterVolume;
            masterGain.connect(audioCtx.destination);

            sfxGain = audioCtx.createGain();
            sfxGain.gain.value = settings.sfxVolume;
            sfxGain.connect(masterGain);

            musicGain = audioCtx.createGain();
            musicGain.gain.value = settings.musicVolume;
            musicGain.connect(masterGain);

            initialized = true;
            console.info('[Audio] AudioContext initialized (state: ' + audioCtx.state + ')');

            // Resume if suspended
            if (audioCtx.state === 'suspended') {
                audioCtx.resume();
            }

            return true;
        } catch (e) {
            console.warn('[Audio] Failed to initialize:', e.message);
            return false;
        }
    }

    /**
     * Resume audio context (needed after tab becomes visible).
     */
    function resume() {
        if (audioCtx && audioCtx.state === 'suspended') {
            audioCtx.resume();
        }
    }

    /**
     * Check if audio is ready.
     * @returns {boolean}
     */
    function isReady() {
        return initialized && audioCtx && audioCtx.state === 'running';
    }

    // ========================================
    // Volume Controls
    // ========================================

    /**
     * Set master volume.
     * @param {number} volume - 0 to 1
     */
    function setMasterVolume(volume) {
        settings.masterVolume = volume;
        if (masterGain) {
            masterGain.gain.value = muted ? 0 : volume;
        }
    }

    /**
     * Set SFX volume.
     * @param {number} volume - 0 to 1
     */
    function setSfxVolume(volume) {
        settings.sfxVolume = volume;
        if (sfxGain) {
            sfxGain.gain.value = volume;
        }
    }

    /**
     * Set music volume.
     * @param {number} volume - 0 to 1
     */
    function setMusicVolume(volume) {
        settings.musicVolume = volume;
        if (musicGain) {
            musicGain.gain.value = volume;
        }
    }

    /**
     * Toggle mute.
     * @returns {boolean} New muted state
     */
    function toggleMute() {
        muted = !muted;
        if (masterGain) {
            masterGain.gain.value = muted ? 0 : settings.masterVolume;
        }
        return muted;
    }

    /**
     * Set mute state.
     * @param {boolean} value
     */
    function setMuted(value) {
        muted = value;
        if (masterGain) {
            masterGain.gain.value = muted ? 0 : settings.masterVolume;
        }
    }

    /**
     * Get muted state.
     * @returns {boolean}
     */
    function isMuted() {
        return muted;
    }

    // ========================================
    // Procedural Sound Generation
    // ========================================

    /**
     * Play a simple tone.
     * @param {number} frequency - Hz
     * @param {number} duration - Seconds
     * @param {string} [type='sine'] - Oscillator type
     * @param {number} [volume=0.3]
     */
    function playTone(frequency, duration, type, volume) {
        if (!initialized || muted) return;
        volume = volume !== undefined ? volume : 0.3;

        var osc = audioCtx.createOscillator();
        var gain = audioCtx.createGain();

        osc.type = type || 'sine';
        osc.frequency.value = frequency;

        gain.gain.setValueAtTime(volume, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);

        osc.connect(gain);
        gain.connect(sfxGain);

        osc.start(audioCtx.currentTime);
        osc.stop(audioCtx.currentTime + duration);

        osc.onended = function() {
            gain.disconnect();
        };
    }

    /**
     * Play attack/hit sound effect.
     * Short, punchy noise burst.
     */
    function playAttack() {
        if (!initialized || muted) return;

        var duration = 0.1;
        var bufferSize = audioCtx.sampleRate * duration;
        var buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
        var data = buffer.getChannelData(0);

        for (var i = 0; i < bufferSize; i++) {
            var t = i / bufferSize;
            data[i] = (Math.random() * 2 - 1) * (1 - t) * (1 - t);
        }

        var source = audioCtx.createBufferSource();
        source.buffer = buffer;

        var gain = audioCtx.createGain();
        gain.gain.setValueAtTime(0.4, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);

        var filter = audioCtx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 2000;

        source.connect(filter);
        filter.connect(gain);
        gain.connect(sfxGain);
        source.start();

        source.onended = function() {
            gain.disconnect();
            filter.disconnect();
        };
    }

    /**
     * Play combo sound with increasing pitch.
     * @param {number} comboCount - Current combo number (affects pitch)
     */
    function playCombo(comboCount) {
        if (!initialized || muted) return;

        var baseFreq = 440;
        var freq = baseFreq + (comboCount * 80);
        freq = Math.min(freq, 2000); // Cap frequency

        var osc = audioCtx.createOscillator();
        var gain = audioCtx.createGain();

        osc.type = 'square';
        osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(freq * 1.5, audioCtx.currentTime + 0.05);

        gain.gain.setValueAtTime(0.2, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.15);

        osc.connect(gain);
        gain.connect(sfxGain);

        osc.start(audioCtx.currentTime);
        osc.stop(audioCtx.currentTime + 0.15);

        osc.onended = function() {
            gain.disconnect();
        };
    }

    /**
     * Play item pickup chime.
     * Ascending two-note melody.
     */
    function playPickup() {
        if (!initialized || muted) return;

        // First note
        playTone(523, 0.1, 'sine', 0.2); // C5
        // Second note (delayed)
        setTimeout(function() {
            playTone(659, 0.15, 'sine', 0.2); // E5
        }, 80);
    }

    /**
     * Play rare/legendary item drop fanfare.
     */
    function playRareDrop() {
        if (!initialized || muted) return;

        var notes = [523, 659, 784, 1047]; // C5, E5, G5, C6
        for (var i = 0; i < notes.length; i++) {
            (function(note, delay) {
                setTimeout(function() {
                    playTone(note, 0.3, 'sine', 0.15);
                }, delay);
            })(notes[i], i * 100);
        }
    }

    /**
     * Play boss encounter sting.
     * Low ominous tone with rising tension.
     */
    function playBossSting() {
        if (!initialized || muted) return;

        var osc = audioCtx.createOscillator();
        var gain = audioCtx.createGain();

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(80, audioCtx.currentTime);
        osc.frequency.linearRampToValueAtTime(120, audioCtx.currentTime + 0.5);

        gain.gain.setValueAtTime(0.15, audioCtx.currentTime);
        gain.gain.setValueAtTime(0.15, audioCtx.currentTime + 0.4);
        gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.8);

        osc.connect(gain);
        gain.connect(sfxGain);

        osc.start(audioCtx.currentTime);
        osc.stop(audioCtx.currentTime + 0.8);

        // Add second dissonant tone
        var osc2 = audioCtx.createOscillator();
        var gain2 = audioCtx.createGain();
        osc2.type = 'sine';
        osc2.frequency.setValueAtTime(110, audioCtx.currentTime);
        osc2.frequency.linearRampToValueAtTime(165, audioCtx.currentTime + 0.6);

        gain2.gain.setValueAtTime(0.1, audioCtx.currentTime);
        gain2.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.7);

        osc2.connect(gain2);
        gain2.connect(sfxGain);

        osc2.start(audioCtx.currentTime);
        osc2.stop(audioCtx.currentTime + 0.7);

        osc.onended = function() { gain.disconnect(); };
        osc2.onended = function() { gain2.disconnect(); };
    }

    /**
     * Play UI click sound.
     * Short, clean click.
     */
    function playUIClick() {
        if (!initialized || muted) return;
        playTone(800, 0.05, 'sine', 0.15);
    }

    /**
     * Play UI hover/select sound.
     */
    function playUIHover() {
        if (!initialized || muted) return;
        playTone(600, 0.03, 'sine', 0.08);
    }

    /**
     * Play error/invalid action sound.
     */
    function playError() {
        if (!initialized || muted) return;
        playTone(200, 0.15, 'square', 0.15);
        setTimeout(function() {
            playTone(150, 0.2, 'square', 0.12);
        }, 100);
    }

    /**
     * Play level up fanfare.
     */
    function playLevelUp() {
        if (!initialized || muted) return;

        var notes = [392, 494, 587, 659, 784]; // G4, B4, D5, E5, G5
        for (var i = 0; i < notes.length; i++) {
            (function(note, delay) {
                setTimeout(function() {
                    playTone(note, 0.25, 'sine', 0.2);
                }, delay);
            })(notes[i], i * 80);
        }
    }

    /**
     * Play heal/recovery sound.
     */
    function playHeal() {
        if (!initialized || muted) return;

        var osc = audioCtx.createOscillator();
        var gain = audioCtx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(400, audioCtx.currentTime);
        osc.frequency.linearRampToValueAtTime(800, audioCtx.currentTime + 0.3);

        gain.gain.setValueAtTime(0.15, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.4);

        osc.connect(gain);
        gain.connect(sfxGain);
        osc.start(audioCtx.currentTime);
        osc.stop(audioCtx.currentTime + 0.4);

        osc.onended = function() { gain.disconnect(); };
    }

    /**
     * Play gem match/destroy sound.
     * @param {number} [matchSize=3] - Number of gems matched (affects pitch)
     */
    function playGemMatch(matchSize) {
        if (!initialized || muted) return;
        matchSize = matchSize || 3;

        var freq = 500 + (matchSize - 3) * 100;
        playTone(freq, 0.1, 'triangle', 0.2);
        setTimeout(function() {
            playTone(freq * 1.25, 0.12, 'triangle', 0.15);
        }, 50);
    }

    /**
     * Play gem swap sound.
     */
    function playGemSwap() {
        if (!initialized || muted) return;
        playTone(300, 0.06, 'sine', 0.1);
    }

    // ========================================
    // Ambient/Background Music
    // ========================================

    /**
     * Start ambient background loop.
     * Generates a low, atmospheric drone.
     * @param {string} [mood='dungeon'] - 'dungeon', 'boss', 'town'
     */
    function startAmbient(mood) {
        if (!initialized || muted) return;
        stopAmbient();

        mood = mood || 'dungeon';

        var osc1 = audioCtx.createOscillator();
        var osc2 = audioCtx.createOscillator();
        var gain1 = audioCtx.createGain();
        var gain2 = audioCtx.createGain();
        var filter = audioCtx.createBiquadFilter();

        filter.type = 'lowpass';

        switch (mood) {
            case 'boss':
                osc1.type = 'sawtooth';
                osc1.frequency.value = 55;
                osc2.type = 'sine';
                osc2.frequency.value = 82;
                filter.frequency.value = 300;
                gain1.gain.value = 0.06;
                gain2.gain.value = 0.04;
                break;
            case 'town':
                osc1.type = 'sine';
                osc1.frequency.value = 220;
                osc2.type = 'sine';
                osc2.frequency.value = 330;
                filter.frequency.value = 800;
                gain1.gain.value = 0.03;
                gain2.gain.value = 0.02;
                break;
            default: // dungeon
                osc1.type = 'sine';
                osc1.frequency.value = 65;
                osc2.type = 'triangle';
                osc2.frequency.value = 98;
                filter.frequency.value = 400;
                gain1.gain.value = 0.05;
                gain2.gain.value = 0.03;
                break;
        }

        osc1.connect(gain1);
        osc2.connect(gain2);
        gain1.connect(filter);
        gain2.connect(filter);
        filter.connect(musicGain);

        osc1.start();
        osc2.start();

        // Slow LFO for subtle variation
        var lfo = audioCtx.createOscillator();
        var lfoGain = audioCtx.createGain();
        lfo.type = 'sine';
        lfo.frequency.value = 0.2;
        lfoGain.gain.value = 10;
        lfo.connect(lfoGain);
        lfoGain.connect(filter.frequency);
        lfo.start();

        ambientSource = {
            osc1: osc1,
            osc2: osc2,
            gain1: gain1,
            gain2: gain2,
            filter: filter,
            lfo: lfo,
            lfoGain: lfoGain
        };
    }

    /**
     * Stop ambient background loop.
     */
    function stopAmbient() {
        if (ambientSource) {
            try {
                ambientSource.osc1.stop();
                ambientSource.osc2.stop();
                ambientSource.lfo.stop();
                ambientSource.gain1.disconnect();
                ambientSource.gain2.disconnect();
                ambientSource.filter.disconnect();
                ambientSource.lfoGain.disconnect();
            } catch (e) {
                // Ignore errors from already stopped nodes
            }
            ambientSource = null;
        }
    }

    /**
     * Clean up completed sounds.
     */
    function cleanup() {
        activeSounds = activeSounds.filter(function(s) {
            return s.active;
        });
    }

    /**
     * Get audio settings.
     * @returns {Object}
     */
    function getSettings() {
        return {
            masterVolume: settings.masterVolume,
            sfxVolume: settings.sfxVolume,
            musicVolume: settings.musicVolume,
            muted: muted
        };
    }

    /**
     * Apply settings object.
     * @param {Object} s
     */
    function applySettings(s) {
        if (s.masterVolume !== undefined) setMasterVolume(s.masterVolume);
        if (s.sfxVolume !== undefined) setSfxVolume(s.sfxVolume);
        if (s.musicVolume !== undefined) setMusicVolume(s.musicVolume);
        if (s.muted !== undefined) setMuted(s.muted);
    }

    // Export to namespace
    window.Game.Engine.Audio = {
        init: init,
        resume: resume,
        isReady: isReady,
        // Volume
        setMasterVolume: setMasterVolume,
        setSfxVolume: setSfxVolume,
        setMusicVolume: setMusicVolume,
        toggleMute: toggleMute,
        setMuted: setMuted,
        isMuted: isMuted,
        // SFX
        playTone: playTone,
        playAttack: playAttack,
        playCombo: playCombo,
        playPickup: playPickup,
        playRareDrop: playRareDrop,
        playBossSting: playBossSting,
        playUIClick: playUIClick,
        playUIHover: playUIHover,
        playError: playError,
        playLevelUp: playLevelUp,
        playHeal: playHeal,
        playGemMatch: playGemMatch,
        playGemSwap: playGemSwap,
        // Ambient
        startAmbient: startAmbient,
        stopAmbient: stopAmbient,
        // Settings
        getSettings: getSettings,
        applySettings: applySettings,
        cleanup: cleanup
    };
})();
