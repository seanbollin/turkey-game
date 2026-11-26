import Phaser from "phaser";

export default class PauseScene extends Phaser.Scene {
  constructor() {
    super("PauseScene");
  }

  create() {
    const { width, height } = this.scale;
    const x = width / 2;
    const y = height / 2;
    this.add.rectangle(x, y, width, height, 0x171320, 0.72).setInteractive();
    this.add.rectangle(x, y, 420, 256, 0x302743).setStrokeStyle(3, 0xffcf70);
    const label = (offset, text, fontSize) =>
      this.add.text(x, y + offset, text, { fontFamily: "monospace", fontSize, color: "#fff2d2" })
        .setOrigin(0.5);
    label(-76, "PAUSED", "32px");

    const options = [
      { label: label(-12, "Resume", "20px"), run: () => {
        this.scene.resume("GameScene");
        this.scene.stop();
      } },
      { label: label(34, "Return to Title", "20px"), run: () => {
        this.scene.stop("GameScene");
        this.scene.start("TitleScene");
      } },
    ];
    label(87, "↑/↓ Select   Enter Confirm   Esc Resume", "13px");

    let selected = 0;
    let leaving = false;
    const select = (index) => {
      selected = index;
      options.forEach(({ label: item }, i) => item.setColor(i === selected ? "#ffcf70" : "#fff2d2"));
    };
    const choose = (index) => {
      if (leaving) return;
      leaving = true;
      options[index].run();
    };
    options.forEach(({ label: item }, i) => {
      item.setInteractive({ useHandCursor: true })
        .on("pointerover", () => select(i))
        .on("pointerdown", () => choose(i));
    });
    select(0);

    const onKey = (event) => {
      if (event.repeat) return;
      if (event.code === "Escape") choose(0);
      else if (event.code === "ArrowUp" || event.code === "ArrowDown") select(1 - selected);
      else if (event.code === "Enter") choose(selected);
    };
    this.input.keyboard.on("keydown", onKey);
    this.events.once("shutdown", () => this.input.keyboard.off("keydown", onKey));
  }
}
