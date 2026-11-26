import Phaser from "phaser";
import GameScene from "./scenes/GameScene.js";
import PauseScene from "./scenes/PauseScene.js";
import TitleScene from "./scenes/TitleScene.js";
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
  pixelArt: true,
  physics: { default: "arcade" },
  scene: [TitleScene, GameScene, PauseScene],
};

new Phaser.Game(config);
