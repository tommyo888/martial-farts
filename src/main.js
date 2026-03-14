import Phaser from 'phaser';
import { CharacterSelectScene } from './scenes/CharacterSelectScene.js';
import { CharacterCreateScene } from './scenes/CharacterCreateScene.js';
import { BootScene } from './scenes/BootScene.js';
import { FightScene } from './scenes/FightScene.js';

const config = {
  type: Phaser.AUTO,
  parent: 'game-container',
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: 1600,
    height: 900,
  },
  backgroundColor: '#1a1a2e',
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { y: 800 },
      debug: false,
    },
  },
  scene: [CharacterSelectScene, CharacterCreateScene, BootScene, FightScene],
  input: {
    activePointers: 3,
  },
  render: {
    pixelArt: false,
    antialias: true,
  },
};

window.__game = new Phaser.Game(config);
