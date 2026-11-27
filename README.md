# Turkey Game: Aisle Knight

A top-down supermarket prototype built with [Phaser](https://phaser.io/) and Vite.

## Get started

```sh
npm install
npm run dev
```

Open the local URL printed by Vite. Press **Enter** or click **Start** on the title
screen. Gameplay uses a keyboard:

| Action | Keys |
| --- | --- |
| Walk | WASD or arrow keys |
| Swing sword | J or Space |
| Dodge | K or Shift |
| Pause | Esc |

The pause menu lets you resume or return to the title. Use the mouse or
arrow keys and Enter; Esc resumes play.

Attack and dodge use the knight's last movement direction when standing still.
The knight avoids damage during the dodge roll. Shelves, produce bins, and
checkout counters block movement. Try the sword on the marked practice crates.
The camera follows you through grocery, produce, frozen foods, and bakery.
The directory in the upper-right marks your position and the remaining enemies.

Clear five departments in order. Each has two regular waves and a boss. HP
refills between departments. Follow the minimap to find the active wave.

| Department | Boss | Watch for |
| --- | --- | --- |
| Grocery Rush | Cart Colossus | A long charge and a wide stomp |
| Produce Panic | The Melon Monarch | A five-shot fan and a rolling charge |
| Deep Freeze | Zero Below | Marked freeze zones and radial shards |
| Checkout Lockdown | Register Prime | A sweeping scanner and spread shots |
| Deli After Dark | Deli Gobbler | Rushes, stomps, and radial bursts |

Citrus Rollers rush, Frost Sprites mark the floor under you, and Price Drones
back away and fire paired shots. Use cover to block ranged attacks and dodge
through slowing puddles. Press **Enter** after a loss to retry the department,
or after victory to start a new run.

## Production build

```sh
npm run build
npm run preview
```

The production site is generated in `dist/`.

## GitHub Pages

In the repository's **Settings → Pages**, set the source to **GitHub Actions**.
The Pages workflow builds and deploys the game on pushes to `main`. You can
also run it manually from the **Actions** tab.
