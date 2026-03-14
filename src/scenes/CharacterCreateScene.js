import Phaser from 'phaser';
import { generateCharacterTraits } from '../rendering/CharacterGenerator.js';

export class CharacterCreateScene extends Phaser.Scene {
  constructor() {
    super({ key: 'CharacterCreateScene' });
  }

  create() {
    // Dark background
    this.cameras.main.setBackgroundColor('#0a0a1e');
    this.cameras.main.setZoom(2);
    this.cameras.main.centerOn(400, 225);

    // Title
    this.add.text(400, 30, 'CREATE YOUR FIGHTER', {
      fontSize: '28px', fontFamily: 'monospace', color: '#f1c40f',
      fontStyle: 'bold', stroke: '#000', strokeThickness: 4,
    }).setOrigin(0.5);

    // Create HTML form overlay (includes skip button)
    this.createForm();
  }

  createForm() {
    // We use raw DOM elements for reliable text input
    const canvas = this.game.canvas;
    const rect = canvas.getBoundingClientRect();

    this.formContainer = document.createElement('div');
    this.formContainer.id = 'character-form';
    this.formContainer.style.cssText = `
      position: absolute;
      left: 50%; top: 50%;
      transform: translate(-50%, -50%);
      width: 340px;
      font-family: monospace;
      z-index: 100;
    `;

    const makeField = (label, placeholder, id) => `
      <div style="margin-bottom: 12px;">
        <label style="color: #aaa; font-size: 11px; display: block; margin-bottom: 3px;">${label}</label>
        <input id="${id}" type="text" placeholder="${placeholder}"
          style="width: 100%; box-sizing: border-box; padding: 8px 10px; background: #1a1a3e;
          border: 1px solid #333; border-radius: 4px; color: #fff; font-family: monospace;
          font-size: 14px; outline: none;"
          onfocus="this.style.borderColor='#f1c40f'" onblur="this.style.borderColor='#333'">
      </div>
    `;

    this.formContainer.innerHTML = `
      ${makeField('FIGHTER NAME', 'e.g. Stinky Pete', 'char-name')}
      ${makeField('DESCRIBE YOURSELF', 'e.g. tall kid with curly red hair and freckles', 'char-desc')}
      ${makeField('DESCRIBE YOUR FART', 'e.g. silent but deadly green cloud', 'char-fart')}
      <button id="create-btn" style="
        width: 100%; padding: 12px; margin-top: 8px;
        background: #27ae60; border: none; border-radius: 4px;
        color: #fff; font-family: monospace; font-size: 16px;
        font-weight: bold; cursor: pointer; letter-spacing: 1px;
      ">CREATE FIGHTER</button>
      <div id="create-status" style="color: #f39c12; font-size: 11px; text-align: center; margin-top: 8px; min-height: 16px;"></div>
      <div id="skip-btn" style="
        text-align: center; margin-top: 12px; color: #666;
        font-size: 13px; cursor: pointer; letter-spacing: 1px;
      ">[ PLAY AS BOOMBA INSTEAD ]</div>
    `;

    // Position the form over the game canvas
    const parent = canvas.parentElement || document.body;
    parent.style.position = 'relative';
    parent.appendChild(this.formContainer);

    // Reposition on resize
    this._resizeForm = () => this.positionForm();
    window.addEventListener('resize', this._resizeForm);
    this.positionForm();

    // Button handlers
    document.getElementById('create-btn').addEventListener('click', () => this.onCreateClicked());

    const skipBtn = document.getElementById('skip-btn');
    skipBtn.addEventListener('mouseenter', () => (skipBtn.style.color = '#f39c12'));
    skipBtn.addEventListener('mouseleave', () => (skipBtn.style.color = '#666'));
    skipBtn.addEventListener('click', () => {
      this.cleanupForm();
      this.scene.start('BootScene', { customCharacter: null });
    });

    // Enter key submits
    this.formContainer.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') this.onCreateClicked();
    });
  }

  positionForm() {
    if (!this.formContainer) return;
    const canvas = this.game.canvas;
    const rect = canvas.getBoundingClientRect();
    this.formContainer.style.position = 'absolute';
    this.formContainer.style.left = `${rect.left + rect.width / 2}px`;
    this.formContainer.style.top = `${rect.top + rect.height / 2 + 20}px`;
  }

  async onCreateClicked() {
    const name = document.getElementById('char-name').value.trim();
    const desc = document.getElementById('char-desc').value.trim();
    const fart = document.getElementById('char-fart').value.trim();
    const status = document.getElementById('create-status');
    const btn = document.getElementById('create-btn');

    if (!name) { status.textContent = 'Enter a fighter name!'; return; }
    if (!desc) { status.textContent = 'Describe yourself!'; return; }
    if (!fart) { status.textContent = 'Describe your fart!'; return; }

    btn.disabled = true;
    btn.style.background = '#555';
    btn.textContent = 'CREATING...';
    status.textContent = 'AI is designing your fighter...';

    let traits;
    try {
      // Try Gemini API first
      const response = await fetch('/api/generate-character', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, description: desc, fartDescription: fart }),
      });

      if (!response.ok) throw new Error('API error');
      traits = await response.json();
      if (traits.error) throw new Error(traits.error);
    } catch (err) {
      // Fall back to local keyword parser
      console.warn('Gemini unavailable, using local parser:', err.message);
      status.textContent = 'Using local generator...';
      traits = generateCharacterTraits(name, desc, fart);
    }

    status.textContent = 'Fighter created! Loading...';
    setTimeout(() => {
      this.cleanupForm();
      this.scene.start('BootScene', {
        customCharacter: { name, traits },
      });
    }, 400);
  }

  cleanupForm() {
    if (this.formContainer) {
      this.formContainer.remove();
      this.formContainer = null;
    }
    if (this._resizeForm) {
      window.removeEventListener('resize', this._resizeForm);
    }
  }

  shutdown() {
    this.cleanupForm();
  }
}
