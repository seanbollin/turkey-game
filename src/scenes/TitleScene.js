import Phaser from "phaser";
import knightUrl from "../aisle-knight.svg?no-inline";
import { loadEnemyArt } from "../enemyArt.js";

export const CONTROLS = "WASD / Arrows  Move     J / Space  Attack     K / Shift  Dodge";

export default class TitleScene extends Phaser.Scene {
  constructor() {
    super("TitleScene");
  }

  preload() {
    this.load.svg("aisle-knight", knightUrl);
    if (!this.textures.exists("enemy-granny")) loadEnemyArt(this.load);
  }

  create() {
    const { width, height } = this.scale;
    const center = width / 2;
    this.add.rectangle(center, height / 2, width, height, 0x211b31);
    this.add.rectangle(center, 247, 660, 362, 0x352943).setStrokeStyle(4, 0x60516a);
    this.add.image(center, 158, "aisle-knight").setScale(2);
    const label = (y, text, fontSize, color) =>
      this.add.text(center, y, text, { fontFamily: "monospace", fontSize, color }).setOrigin(0.5);
    label(239, "TURKEY GAME", "48px", "#fff2d2");
    label(287, "AISLE KNIGHT", "24px", "#8adecc");
    const start = label(362, "[ Enter / Click to start ]", "20px", "#ffcf70")
      .setInteractive({ useHandCursor: true });
    label(466, CONTROLS, "17px", "#fff2d2");

    const enterMarket = () => this.scene.start("GameScene");
    start.once("pointerdown", enterMarket);
    this.input.keyboard.once("keydown-ENTER", enterMarket);
    this.events.once("shutdown", () => this.input.keyboard.off("keydown-ENTER", enterMarket));
  }
}
