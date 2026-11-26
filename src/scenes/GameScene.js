import Phaser from "phaser";
import { CONTROLS } from "./TitleScene.js";
import { MACHINES, STAGES } from "../stages.js";

const WALK_SPEED = 180;
const DODGE_SPEED = 410;
const DODGE_MS = 160;
const ATTACK_MS = 210;
const SWING_HALF_ANGLE = Math.PI / 3;
const SWORD_REACH = 65;
const MARKET_WIDTH = 1696;
const MARKET_HEIGHT = 1024;
const ENEMIES = {
  granny: { speed: 76, range: 150, windup: 520, hp: 2, artScale: 1.24 },
  nana: { speed: 63, range: 175, windup: 640, hp: 2, spacing: 95, artScale: 1.36 },
  slime: { speed: 88, range: 66, windup: 420, hp: 2 },
  cashier: { speed: 70, range: 205, windup: 650, hp: 3, spacing: 110, artScale: 1.33 },
  roller: { speed: 109, range: 110, windup: 390, hp: 1, moves: ["rush"] },
  freezer: { speed: 55, range: 145, windup: 600, hp: 2, moves: ["frost"] },
  drone: { speed: 86, range: 190, windup: 510, hp: 2, spacing: 105, moves: ["burst"] },
  cartBoss: { speed: 78, range: 155, windup: 660, hp: 5, moves: ["rush", "stomp"], boss: true },
  produceBoss: { speed: 68, range: 175, windup: 690, hp: 5, moves: ["burst", "rush"], boss: true },
  frostBoss: { speed: 67, range: 165, windup: 750, hp: 6, moves: ["frost", "ring"], boss: true },
  registerBoss: { speed: 82, range: 195, windup: 660, hp: 6, moves: ["cashier", "burst"], boss: true },
  gobbler: { speed: 95, range: 155, windup: 650, hp: 7, moves: ["rush", "stomp", "ring"], boss: true },
};
const FAN = [-0.28, 0, 0.28];
const SCAN = { reach: 220, halfAngle: 0.68, duration: 550 };

export default class GameScene extends Phaser.Scene {
  constructor() {
    super("GameScene");
  }

  create({ stageIndex = 0 } = {}) {
    this.physics.world.setBounds(32, 48, MARKET_WIDTH - 64, MARKET_HEIGHT - 80);
    this.drawMarket();

    // Only the knight's feet collide, so the sprite can overlap nearby shelves.
    this.player = this.add.zone(480, 425, 26, 20);
    this.physics.add.existing(this.player);
    this.player.body.setCollideWorldBounds(true);
    this.physics.add.collider(this.player, this.fixtures);

    this.shadow = this.add.ellipse(0, 0, 34, 12, 0x332338, 0.26);
    this.knight = this.add.image(0, 0, "aisle-knight").setScale(1.25).setOrigin(0.5, 0.61);
    this.swing = this.add.graphics().setDepth(MARKET_HEIGHT + 1);
    this.effects = this.add.graphics().setDepth(MARKET_HEIGHT + 2);
    this.blade = this.add.graphics();
    this.cameras.main.setBounds(0, 0, MARKET_WIDTH, MARKET_HEIGHT);
    this.cameras.main.startFollow(this.player, true, 0.12, 0.12);
    this.facing = new Phaser.Math.Vector2(0, -1);
    this.dodgeDirection = new Phaser.Math.Vector2();
    this.move = new Phaser.Math.Vector2();
    this.action = null;
    this.stride = 0;
    this.walkBlend = 0;
    this.playTime = 0;
    this.dodgeReadyAt = 0;
    this.hp = 5;
    this.hurtUntil = 0;
    this.result = null;
    this.enemies = [];
    this.projectiles = new Set();
    this.puddles = [];
    this.keys = this.input.keyboard.addKeys("W,A,S,D,UP,LEFT,DOWN,RIGHT,J,SPACE,K,SHIFT,ENTER,ESC", true);
    this.hud(this.add.rectangle(480, 24, 960, 48, 0x211b31, 0.94));
    this.hud(this.add.rectangle(480, 522, 960, 36, 0x211b31, 0.94));
    this.status = this.hud(this.label(480, 24, "", "17px", "#fff2d2"), 1);
    this.hud(this.label(480, 522, `${CONTROLS}     Esc  Pause`, "16px", "#fff2d2"), 1);
    this.directory = this.hud(this.add.graphics(), 1);
    this.stageIndex = stageIndex;
    this.waveIndex = 0;
    this.transitioning = false;
    this.callout = this.hud(this.label(480, 88, "", "22px", "#fff2d2")
      .setBackgroundColor("#302743").setPadding(16, 8), 2);
    this.bossMeter = this.hud(this.add.graphics(), 2);
    this.enterStage();

    const drawKnight = (_time, delta) => this.drawKnight(delta);
    this.events.on("postupdate", drawKnight);
    this.events.once("shutdown", () => this.events.off("postupdate", drawKnight));
    this.drawKnight();
  }

  drawMarket() {
    const floor = this.add.graphics();
    floor.fillStyle(0x34293c).fillRect(0, 0, MARKET_WIDTH, MARKET_HEIGHT);
    for (let y = 0; y < (MARKET_HEIGHT - 64) / 32; y++) {
      for (let x = 0; x < (MARKET_WIDTH - 64) / 32; x++) {
        const palette = y >= 16 ? [0xe1d3d8, 0xebdfe1] : x >= 27 ? [0xd4e2cc, 0xe4ebd5] : [0xf5e5c9, 0xe9d4b5];
        floor.fillStyle(palette[(x + y) % 2]).fillRect(32 + x * 32, 32 + y * 32, 32, 32);
      }
    }
    floor.fillStyle(0x86647a).fillRect(32, 32, MARKET_WIDTH - 64, 16);
    floor.fillStyle(0x579389, 0.45).fillRect(430, 453, 120, 89);
    floor.fillStyle(0x8d7189, 0.25).fillRect(32, 574, MARKET_WIDTH - 64, 12);

    this.fixtures = this.physics.add.staticGroup();
    this.targets = [];
    [222, 414, 606].forEach((x, aisle) => {
      const colors = [0xd66c63, 0xeab35f, 0x70ae91];
      this.fixture(x, 242, 82, 204, 0x885e64, (g) => {
        g.fillStyle(0x503c50).fillRect(5, 7, 72, 187);
        for (let row = 0; row < 6; row++) {
          for (let col = 0; col < 4; col++) {
            const left = 10 + col * 16;
            const top = 14 + row * 29;
            g.fillStyle(colors[(aisle + col + Math.floor(row / 2)) % colors.length])
              .fillRect(left, top, 12, 16);
            g.fillStyle(0xffe5aa).fillRect(left + 2, top + 5, 8, 4);
          }
          g.fillStyle(0xb28a79).fillRect(5, 33 + row * 29, 72, 4);
        }
      });
    });

    this.fixture(798, 137, 168, 52, 0x62917f, (g) => {
      g.fillStyle(0x374e53).fillRect(6, 6, 156, 28);
      for (let i = 0; i < 8; i++) {
        g.fillStyle(i % 2 ? 0xe99858 : 0x9cc468).fillRect(12 + i * 18, 10, 13, 18);
      }
    });
    this.fixture(817, 396, 146, 60, 0x9d7777, (g) => {
      g.fillStyle(0x443b4c).fillRect(8, 8, 96, 34);
      g.fillStyle(0xacc5bc).fillRect(112, 8, 26, 22);
      g.fillStyle(0x434b58).fillRect(116, 11, 18, 8);
    });

    this.label(740, 103, "PRODUCE", "14px");
    this.label(817, 447, "CHECKOUT", "14px");
    this.label(98, 126, "PRACTICE", "14px");
    this.addTarget(97, 185);
    this.addTarget(97, 274);
    this.addTarget(742, 262);
    this.addTarget(559, 489);
    this.drawDepartments();
  }

  hud(object, layer = 0) {
    return object.setScrollFactor(0).setDepth(MARKET_HEIGHT + 10 + layer);
  }

  drawDepartments() {
    for (const x of [1060, 1125, 1400, 1465]) {
      this.fixture(x, 180, 54, 104, 0x608473, (g) => {
        for (let row = 0; row < 4; row++) {
          g.fillStyle(0x354e43).fillRect(5, 6 + row * 24, 44, 21);
          for (let col = 0; col < 3; col++) {
            g.fillStyle((row + col) % 2 ? 0xd96953 : 0xe4b94d)
              .fillCircle(13 + col * 14, 16 + row * 24, 5);
          }
        }
      });
    }
    for (const x of [222, 438, 655]) {
      this.fixture(x, 737, 154, 68, 0x668fa4, (g) => {
        g.fillStyle(0x385968).fillRect(6, 6, 142, 46);
        for (let i = 0; i < 5; i++) {
          g.fillStyle(0xb7d8de).fillRect(11 + i * 27, 10, 23, 38);
          g.fillStyle(0xe4f8f2).fillRect(14 + i * 27, 14, 3, 24);
        }
      });
    }
    this.fixture(1336, 748, 242, 78, 0x9c6a58, (g) => {
      g.fillStyle(0x503d46).fillRect(7, 7, 228, 53);
      for (let i = 0; i < 8; i++) {
        g.fillStyle(0xc28a57).fillRoundedRect(14 + i * 28, 16, 21, 34, 7);
        g.fillStyle(0xf2c47c).fillRect(18 + i * 28, 23, 11, 3);
      }
    });
    for (const [x, y] of [[1000, 412], [1520, 390], [1150, 905], [680, 907]]) {
      this.fixture(x, y, 43, 40, 0x9d6c61, (g) => {
        g.fillStyle(0x3a5f55).fillCircle(21, 19, 18);
        g.fillStyle(0x75aa7b).fillCircle(15, 16, 8).fillCircle(25, 22, 8);
      });
    }
    for (const [x, y, text, color] of [
      [1260, 94, "FRESH PRODUCE", 0x456958],
      [434, 653, "FROZEN FOODS", 0x435c77],
      [1336, 660, "BAKERY & DELI", 0x79534f],
    ]) {
      this.add.rectangle(x, y, 210, 32, color).setStrokeStyle(2, 0xf5e5c9);
      this.label(x, y, text, "17px", "#fff2d2");
    }
  }

  label(x, y, text, fontSize, color = "#513b4f") {
    return this.add.text(x, y, text, { fontFamily: "monospace", fontSize, color }).setOrigin(0.5);
  }

  fixture(x, y, width, height, color, decorate) {
    const block = this.add.rectangle(x, y, width, height, color)
      .setStrokeStyle(4, 0x514052).setDepth(y + height / 2);
    this.fixtures.add(block);
    const details = this.add.graphics({ x: x - width / 2, y: y - height / 2 })
      .setDepth(block.depth + 1);
    decorate(details);
  }

  addTarget(x, y) {
    const crate = this.add.container(x, y, [
      this.add.rectangle(0, 0, 29, 28, 0xb57a51).setStrokeStyle(3, 0x684052),
      this.add.rectangle(0, 0, 21, 4, 0xf4c47c),
      this.add.rectangle(0, 0, 4, 21, 0xf4c47c),
    ]).setDepth(y);
    const block = this.add.zone(x, y, 27, 24);
    this.fixtures.add(block);
    this.targets.push({ crate, block });
  }

  update(_time, delta) {
    const k = this.keys;
    const pressed = Phaser.Input.Keyboard.JustDown;
    if (pressed(k.ESC)) {
      this.input.keyboard.resetKeys();
      this.scene.launch("PauseScene");
      this.scene.pause();
      return;
    }
    const time = this.playTime += delta;
    if (this.result) {
      if (pressed(k.ENTER)) this.scene.restart({ stageIndex: this.hp ? 0 : this.stageIndex });
      return;
    }
    if (this.transitioning) return;
    // Read both bindings even if the first was pressed; JustDown consumes the press.
    const dodge = [pressed(k.K), pressed(k.SHIFT)].includes(true);
    const attack = [pressed(k.J), pressed(k.SPACE)].includes(true);
    this.move.set(
      Number(k.D.isDown || k.RIGHT.isDown) - Number(k.A.isDown || k.LEFT.isDown),
      Number(k.S.isDown || k.DOWN.isDown) - Number(k.W.isDown || k.UP.isDown),
    ).normalize();

    if (this.action && time >= this.action.until) this.action = null;
    if (!this.action) {
      if (this.move.lengthSq()) this.facing.copy(this.move);
      if (dodge && time >= this.dodgeReadyAt) {
        this.dodgeDirection.copy(this.facing);
        this.action = { type: "dodge", until: time + DODGE_MS };
        this.dodgeReadyAt = time + 420;
      } else if (attack) {
        this.action = { type: "attack", until: time + ATTACK_MS, hit: false };
      }
    }

    if (this.action?.type === "attack" && !this.action.hit && time >= this.action.until - 130) {
      this.action.hit = true;
      this.hitTargets();
      if (this.result || this.transitioning) return;
    }
    const body = this.player.body;
    if (this.action?.type === "dodge") {
      body.setVelocity(this.dodgeDirection.x * DODGE_SPEED, this.dodgeDirection.y * DODGE_SPEED);
    } else {
      const sticky = this.puddles.some(({ art }) => Phaser.Math.Distance.Between(
        art.x, art.y, this.player.x, this.player.y,
      ) < 43);
      const speed = this.action?.type === "attack" ? 0 : WALK_SPEED * (sticky ? 0.56 : 1);
      body.setVelocity(this.move.x * speed, this.move.y * speed);
    }
    this.updateEnemies(time);
  }

  inSwing(x, y) {
    const dx = x - this.player.x;
    const dy = y - this.player.y;
    const angle = Phaser.Math.Angle.Wrap(Math.atan2(dy, dx) - this.facing.angle());
    return Math.hypot(dx, dy) <= SWORD_REACH && Math.abs(angle) <= SWING_HALF_ANGLE;
  }

  hitTargets() {
    const facingAngle = this.facing.angle();
    for (const { crate, block } of this.targets) {
      if (!crate.active || !this.inSwing(crate.x, crate.y)) continue;
      const dx = crate.x - this.player.x;
      const dy = crate.y - this.player.y;
      const angle = Phaser.Math.Angle.Wrap(Math.atan2(dy, dx) - facingAngle);

      crate.setActive(false);
      block.body.enable = false;
      this.tweens.add({
        targets: crate, x: crate.x + Math.cos(angle + facingAngle) * 18,
        y: crate.y + Math.sin(angle + facingAngle) * 18, scale: 0.5, alpha: 0, duration: 180,
        onComplete: () => crate.setVisible(false),
      });
    }
    for (const enemy of this.enemies) {
      if (!enemy.hp || !this.inSwing(enemy.sprite.x, enemy.sprite.y)) continue;
      const dx = enemy.sprite.x - this.player.x;
      const dy = enemy.sprite.y - this.player.y;
      const distance = Math.hypot(dx, dy);
      if (this.coverDistance(this.player.x, this.player.y, Math.atan2(dy, dx), distance) < distance) continue;
      enemy.hp--;
      if (!enemy.hp || !enemy.spec.boss) {
        enemy.sprite.body.stop();
        enemy.state = "recover";
        enemy.until = this.playTime + 330;
      }
      if (enemy.hp) {
        this.tweens.add({ targets: enemy.art, alpha: 0.25, duration: 85, yoyo: true });
      } else {
        enemy.sprite.body.enable = false;
        this.defeatAnimation(enemy.art);
        this.tweens.add({ targets: enemy.shadow, alpha: 0, duration: 450 });
        this.refreshStatus();
      }
    }
    if (this.enemies.every((enemy) => !enemy.hp)) this.advanceEncounter();
  }

  enterStage() {
    this.waveIndex = 0;
    this.hp = 5;
    this.player.body.reset(...STAGES[this.stageIndex].start);
    this.cameras.main.centerOn(this.player.x, this.player.y);
    this.spawnWave();
  }

  spawnWave() {
    const stage = STAGES[this.stageIndex];
    for (const { sprite, art, shadow, collider } of this.enemies) {
      collider.destroy();
      sprite.destroy();
      art.destroy();
      shadow.destroy();
    }
    this.enemies = [];
    for (const spawn of stage.waves[this.waveIndex]) this.addEnemy(...spawn);
    this.transitioning = false;
    this.hurtUntil = this.playTime + 500;
    const boss = this.enemies.find((enemy) => enemy.spec.boss);
    this.callout.setText(boss ? `BOSS  /  ${MACHINES[boss.kind]?.label ?? "Deli Gobbler"}`
      : `STAGE ${this.stageIndex + 1}  /  ${stage.name.toUpperCase()}  ·  WAVE ${this.waveIndex + 1}`)
      .setAlpha(1);
    this.tweens.killTweensOf(this.callout);
    this.tweens.add({ targets: this.callout, alpha: 0, delay: 1700, duration: 330 });
    this.refreshStatus();
  }

  advanceEncounter() {
    const stage = STAGES[this.stageIndex];
    const stageClear = this.waveIndex === stage.waves.length - 1;
    if (stageClear && this.stageIndex === STAGES.length - 1) {
      this.finish(true);
      return;
    }
    this.transitioning = true;
    this.action = null;
    this.player.body.stop();
    for (const remove of this.projectiles) remove();
    for (const { art } of this.puddles) {
      this.tweens.killTweensOf(art);
      art.destroy();
    }
    this.puddles = [];
    this.tweens.killTweensOf(this.callout);
    this.callout.setText(stageClear ? "DEPARTMENT CLEAR  /  RESTOCKING HP" : "WAVE CLEAR").setAlpha(1);
    this.time.delayedCall(stageClear ? 1200 : 760, () => {
      if (stageClear) {
        this.stageIndex++;
        this.enterStage();
      } else {
        this.waveIndex++;
        this.spawnWave();
      }
    });
  }

  addEnemy(kind, x, y) {
    const spec = ENEMIES[kind];
    const sprite = this.add.zone(x, y, 28, 24);
    this.physics.add.existing(sprite);
    sprite.body.setCollideWorldBounds(true);
    const collider = this.physics.add.collider(sprite, this.fixtures);
    const art = MACHINES[kind] ? this.drawMachine(kind, x, y)
      : this.add.image(x, y, `enemy-${kind}`).setOrigin(0.43, 0.89).setDepth(y);
    const shadow = this.add.ellipse(x, y, 38, 12, 0x34293c, 0.24);
    this.enemies.push({ kind, spec, sprite, art, shadow, collider, hp: spec.hp, state: "chase",
      until: 0, angle: 0, stride: 0, blend: 0, attacks: 0, move: null });
  }

  drawMachine(kind, x, y) {
    const { color, trim, form } = MACHINES[kind];
    const g = this.add.graphics({ x, y }).setDepth(y);
    g.fillStyle(0x28233b).fillRoundedRect(-26, -45, 52, 48, 9);
    g.fillStyle(color);
    if (form === "crystal") {
      g.fillTriangle(-23, -16, 0, -58, 24, -16).fillTriangle(-23, -16, 24, -16, 0, 5);
      g.fillStyle(trim).fillTriangle(-6, -24, 0, -50, 9, -22);
    } else if (form === "wheel") {
      g.fillCircle(0, -22, 22);
      g.lineStyle(4, trim, 0.8).strokeCircle(0, -22, 14);
    } else {
      g.fillRoundedRect(-22, -40, 44, 30, 5);
      g.fillStyle(trim).fillRect(-19, -37, 38, 5);
      if (form === "drone") g.fillRect(-32, -27, 11, 6).fillRect(21, -27, 11, 6);
      else g.fillCircle(-14, -4, 6).fillCircle(14, -4, 6);
    }
    g.fillStyle(0x28233b).fillRoundedRect(-13, -26, 26, 13, 4);
    g.fillStyle(trim).fillRect(-8, -23, 4, 5).fillRect(4, -23, 4, 5);
    if (ENEMIES[kind].boss) g.fillTriangle(-17, -43, -21, -57, -6, -48)
      .fillTriangle(17, -43, 21, -57, 6, -48);
    return g;
  }

  updateEnemies(time) {
    for (const enemy of this.enemies) {
      if (!enemy.hp || this.result) continue;
      const { sprite, spec, kind } = enemy;
      const dx = this.player.x - sprite.x;
      const dy = this.player.y - sprite.y;
      const distance = Math.hypot(dx, dy);
      const aim = Math.atan2(dy, dx);
      const body = sprite.body;
      const open = distance < 330 && this.coverDistance(sprite.x, sprite.y, aim, distance) >= distance;
      if (enemy.state === "chase") {
        if (open && distance < (spec.spacing ?? 0) && !enemy.retreatBlocked) {
          body.setVelocity(-Math.cos(aim) * spec.speed, -Math.sin(aim) * spec.speed);
          enemy.retreatBlocked = !body.blocked.none;
        } else if (open && distance <= spec.range) {
          enemy.state = "windup";
          enemy.until = time + spec.windup;
          enemy.angle = aim;
          enemy.retreatBlocked = false;
          enemy.attacks++;
          enemy.move = spec.moves?.[(enemy.attacks - 1) % spec.moves.length] ?? kind;
          if (enemy.move === "frost") enemy.target = { x: this.player.x, y: this.player.y };
          body.stop();
        } else if (distance < 390) {
          let direction = aim;
          if (!open) {
            const options = [-0.8, 0.8, -1.55, 1.55];
            direction = options.map((offset) => aim + offset)
              .find((angle) => this.coverDistance(sprite.x, sprite.y, angle, 56) >= 56) ?? aim;
          }
          body.setVelocity(Math.cos(direction) * spec.speed, Math.sin(direction) * spec.speed);
        } else {
          body.stop();
        }
      } else if (enemy.state === "windup" && time >= enemy.until) {
        if (enemy.move === "granny" || enemy.move === "rush") {
          enemy.state = "charge";
          const speed = spec.boss ? 410 : 330;
          enemy.until = time + (spec.boss ? 520 : 440);
          body.setVelocity(Math.cos(enemy.angle) * speed, Math.sin(enemy.angle) * speed);
        } else if (enemy.move === "cashier") {
          enemy.state = "scan";
          enemy.until = time + SCAN.duration;
        } else {
          enemy.state = "strike";
          enemy.until = time + 570;
          if (enemy.move === "nana") {
            for (const offset of FAN) this.throwCoupon(sprite.x, sprite.y, enemy.angle + offset);
          } else if (enemy.move === "burst" || enemy.move === "ring") {
            for (const offset of this.shotAngles(enemy)) {
              this.throwCoupon(sprite.x, sprite.y, enemy.angle + offset, MACHINES[kind]?.trim ?? 0xff987e);
            }
          } else if (enemy.move === "frost") {
            const { x, y } = enemy.target;
            this.pulse(x, y, 51, 0x81d6ff);
            if (Phaser.Math.Distance.Between(x, y, this.player.x, this.player.y) <= 51) this.hurtPlayer(time);
            if (!this.result) this.leavePuddle(x, y, time, 0x81d6ff);
          } else {
            this.pulse(sprite.x, sprite.y, spec.range);
            if (open && distance <= spec.range) this.hurtPlayer(time);
            if (kind === "slime" && !this.result) this.leavePuddle(sprite.x, sprite.y, time);
          }
        }
      } else if (enemy.state === "scan") {
        const beam = this.scanAngle(enemy, time);
        const reach = this.coverDistance(sprite.x, sprite.y, beam, SCAN.reach);
        if (open && distance <= reach && Math.abs(Phaser.Math.Angle.Wrap(aim - beam)) < 0.12) this.hurtPlayer(time);
        if (time >= enemy.until) {
          enemy.state = "recover";
          enemy.until = time + 630;
        }
      } else if (enemy.state === "charge") {
        if (distance < 33) this.hurtPlayer(time);
        if (time >= enemy.until || body.blocked.none === false) {
          body.stop();
          enemy.state = "recover";
          enemy.until = time + (spec.boss ? 730 : 540);
        }
      } else if ((enemy.state === "recover" || enemy.state === "strike") && time >= enemy.until) {
        enemy.state = "chase";
      }
    }
    this.puddles = this.puddles.filter(({ art, expires }) => {
      if (time < expires) return true;
      art.destroy();
      return false;
    });
  }

  coverDistance(x, y, angle, reach) {
    const ray = new Phaser.Geom.Line(x, y, x + Math.cos(angle) * reach, y + Math.sin(angle) * reach);
    for (const { body } of this.fixtures.getChildren()) {
      if (!body.enable) continue;
      const rect = new Phaser.Geom.Rectangle(body.x, body.y, body.width, body.height);
      for (const point of Phaser.Geom.Intersects.GetLineToRectangle(ray, rect)) {
        reach = Math.min(reach, Phaser.Math.Distance.Between(x, y, point.x, point.y));
      }
    }
    return reach;
  }

  scanAngle(enemy, time) {
    const progress = Phaser.Math.Clamp(1 - (enemy.until - time) / SCAN.duration, 0, 1);
    return enemy.angle + SCAN.halfAngle * (2 * progress - 1);
  }

  shotAngles({ move, spec }) {
    if (move === "ring") return Array.from({ length: 8 }, (_, i) => i * Math.PI / 4);
    return spec.boss ? [-0.52, -0.26, 0, 0.26, 0.52] : [-0.19, 0.19];
  }

  leavePuddle(x, y, time, color = 0xdc7c29) {
    const art = this.add.ellipse(x, y, 86, 78, color, 0.37).setStrokeStyle(2, color, 0.55);
    this.puddles.push({ art, expires: time + 3500 });
    this.tweens.add({ targets: art, scale: { from: 0.15, to: 1 }, duration: 250, ease: "Sine.Out" });
    this.tweens.add({ targets: art, alpha: 0, delay: 2900, duration: 600 });
  }

  throwCoupon(x, y, angle, color = 0xffdc83) {
    const paper = this.add.rectangle(x, y, 15, 8, color)
      .setStrokeStyle(2, 0x75402e).setRotation(angle).setDepth(MARKET_HEIGHT);
    this.physics.add.existing(paper);
    const remove = () => {
      if (!paper.active) return;
      this.projectiles.delete(remove);
      wallCollider.destroy();
      playerCollider.destroy();
      paper.destroy();
    };
    const wallCollider = this.physics.add.collider(paper, this.fixtures, remove);
    const playerCollider = this.physics.add.overlap(paper, this.player, () => {
      this.hurtPlayer(this.playTime);
      remove();
    });
    this.projectiles.add(remove);
    paper.body.setVelocity(Math.cos(angle) * 250, Math.sin(angle) * 250);
    this.time.delayedCall(900, remove);
  }

  pulse(x, y, radius, color = 0xff964f) {
    const ring = this.add.circle(x, y, radius, color, 0.45).setDepth(MARKET_HEIGHT).setScale(0.45);
    this.tweens.add({ targets: ring, scale: 1, alpha: 0, duration: 240, onComplete: () => ring.destroy() });
  }

  hurtPlayer(time) {
    if (this.result || time < this.hurtUntil || this.action?.type === "dodge") return;
    this.hp--;
    this.hurtUntil = time + 850;
    this.refreshStatus();
    if (!this.hp) this.finish(false);
  }

  refreshStatus() {
    const left = this.enemies.filter((enemy) => enemy.hp).length;
    this.status.setText(`STAGE ${this.stageIndex + 1}/${STAGES.length}  ·  WAVE ${this.waveIndex + 1}   |   HP ${this.hp}/5   |   LEFT ${left}`);
  }

  defeatAnimation(art) {
    this.pulse(art.x, art.y, 42);
    this.tweens.add({ targets: art, angle: 85, y: art.y + 13, alpha: 0, scale: 0.2, duration: 450 });
  }

  finish(won) {
    this.result = won ? "FRESH MART CLEARED!" : "KNIGHT DOWN";
    this.action = null;
    this.player.body.stop();
    for (const enemy of this.enemies) enemy.sprite.body.stop();
    for (const remove of this.projectiles) remove();
    if (!won) this.defeatAnimation(this.knight);
    this.time.delayedCall(490, () => {
      this.hud(this.add.rectangle(480, 256, 440, 136, 0x302743).setStrokeStyle(4, 0xffcf70), 2);
      this.hud(this.label(480, 232, this.result, "28px", "#fff2d2"), 3);
      this.hud(this.label(480, 282, won ? "Enter  /  New run" : "Enter  /  Retry department", "18px", "#ffcf70"), 3);
    });
  }

  drawKnight(delta = 16) {
    const { x, y, body } = this.player;
    const dodging = this.action?.type === "dodge";
    const time = this.playTime;
    // The directory stays in screen space while its markers track world coordinates.
    this.directory.clear().fillStyle(0x51445c).fillRoundedRect(822, 5, 112, 38, 5);
    this.bossMeter.clear();
    const boss = this.enemies.find((enemy) => enemy.hp && enemy.spec.boss);
    if (boss) {
      this.bossMeter.fillStyle(0x302743).fillRoundedRect(287, 52, 386, 14, 5);
      this.bossMeter.fillStyle(0xec817e).fillRoundedRect(290, 55, 380 * boss.hp / boss.spec.hp, 8, 3);
    }
    const mark = (px, py, color, size) => this.directory.fillStyle(color)
      .fillCircle(829 + px / MARKET_WIDTH * 98, 10 + py / MARKET_HEIGHT * 28, size);
    mark(x, y, 0x8adecc, 3);
    for (const enemy of this.enemies) {
      if (enemy.hp) mark(enemy.sprite.x, enemy.sprite.y, 0xff987e, 2.5);
    }
    const roll = dodging ? Phaser.Math.Clamp(1 - (this.action.until - time) / DODGE_MS, 0, 1) : 0;
    const attacking = this.action?.type === "attack";
    const progress = attacking ? Phaser.Math.Clamp(1 - (this.action.until - time) / ATTACK_MS, 0, 1) : 0;
    const ease = 1 - Math.exp(-delta / 60);
    this.walkBlend = Phaser.Math.Linear(this.walkBlend, !this.action && body.speed > 1 ? 1 : 0, ease);
    this.stride += delta * 0.017 * this.walkBlend;
    const bob = Math.sin(this.stride) * this.walkBlend * 2.5;
    const tuck = Math.sin(Math.PI * roll);
    const strike = Math.sin(progress * Math.PI);
    this.effects.clear();
    this.swing.clear();
    this.blade.clear();
    this.shadow.setPosition(x, y).setDepth(y - 0.1);
    if (this.hp) {
      if (this.facing.x) this.knight.setFlipX(this.facing.x < 0);
      this.knight.setPosition(x + this.facing.x * strike * 6, y - 24 + bob - tuck * 10).setDepth(y)
        .setRotation(roll * Math.PI * 2 * (this.facing.x < 0 ? -1 : 1) + this.facing.x * strike * 0.14)
        .setScale(1.25 + tuck * 0.09, 1.25 - tuck * 0.28)
        .setAlpha(time < this.hurtUntil ? 0.73 + Math.sin(time / 32) * 0.25 : 1);
    }
    if (dodging) {
      for (let i = 1; i <= 3; i++) {
        this.effects.fillStyle(0xcff7e8, (4 - i) * 0.15 * tuck)
          .fillCircle(x - this.facing.x * i * 13, y - this.facing.y * i * 13, 12 - i);
      }
    }
    for (const enemy of this.enemies) {
      if (!enemy.hp) continue;
      const { sprite, art, shadow, state, spec, angle } = enemy;
      enemy.blend = Phaser.Math.Linear(enemy.blend, sprite.body.speed > 1 && !this.result ? 1 : 0, ease);
      enemy.stride += delta * (state === "charge" ? 0.034 : 0.018) * enemy.blend;
      const step = Math.sin(enemy.stride) * enemy.blend;
      const windup = state === "windup" ? Phaser.Math.Clamp(1 - (enemy.until - time) / spec.windup, 0, 1) : 0;
      const release = state === "strike" ? Math.max(0, 1 - (time - enemy.until + 570) / 220) : 0;
      const coil = windup - release * 0.8;
      const size = spec.artScale ?? (spec.boss ? 1.36 : 1);
      const heading = state === "chase" ? this.player.x - sprite.x : Math.cos(angle);
      if (Math.abs(heading) > 0.15) enemy.left = heading < 0;
      const hover = MACHINES[enemy.kind]?.form === "drone" ? 6 + Math.sin(time / 110) * 3 : 0;
      const rolling = state === "charge" && MACHINES[enemy.kind]?.form === "wheel";
      const hop = enemy.move === "stomp" ? Math.sin(windup * Math.PI / 2) * 14 : 0;
      art.setPosition(sprite.x - Math.cos(angle) * coil * 7, sprite.y - Math.abs(step) * 4 - hover - hop)
        .setDepth(sprite.y)
        .setRotation(rolling ? enemy.stride * Math.sign(Math.cos(angle) || 1)
          : step * 0.06 + Math.cos(angle) * (state === "charge" ? 0.18 : -coil * 0.13))
        .setScale(size * (1 + coil * 0.15), size * (1 - coil * 0.2));
      if (art.setFlipX) art.setFlipX(Boolean(enemy.left));
      shadow.setPosition(sprite.x, sprite.y).setDepth(sprite.y - 0.2).setScale(1 - Math.abs(step) * 0.1, 1);
      if (this.result) continue;
      if (state === "windup" || state === "scan") this.drawEnemyWarning(enemy, time, windup);
    }
    if (!this.hp) return;
    const side = this.knight.flipX ? -1 : 1;
    const facingAngle = this.facing.angle();
    const sweep = Phaser.Math.Easing.Sine.InOut(progress);
    const idle = -Math.PI / 2 + side * 0.26;
    const arc = facingAngle + side * SWING_HALF_ANGLE * (2 * sweep - 1);
    const blend = attacking ? Math.min(1, progress * 8, (1 - progress) * 7) : 0;
    const angle = idle + Phaser.Math.Angle.Wrap(arc - idle) * blend + this.knight.rotation;
    const hand = Phaser.Math.RotateAround({ x: this.knight.x + side * 7 * this.knight.scaleX * 2,
      y: this.knight.y + 2 * this.knight.scaleY * 2 },
      this.knight.x, this.knight.y, this.knight.rotation);
    const tipX = hand.x + Math.cos(angle) * (40 - tuck * 14);
    const tipY = hand.y + Math.sin(angle) * (40 - tuck * 14);
    this.blade.setDepth(y + 0.1);
    this.blade.lineStyle(9, 0x262034).lineBetween(hand.x, hand.y, tipX, tipY);
    this.blade.lineStyle(5, 0xcff1ff)
      .lineBetween(hand.x + Math.cos(angle) * 10, hand.y + Math.sin(angle) * 10, tipX, tipY);
    this.blade.lineStyle(5, 0xffcc6a)
      .lineBetween(hand.x + Math.sin(angle) * 7, hand.y - Math.cos(angle) * 7,
        hand.x - Math.sin(angle) * 7, hand.y + Math.cos(angle) * 7);
    if (attacking && blend > 0) {
      this.swing.lineStyle(7, 0xffdf94, (1 - progress) * blend * 0.75);
      this.swing.beginPath()
        .arc(hand.x, hand.y, 40, angle - side * Math.min(0.95, sweep * 2), angle, side < 0)
        .strokePath();
    }
  }

  drawEnemyWarning(enemy, time, progress) {
    const { x, y } = enemy.sprite;
    const { move, angle, spec, state } = enemy;
    const line = (direction, reach, width, color, alpha) => {
      const distance = this.coverDistance(x, y, direction, reach);
      this.effects.lineStyle(width, color, alpha)
        .lineBetween(x, y, x + Math.cos(direction) * distance, y + Math.sin(direction) * distance);
    };
    if (state === "scan") {
      const beam = this.scanAngle(enemy, time);
      line(beam, SCAN.reach, 14, 0xff554e, 0.47);
      line(beam, SCAN.reach, 4, 0xffe0a3, 0.95);
    } else if (move === "frost") {
      this.effects.lineStyle(3, 0x3776a7, 0.9).strokeCircle(enemy.target.x, enemy.target.y, 51);
      this.effects.fillStyle(0x73cfff, 0.42).fillCircle(enemy.target.x, enemy.target.y, 51 * progress);
    } else if (move === "slime" || move === "stomp") {
      this.effects.lineStyle(3, 0xca4a47, 0.85).strokeCircle(x, y, spec.range);
      this.effects.fillStyle(0xff785e, 0.18).fillCircle(x, y, spec.range * progress);
    } else if (["cashier", "nana", "burst", "ring"].includes(move)) {
      const angles = move === "cashier" ? [-SCAN.halfAngle, SCAN.halfAngle]
        : move === "nana" ? FAN : this.shotAngles(enemy);
      for (const offset of angles) line(angle + offset, spec.range, 3, 0xca4a47, 0.65);
    } else {
      line(angle, move === "rush" ? 215 : 150, 18, 0xca4a47, 0.35 + progress * 0.3);
    }
  }
}
