const AI_REACTION_TIME = 300; // ms between decisions
const APPROACH_DISTANCE = 80;
const ATTACK_DISTANCE = 65;

export class AIController {
  constructor(fighter) {
    this.fighter = fighter;
    this.decisionTimer = 0;
    this.currentAction = 'idle';
  }

  update(time, delta, target) {
    if (!this.fighter.isAlive || !target.isAlive) {
      this.fighter.stop();
      return;
    }

    this.decisionTimer -= delta;
    if (this.decisionTimer > 0) return;
    this.decisionTimer = AI_REACTION_TIME + Math.random() * 150;

    this.fighter.faceTarget(target);

    // Use ultimate if ready (random delay so it's not instant)
    if (this.fighter.isFartReady && Math.random() < 0.3) {
      this.fighter.activateUltimate(target);
      if (this.onUltimate) this.onUltimate();
      return;
    }

    const dist = Math.abs(this.fighter.sprite.x - target.sprite.x);
    const roll = Math.random();

    if (dist > APPROACH_DISTANCE) {
      // Move toward player
      if (target.sprite.x < this.fighter.sprite.x) {
        this.fighter.moveLeft();
      } else {
        this.fighter.moveRight();
      }
      // Occasionally jump while approaching
      if (roll < 0.08 && this.fighter.isOnGround) {
        this.fighter.jump();
      }
    } else if (dist <= ATTACK_DISTANCE) {
      this.fighter.stop();
      // Attack decision
      if (roll < 0.35) {
        this.fighter.punch(target);
      } else if (roll < 0.6) {
        this.fighter.kick(target);
      } else if (roll < 0.75) {
        // Dodge back
        if (target.sprite.x < this.fighter.sprite.x) {
          this.fighter.moveRight();
        } else {
          this.fighter.moveLeft();
        }
      } else {
        // Hold position
        this.fighter.stop();
      }
    } else {
      // In range but not close enough — approach or attack
      if (roll < 0.5) {
        if (target.sprite.x < this.fighter.sprite.x) {
          this.fighter.moveLeft();
        } else {
          this.fighter.moveRight();
        }
      } else {
        this.fighter.punch(target);
      }
    }
  }
}
