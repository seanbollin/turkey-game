import Phaser from "phaser";

export default class GameScene extends Phaser.Scene {
  constructor() {
    super("GameScene");
  }

  create() {
    const { width, height } = this.scale;

    this.add
      .text(width / 2, height / 2 - 28, "Your game starts here", {
        color: "#f9fafb",
        fontFamily: "Arial, sans-serif",
        fontSize: "32px",
      })
      .setOrigin(0.5);

    this.add
      .text(width / 2, height / 2 + 22, "Click or tap to get started", {
        color: "#9ca3af",
        fontFamily: "Arial, sans-serif",
        fontSize: "18px",
      })
      .setOrigin(0.5);

    this.input.on("pointerdown", (pointer) => {
      const marker = this.add
        .circle(pointer.x, pointer.y, 12, 0x38bdf8)
        .setStrokeStyle(3, 0xf9fafb);

      this.tweens.add({
        targets: marker,
        scale: 1.8,
        alpha: 0,
        duration: 500,
        onComplete: () => marker.destroy(),
      });
    });
  }
}
