import Phaser from "phaser";
import GameScene from "./scenes/GameScene.js";
import "./style.css";

const config = {
  type: Phaser.AUTO,
  parent: "game",
  backgroundColor: "#111827",
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: 960,
    height: 540,
  },
  scene: [GameScene],
};

new Phaser.Game(config);
