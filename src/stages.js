// Each encounter is anchored to open floor in its own department.
export const STAGES = [
  { name: "Grocery Rush", start: [480, 440], waves: [
    [["granny", 516, 180], ["slime", 302, 380]],
    [["nana", 350, 492], ["granny", 710, 440]],
    [["cartBoss", 650, 496]],
  ] },
  { name: "Produce Panic", start: [1260, 460], waves: [
    [["roller", 1180, 275], ["roller", 1380, 275]],
    [["nana", 1250, 176], ["slime", 1450, 300], ["roller", 1120, 345]],
    [["produceBoss", 1270, 294]],
  ] },
  { name: "Deep Freeze", start: [435, 885], waves: [
    [["freezer", 338, 670], ["slime", 526, 665]],
    [["freezer", 330, 815], ["freezer", 550, 830], ["roller", 440, 615]],
    [["frostBoss", 460, 625]],
  ] },
  { name: "Checkout Lockdown", start: [810, 540], waves: [
    [["cashier", 742, 290], ["drone", 940, 480]],
    [["drone", 924, 305], ["nana", 710, 440], ["cashier", 1010, 555]],
    [["registerBoss", 925, 345]],
  ] },
  { name: "Deli After Dark", start: [1350, 896], waves: [
    [["roller", 1510, 802], ["drone", 1170, 800]],
    [["granny", 1180, 716], ["freezer", 1500, 709], ["cashier", 1535, 900]],
    [["gobbler", 1390, 841]],
  ] },
];

export const MACHINES = {
  roller: { label: "Citrus Roller", color: 0xec9950, trim: 0xffdd72, form: "wheel" },
  freezer: { label: "Frost Sprite", color: 0x579dc5, trim: 0xc8f8ff, form: "crystal" },
  drone: { label: "Price Drone", color: 0x795cb9, trim: 0xffa6c0, form: "drone" },
  cartBoss: { label: "Cart Colossus", color: 0xc85b77, trim: 0xffc476, form: "cart" },
  produceBoss: { label: "The Melon Monarch", color: 0x41836b, trim: 0xfb9e95, form: "wheel" },
  frostBoss: { label: "Zero Below", color: 0x416bb4, trim: 0xc8f8ff, form: "crystal" },
  registerBoss: { label: "Register Prime", color: 0x655694, trim: 0xffb56d, form: "drone" },
};
