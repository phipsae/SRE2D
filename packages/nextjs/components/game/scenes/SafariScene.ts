import * as Phaser from "phaser";

export interface NPCInteractionEvent {
  npcId: string;
  npcName: string;
  position: { x: number; y: number };
}

export interface AnimalData {
  tokenId: number;
  animalType: AnimalType;
  fence: 1 | 2 | 3;
  nickname?: string;
}

export enum AnimalType {
  Buffalo = 0,
  Zebra = 1,
  Elephant = 2,
  Lion = 3,
  Giraffe = 4,
}

export class SafariScene extends Phaser.Scene {
  private player!: Phaser.GameObjects.Sprite;
  private ranger!: Phaser.GameObjects.Sprite;
  private truck!: Phaser.GameObjects.Sprite;
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private wasd!: {
    W: Phaser.Input.Keyboard.Key;
    A: Phaser.Input.Keyboard.Key;
    S: Phaser.Input.Keyboard.Key;
    D: Phaser.Input.Keyboard.Key;
  };
  private interactKey!: Phaser.Input.Keyboard.Key;
  private canInteract: boolean = false;
  private currentInteractTarget: "ranger" | "truck" | "mint-barn" | "monument" | "fence-2" | "fence-3" | null = null;
  private interactPrompt!: Phaser.GameObjects.Text;
  private playerSpeed: number = 200;

  // Contract Campus elements
  private constructionSign!: Phaser.GameObjects.Sprite;
  private constructionLabel!: Phaser.GameObjects.Text;
  private contractMonument!: Phaser.GameObjects.Sprite;
  private monumentLabel!: Phaser.GameObjects.Text;
  private mintBarn!: Phaser.GameObjects.Sprite;
  private mintBarnLabel!: Phaser.GameObjects.Text;
  private truckLabel!: Phaser.GameObjects.Text;
  private campusDeployed: boolean = false;
  private contractAddress: string = "";

  // Gate elements (blocks ranch access until contract deployed)
  private gateLeft!: Phaser.GameObjects.Sprite;
  private gateRight!: Phaser.GameObjects.Sprite;
  private gatePostLeft!: Phaser.GameObjects.Sprite;
  private gatePostRight!: Phaser.GameObjects.Sprite;
  private gateLabel!: Phaser.GameObjects.Text;
  private gateCollider!: Phaser.GameObjects.Rectangle;
  private gateOpen: boolean = false;

  // Fence areas (3 fences for different receivers)
  private fence1Area!: Phaser.GameObjects.Rectangle;
  private fence2Area!: Phaser.GameObjects.Rectangle;
  private fence3Area!: Phaser.GameObjects.Rectangle;
  private fence1Label!: Phaser.GameObjects.Text;
  private fence2Label!: Phaser.GameObjects.Text;
  private fence3Label!: Phaser.GameObjects.Text;

  // Animals in scene
  private animals: Map<number, Phaser.GameObjects.Sprite> = new Map();
  private animalLabels: Map<number, Phaser.GameObjects.Text> = new Map();

  // Truck initial position (for animation)
  private truckInitialX: number = 0;
  private truckInitialY: number = 0;

  // Event emitter for React communication
  private onNPCInteract?: (event: NPCInteractionEvent) => void;
  private keyboardEnabled: boolean = true;

  // Animal colors
  private readonly animalColors: Record<AnimalType, number> = {
    [AnimalType.Buffalo]: 0x8b4513,
    [AnimalType.Zebra]: 0xffffff,
    [AnimalType.Elephant]: 0x808080,
    [AnimalType.Lion]: 0xdaa520,
    [AnimalType.Giraffe]: 0xffd700,
  };

  constructor() {
    super({ key: "SafariScene" });
  }

  setKeyboardEnabled(enabled: boolean) {
    this.keyboardEnabled = enabled;
    if (this.input.keyboard) {
      this.input.keyboard.enabled = enabled;
    }
  }

  setNPCInteractHandler(handler: (event: NPCInteractionEvent) => void) {
    this.onNPCInteract = handler;
  }

  preload() {
    // Create all textures programmatically
    this.createPlayerTexture();
    this.createRangerTexture();
    this.createTruckTexture();
    this.createConstructionSignTexture();
    this.createContractMonumentTexture();
    this.createMintBarnTexture();
    this.createTileTextures();
    this.createAnimalTextures();
    this.createFenceTexture();
    this.createGateTextures();
  }

  private createPlayerTexture() {
    const graphics = this.make.graphics({ x: 0, y: 0 });

    // SpeedRunEthereum style character - teal pixel art runner!
    const teal = 0x5ba3a3; // Main teal color (from SE branding)
    const tealDark = 0x4a8b8b; // Darker teal for shading
    const skin = 0xe8d4c4; // Light skin tone

    // Hair (teal)
    graphics.fillStyle(teal);
    graphics.fillRect(10, 0, 12, 6);
    graphics.fillRect(8, 2, 4, 4);

    // Head/face
    graphics.fillStyle(skin);
    graphics.fillRect(10, 6, 12, 10);

    // Eyes
    graphics.fillStyle(0x2d5a5a); // Dark teal eyes
    graphics.fillRect(12, 9, 3, 3);
    graphics.fillRect(18, 9, 3, 3);

    // Smile
    graphics.fillStyle(0xe89b9b);
    graphics.fillRect(14, 13, 5, 2);

    // Body/shirt (teal)
    graphics.fillStyle(teal);
    graphics.fillRect(8, 16, 16, 10);

    // Shirt shading
    graphics.fillStyle(tealDark);
    graphics.fillRect(8, 16, 3, 10);

    // Arms (skin)
    graphics.fillStyle(skin);
    graphics.fillRect(4, 17, 4, 8); // Left arm
    graphics.fillRect(24, 17, 4, 8); // Right arm

    // Legs (teal pants)
    graphics.fillStyle(tealDark);
    graphics.fillRect(10, 26, 5, 6); // Left leg
    graphics.fillRect(17, 26, 5, 6); // Right leg

    // Shoes (darker)
    graphics.fillStyle(0x3d7a7a);
    graphics.fillRect(10, 30, 5, 2);
    graphics.fillRect(17, 30, 5, 2);

    graphics.generateTexture("player", 32, 32);
    graphics.destroy();
  }

  private createRangerTexture() {
    const graphics = this.make.graphics({ x: 0, y: 0 });
    // Ranger body (green uniform)
    graphics.fillStyle(0x228b22);
    graphics.fillRect(8, 10, 16, 18);
    // Ranger head
    graphics.fillStyle(0xdeb887);
    graphics.fillCircle(16, 8, 7);
    // Ranger hat (wide brim)
    graphics.fillStyle(0x8b4513);
    graphics.fillRect(4, 0, 24, 4);
    graphics.fillRect(10, 4, 12, 3);
    // Badge
    graphics.fillStyle(0xffd700);
    graphics.fillCircle(20, 16, 3);
    // Eyes
    graphics.fillStyle(0x333333);
    graphics.fillCircle(13, 7, 1);
    graphics.fillCircle(19, 7, 1);
    // Smile
    graphics.lineStyle(1, 0x333333);
    graphics.strokeRect(14, 10, 4, 1);
    graphics.generateTexture("ranger", 32, 32);
    graphics.destroy();
  }

  private createTruckTexture() {
    const g = this.make.graphics({ x: 0, y: 0 });

    // Truck bed (brown wooden)
    g.fillStyle(0x8b4513);
    g.fillRect(8, 20, 48, 24);

    // Truck cabin (red)
    g.fillStyle(0xcc3333);
    g.fillRect(0, 16, 16, 28);

    // Cabin roof
    g.fillStyle(0xaa2222);
    g.fillRect(0, 12, 16, 8);

    // Window
    g.fillStyle(0x87ceeb);
    g.fillRect(2, 18, 12, 8);

    // Wheels
    g.fillStyle(0x333333);
    g.fillCircle(10, 46, 6);
    g.fillCircle(46, 46, 6);

    // Wheel hubs
    g.fillStyle(0x888888);
    g.fillCircle(10, 46, 3);
    g.fillCircle(46, 46, 3);

    // Truck bed rails
    g.fillStyle(0x6b3e26);
    g.fillRect(8, 18, 2, 26);
    g.fillRect(54, 18, 2, 26);
    g.fillRect(30, 18, 2, 26);

    // "TRANSFER" text area (white background)
    g.fillStyle(0xffffff);
    g.fillRect(18, 28, 28, 10);

    g.generateTexture("truck", 64, 52);
    g.destroy();
  }

  private createConstructionSignTexture() {
    const g = this.make.graphics({ x: 0, y: 0 });

    // Sign post
    g.fillStyle(0x8b4513);
    g.fillRect(28, 40, 8, 24);

    // Sign board (orange/yellow)
    g.fillStyle(0xffa500);
    g.fillRect(4, 8, 56, 36);

    // Sign border
    g.lineStyle(3, 0x333333);
    g.strokeRect(4, 8, 56, 36);

    // Diagonal stripes (construction pattern)
    g.fillStyle(0x333333);
    for (let i = 0; i < 6; i++) {
      g.fillRect(8 + i * 10, 12, 4, 28);
    }

    // "UNDER CONSTRUCTION" hint - just use shapes
    g.fillStyle(0xffff00);
    g.fillRect(12, 20, 40, 12);

    g.generateTexture("construction_sign", 64, 64);
    g.destroy();
  }

  private createContractMonumentTexture() {
    const g = this.make.graphics({ x: 0, y: 0 });

    // Base platform
    g.fillStyle(0x696969);
    g.fillRect(8, 52, 48, 12);

    // Monument pillar (stone)
    g.fillStyle(0x808080);
    g.fillRect(16, 12, 32, 44);

    // Pillar top
    g.fillStyle(0x909090);
    g.fillRect(12, 8, 40, 8);

    // Contract symbol (document icon)
    g.fillStyle(0xffffff);
    g.fillRect(22, 20, 20, 26);

    // Document lines
    g.fillStyle(0x333333);
    g.fillRect(25, 26, 14, 2);
    g.fillRect(25, 32, 14, 2);
    g.fillRect(25, 38, 10, 2);

    // Ethereum diamond symbol at top
    g.fillStyle(0x627eea);
    g.beginPath();
    g.moveTo(32, 2);
    g.lineTo(40, 10);
    g.lineTo(32, 14);
    g.lineTo(24, 10);
    g.closePath();
    g.fillPath();

    g.generateTexture("contract_monument", 64, 64);
    g.destroy();
  }

  private createMintBarnTexture() {
    const g = this.make.graphics({ x: 0, y: 0 });

    // Barn body (red)
    g.fillStyle(0xcc3333);
    g.fillRect(8, 24, 48, 40);

    // Barn roof
    g.fillStyle(0x8b0000);
    g.beginPath();
    g.moveTo(4, 28);
    g.lineTo(32, 4);
    g.lineTo(60, 28);
    g.closePath();
    g.fillPath();

    // Roof trim
    g.fillStyle(0xffffff);
    g.fillRect(28, 8, 8, 4);

    // Barn door (large opening)
    g.fillStyle(0x654321);
    g.fillRect(20, 36, 24, 28);

    // Door arch
    g.fillStyle(0x8b4513);
    g.fillRect(20, 32, 24, 6);

    // Door cross pattern
    g.fillStyle(0x4a3219);
    g.fillRect(30, 36, 4, 28);
    g.fillRect(20, 48, 24, 4);

    // Hay/straw at bottom
    g.fillStyle(0xdaa520);
    g.fillRect(12, 58, 8, 6);
    g.fillRect(44, 58, 8, 6);

    // Windows
    g.fillStyle(0x87ceeb);
    g.fillRect(12, 28, 6, 6);
    g.fillRect(46, 28, 6, 6);

    // Window frames
    g.lineStyle(1, 0xffffff);
    g.strokeRect(12, 28, 6, 6);
    g.strokeRect(46, 28, 6, 6);

    g.generateTexture("mint_barn", 64, 64);
    g.destroy();
  }

  private createTileTextures() {
    // Grass tile (savanna)
    const grass = this.make.graphics({ x: 0, y: 0 });
    grass.fillStyle(0x90b060); // Savanna green
    grass.fillRect(0, 0, 32, 32);
    // Add grass detail
    grass.fillStyle(0xa0c070);
    grass.fillRect(5, 5, 3, 8);
    grass.fillRect(15, 10, 3, 10);
    grass.fillRect(25, 3, 3, 6);
    grass.fillRect(8, 20, 3, 7);
    grass.fillRect(22, 22, 3, 5);
    grass.generateTexture("grass", 32, 32);
    grass.destroy();

    // Dirt path
    const dirt = this.make.graphics({ x: 0, y: 0 });
    dirt.fillStyle(0xc4a35a);
    dirt.fillRect(0, 0, 32, 32);
    dirt.fillStyle(0xb8956e);
    dirt.fillCircle(8, 8, 3);
    dirt.fillCircle(24, 20, 4);
    dirt.fillCircle(16, 28, 2);
    dirt.generateTexture("dirt", 32, 32);
    dirt.destroy();

    // Tree
    const tree = this.make.graphics({ x: 0, y: 0 });
    // Trunk
    tree.fillStyle(0x8b4513);
    tree.fillRect(12, 24, 8, 16);
    // Foliage (acacia style - flat top)
    tree.fillStyle(0x228b22);
    tree.fillEllipse(16, 16, 28, 20);
    tree.fillStyle(0x2e8b2e);
    tree.fillEllipse(16, 12, 32, 16);
    tree.generateTexture("tree", 32, 40);
    tree.destroy();
  }

  private createAnimalTextures() {
    // Buffalo
    this.createBuffaloTexture();
    // Zebra
    this.createZebraTexture();
    // Elephant
    this.createElephantTexture();
    // Lion
    this.createLionTexture();
    // Giraffe
    this.createGiraffeTexture();
  }

  private createBuffaloTexture() {
    const g = this.make.graphics({ x: 0, y: 0 });
    // Body
    g.fillStyle(0x8b4513);
    g.fillEllipse(16, 20, 24, 16);
    // Head
    g.fillStyle(0x8b4513);
    g.fillEllipse(26, 16, 12, 10);
    // Horns
    g.fillStyle(0x333333);
    g.lineStyle(3, 0x333333);
    g.strokeCircle(22, 8, 6);
    g.strokeCircle(30, 8, 6);
    // Eye
    g.fillStyle(0xffffff);
    g.fillCircle(28, 15, 2);
    g.fillStyle(0x000000);
    g.fillCircle(28, 15, 1);
    // Legs
    g.fillStyle(0x6b3513);
    g.fillRect(8, 26, 4, 8);
    g.fillRect(18, 26, 4, 8);
    g.generateTexture("buffalo", 36, 36);
    g.destroy();
  }

  private createZebraTexture() {
    const g = this.make.graphics({ x: 0, y: 0 });
    // Body
    g.fillStyle(0xffffff);
    g.fillEllipse(16, 18, 20, 14);
    // Stripes
    g.fillStyle(0x000000);
    g.fillRect(8, 12, 3, 12);
    g.fillRect(14, 11, 3, 14);
    g.fillRect(20, 12, 3, 12);
    // Head
    g.fillStyle(0xffffff);
    g.fillEllipse(28, 14, 10, 8);
    // Head stripes
    g.fillStyle(0x000000);
    g.fillRect(26, 10, 2, 8);
    g.fillRect(30, 11, 2, 6);
    // Eye
    g.fillStyle(0x000000);
    g.fillCircle(30, 13, 1);
    // Mane
    g.fillStyle(0x000000);
    g.fillRect(22, 8, 8, 3);
    // Legs
    g.fillStyle(0xffffff);
    g.fillRect(8, 24, 3, 8);
    g.fillRect(18, 24, 3, 8);
    // Leg stripes
    g.fillStyle(0x000000);
    g.fillRect(8, 26, 3, 2);
    g.fillRect(8, 30, 3, 2);
    g.fillRect(18, 26, 3, 2);
    g.fillRect(18, 30, 3, 2);
    g.generateTexture("zebra", 36, 36);
    g.destroy();
  }

  private createElephantTexture() {
    const g = this.make.graphics({ x: 0, y: 0 });
    // Body
    g.fillStyle(0x808080);
    g.fillEllipse(16, 20, 26, 18);
    // Head
    g.fillStyle(0x808080);
    g.fillCircle(30, 14, 10);
    // Ear
    g.fillStyle(0x707070);
    g.fillEllipse(34, 10, 8, 12);
    // Trunk
    g.fillStyle(0x808080);
    g.lineStyle(5, 0x808080);
    g.beginPath();
    g.moveTo(34, 18);
    g.lineTo(38, 24);
    g.lineTo(36, 30);
    g.strokePath();
    // Eye
    g.fillStyle(0x000000);
    g.fillCircle(28, 12, 2);
    // Tusk
    g.fillStyle(0xfffff0);
    g.fillTriangle(30, 20, 28, 26, 32, 26);
    // Legs
    g.fillStyle(0x707070);
    g.fillRect(6, 28, 6, 10);
    g.fillRect(18, 28, 6, 10);
    g.generateTexture("elephant", 44, 40);
    g.destroy();
  }

  private createLionTexture() {
    const g = this.make.graphics({ x: 0, y: 0 });
    // Mane
    g.fillStyle(0xcd853f);
    g.fillCircle(24, 14, 12);
    // Body
    g.fillStyle(0xdaa520);
    g.fillEllipse(14, 20, 20, 12);
    // Face
    g.fillStyle(0xdaa520);
    g.fillCircle(24, 14, 8);
    // Eyes
    g.fillStyle(0x000000);
    g.fillCircle(22, 12, 2);
    g.fillCircle(28, 12, 2);
    // Nose
    g.fillStyle(0x8b4513);
    g.fillTriangle(25, 15, 23, 18, 27, 18);
    // Tail
    g.fillStyle(0xdaa520);
    g.lineStyle(3, 0xdaa520);
    g.beginPath();
    g.moveTo(4, 18);
    g.lineTo(0, 12);
    g.strokePath();
    // Tail tuft
    g.fillStyle(0xcd853f);
    g.fillCircle(0, 10, 3);
    // Legs
    g.fillStyle(0xdaa520);
    g.fillRect(8, 26, 4, 8);
    g.fillRect(18, 26, 4, 8);
    g.generateTexture("lion", 36, 36);
    g.destroy();
  }

  private createGiraffeTexture() {
    const g = this.make.graphics({ x: 0, y: 0 });
    // Neck
    g.fillStyle(0xffd700);
    g.fillRect(22, 4, 8, 24);
    // Neck spots
    g.fillStyle(0x8b4513);
    g.fillCircle(26, 10, 3);
    g.fillCircle(24, 18, 2);
    g.fillCircle(28, 24, 2);
    // Body
    g.fillStyle(0xffd700);
    g.fillEllipse(14, 28, 20, 12);
    // Body spots
    g.fillStyle(0x8b4513);
    g.fillCircle(10, 26, 3);
    g.fillCircle(18, 30, 2);
    g.fillCircle(8, 32, 2);
    // Head
    g.fillStyle(0xffd700);
    g.fillEllipse(26, 4, 8, 6);
    // Ossicones (horns)
    g.fillStyle(0x8b4513);
    g.fillRect(23, 0, 2, 4);
    g.fillRect(27, 0, 2, 4);
    g.fillCircle(24, 0, 2);
    g.fillCircle(28, 0, 2);
    // Eye
    g.fillStyle(0x000000);
    g.fillCircle(28, 4, 1);
    // Legs (long!)
    g.fillStyle(0xffd700);
    g.fillRect(6, 34, 4, 12);
    g.fillRect(16, 34, 4, 12);
    g.generateTexture("giraffe", 36, 48);
    g.destroy();
  }

  private createFenceTexture() {
    const g = this.make.graphics({ x: 0, y: 0 });
    // Fence posts and rails (wooden fence style)
    g.fillStyle(0x8b4513);
    // Vertical posts
    g.fillRect(0, 0, 6, 48);
    g.fillRect(42, 0, 6, 48);
    // Horizontal rails
    g.fillRect(0, 8, 48, 4);
    g.fillRect(0, 24, 48, 4);
    g.fillRect(0, 40, 48, 4);
    // Lighter wood grain
    g.fillStyle(0xa0522d);
    g.fillRect(2, 0, 2, 48);
    g.fillRect(44, 0, 2, 48);
    g.generateTexture("fence_section", 48, 48);
    g.destroy();
  }

  private createGateTextures() {
    // Gate post (tall wooden post)
    const post = this.make.graphics({ x: 0, y: 0 });
    post.fillStyle(0x654321); // Dark wood
    post.fillRect(0, 0, 16, 64);
    // Wood grain highlights
    post.fillStyle(0x8b4513);
    post.fillRect(2, 0, 4, 64);
    post.fillRect(10, 0, 4, 64);
    // Post cap
    post.fillStyle(0x4a3219);
    post.fillRect(-2, 0, 20, 8);
    // Decorative ring
    post.fillStyle(0x333333);
    post.fillRect(0, 12, 16, 4);
    post.fillRect(0, 52, 16, 4);
    post.generateTexture("gate_post", 16, 64);
    post.destroy();

    // Gate door (wooden gate that can swing open)
    const gate = this.make.graphics({ x: 0, y: 0 });
    // Main gate frame
    gate.fillStyle(0x8b4513);
    gate.fillRect(0, 0, 120, 48);
    // Horizontal rails
    gate.fillStyle(0x654321);
    gate.fillRect(0, 4, 120, 6);
    gate.fillRect(0, 20, 120, 6);
    gate.fillRect(0, 38, 120, 6);
    // Vertical slats
    for (let i = 0; i < 8; i++) {
      gate.fillStyle(0x8b4513);
      gate.fillRect(4 + i * 15, 0, 10, 48);
      // Wood grain
      gate.fillStyle(0xa0522d);
      gate.fillRect(6 + i * 15, 0, 3, 48);
    }
    // Cross brace (diagonal)
    gate.fillStyle(0x654321);
    gate.lineStyle(4, 0x654321);
    gate.beginPath();
    gate.moveTo(4, 44);
    gate.lineTo(116, 4);
    gate.strokePath();
    gate.generateTexture("gate_door", 120, 48);
    gate.destroy();
  }

  create() {
    // Create savanna background
    this.createBackground();

    // Create fences
    this.createFences();

    // Create the entrance gate (blocks access until contract deployed)
    this.createEntranceGate();

    // Create Safari Ranger NPC (to the left, below gate so player can interact before deployment)
    this.ranger = this.add.sprite(150, 520, "ranger").setScale(2.5);
    this.ranger.setData("id", "ranger-1");
    this.ranger.setData("name", "Safari Ranger");

    // Add idle animation to ranger
    this.tweens.add({
      targets: this.ranger,
      y: this.ranger.y - 3,
      duration: 2000,
      yoyo: true,
      repeat: -1,
      ease: "Sine.easeInOut",
    });

    // Create Contract Campus elements
    this.createContractCampus();

    // Create player (SpeedRunEthereum style character - nice and visible!)
    this.player = this.add.sprite(400, 550, "player").setScale(2.5);
    this.physics.world.enable(this.player);
    (this.player.body as Phaser.Physics.Arcade.Body).setCollideWorldBounds(true);

    // Add collision between player and gate
    this.physics.add.existing(this.gateCollider, true); // Static body
    this.physics.add.collider(this.player, this.gateCollider);

    // Create interact prompt (hidden by default)
    this.interactPrompt = this.add
      .text(400, 250, "Press E to talk", {
        fontSize: "16px",
        color: "#ffffff",
        backgroundColor: "#00000099",
        padding: { x: 10, y: 5 },
      })
      .setOrigin(0.5)
      .setVisible(false);

    // Setup input
    this.cursors = this.input.keyboard!.createCursorKeys();
    this.wasd = {
      W: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.W),
      A: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.A),
      S: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.S),
      D: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.D),
    };
    this.interactKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.E);

    // Add scene title
    this.add
      .text(400, 30, "Safari NFT Ranch", {
        fontSize: "28px",
        color: "#8B4513",
        fontStyle: "bold",
        stroke: "#FFD700",
        strokeThickness: 2,
      })
      .setOrigin(0.5);

    // Add instructions
    this.add
      .text(400, 570, "WASD or Arrow Keys to move", {
        fontSize: "14px",
        color: "#555555",
      })
      .setOrigin(0.5);
  }

  private createBackground() {
    // Savanna grass background
    for (let x = 0; x < 25; x++) {
      for (let y = 0; y < 19; y++) {
        this.add.image(x * 32 + 16, y * 32 + 16, "grass");
      }
    }

    // Dirt path in center
    for (let y = 8; y < 19; y++) {
      this.add.image(400, y * 32 + 16, "dirt");
      this.add.image(368, y * 32 + 16, "dirt");
      this.add.image(432, y * 32 + 16, "dirt");
    }

    // Add some trees for decoration
    const treePositions = [
      { x: 60, y: 80 },
      { x: 740, y: 100 },
      { x: 100, y: 500 },
      { x: 700, y: 480 },
      { x: 50, y: 300 },
      { x: 750, y: 320 },
    ];

    treePositions.forEach(pos => {
      this.add.image(pos.x, pos.y, "tree").setScale(1.5);
    });

    // Sky gradient effect at top
    const sky = this.add.graphics();
    sky.fillGradientStyle(0x87ceeb, 0x87ceeb, 0x90b060, 0x90b060, 1);
    sky.fillRect(0, 0, 800, 60);
  }

  private createFences() {
    // Fence 1 (Left - Player's wallet) - Larger fence
    this.fence1Area = this.add.rectangle(130, 300, 200, 180, 0x90b060, 0.3);
    this.fence1Area.setStrokeStyle(4, 0x228b22);

    // Draw fence posts around fence 1
    for (let i = 0; i < 5; i++) {
      this.add.image(40 + i * 48, 210, "fence_section").setScale(0.8);
      this.add.image(40 + i * 48, 390, "fence_section").setScale(0.8);
    }

    this.fence1Label = this.add
      .text(130, 195, "Your Wallet", {
        fontSize: "14px",
        color: "#FFFFFF",
        backgroundColor: "#228B22",
        padding: { x: 8, y: 4 },
      })
      .setOrigin(0.5);

    // Fence 2 (Top Right - Friend 1)
    this.fence2Area = this.add.rectangle(650, 150, 160, 100, 0x90b060, 0.3);
    this.fence2Area.setStrokeStyle(4, 0x4169e1);

    for (let i = 0; i < 4; i++) {
      this.add.image(580 + i * 48, 100, "fence_section").setScale(0.7);
      this.add.image(580 + i * 48, 200, "fence_section").setScale(0.7);
    }

    this.fence2Label = this.add
      .text(650, 88, "Friend #1", {
        fontSize: "12px",
        color: "#FFFFFF",
        backgroundColor: "#4169E1",
        padding: { x: 6, y: 3 },
      })
      .setOrigin(0.5);

    // Fence 3 (Bottom Right - Friend 2)
    this.fence3Area = this.add.rectangle(650, 350, 160, 100, 0x90b060, 0.3);
    this.fence3Area.setStrokeStyle(4, 0x9932cc);

    for (let i = 0; i < 4; i++) {
      this.add.image(580 + i * 48, 300, "fence_section").setScale(0.7);
      this.add.image(580 + i * 48, 400, "fence_section").setScale(0.7);
    }

    this.fence3Label = this.add
      .text(650, 288, "Friend #2", {
        fontSize: "12px",
        color: "#FFFFFF",
        backgroundColor: "#9932CC",
        padding: { x: 6, y: 3 },
      })
      .setOrigin(0.5);
  }

  /**
   * Create the entrance gate that blocks access to ranch until contract deployed
   */
  private createEntranceGate() {
    const gateY = 420;
    const gateCenterX = 400;

    // Gate posts (left and right)
    this.gatePostLeft = this.add.sprite(gateCenterX - 130, gateY, "gate_post").setScale(1.5);
    this.gatePostRight = this.add.sprite(gateCenterX + 130, gateY, "gate_post").setScale(1.5);

    // Gate doors (two halves that meet in the middle)
    this.gateLeft = this.add.sprite(gateCenterX - 65, gateY, "gate_door").setScale(1);
    this.gateLeft.setOrigin(1, 0.5); // Pivot from right edge for opening animation
    this.gateRight = this.add.sprite(gateCenterX + 65, gateY, "gate_door").setScale(1);
    this.gateRight.setOrigin(0, 0.5); // Pivot from left edge for opening animation
    this.gateRight.setFlipX(true); // Mirror the right gate

    // Invisible collision rectangle (blocks player from entering ranch)
    this.gateCollider = this.add.rectangle(gateCenterX, gateY, 800, 30, 0xff0000, 0);

    // Gate label - "Under Construction" before deployment
    this.gateLabel = this.add
      .text(gateCenterX, gateY - 50, "🚧 RANCH UNDER CONSTRUCTION 🚧", {
        fontSize: "16px",
        color: "#FFFFFF",
        backgroundColor: "#FFA500",
        padding: { x: 12, y: 6 },
      })
      .setOrigin(0.5);

    // Add fence sections extending from gate posts to edges
    for (let i = 0; i < 3; i++) {
      // Left side fence (from left edge to left post)
      this.add.image(40 + i * 48, gateY, "fence_section").setScale(0.8);
      // Right side fence (from right post to right edge)
      this.add.image(560 + i * 48, gateY, "fence_section").setScale(0.8);
    }
  }

  /**
   * Create the Contract Campus area (construction sign + deployed elements)
   * Positioned at the TOP of the ranch area so player can access after walking through gate
   */
  private createContractCampus() {
    const campusCenterX = 400;
    const campusCenterY = 120; // All the way up at the top of the game field

    // Construction Sign (shown before deployment) - placed at gate level
    this.constructionSign = this.add.sprite(campusCenterX, 480, "construction_sign").setScale(1.2);
    this.constructionSign.setData("id", "construction");
    this.constructionSign.setData("name", "Under Construction");

    this.constructionLabel = this.add
      .text(campusCenterX, 520, "Contract Not Deployed", {
        fontSize: "11px",
        color: "#FFFFFF",
        backgroundColor: "#FFA500",
        padding: { x: 6, y: 3 },
      })
      .setOrigin(0.5);

    // Contract Monument (center) - hidden initially, at top of ranch
    this.contractMonument = this.add.sprite(campusCenterX, campusCenterY, "contract_monument").setScale(1.5);
    this.contractMonument.setData("id", "monument-1");
    this.contractMonument.setData("name", "Contract Monument");
    this.contractMonument.setVisible(false);

    this.monumentLabel = this.add
      .text(campusCenterX, campusCenterY - 50, "CONTRACT", {
        fontSize: "11px",
        color: "#FFFFFF",
        backgroundColor: "#627EEA",
        padding: { x: 5, y: 2 },
      })
      .setOrigin(0.5)
      .setVisible(false);

    // Tokenization Station (left of monument) - hidden initially, at top of ranch
    this.mintBarn = this.add.sprite(campusCenterX - 130, campusCenterY + 10, "mint_barn").setScale(1.3);
    this.mintBarn.setData("id", "mint-barn");
    this.mintBarn.setData("name", "Tokenization Station");
    this.mintBarn.setVisible(false);

    this.mintBarnLabel = this.add
      .text(campusCenterX - 130, campusCenterY - 35, "TOKENIZE", {
        fontSize: "10px",
        color: "#FFFFFF",
        backgroundColor: "#CC3333",
        padding: { x: 4, y: 2 },
      })
      .setOrigin(0.5)
      .setVisible(false);

    // Transfer Truck (right of monument) - hidden initially, at top of ranch
    this.truck = this.add.sprite(campusCenterX + 130, campusCenterY + 15, "truck").setScale(1.3);
    this.truck.setData("id", "truck-1");
    this.truck.setData("name", "Transfer Truck");
    this.truck.setVisible(false);

    // Store initial truck position for animation
    this.truckInitialX = campusCenterX + 130;
    this.truckInitialY = campusCenterY + 15;

    this.truckLabel = this.add
      .text(campusCenterX + 130, campusCenterY - 30, "TRANSFER", {
        fontSize: "10px",
        color: "#FFFFFF",
        backgroundColor: "#CC3333",
        padding: { x: 4, y: 2 },
      })
      .setOrigin(0.5)
      .setVisible(false);
  }

  /**
   * Set the campus deployment state
   */
  setCampusDeployed(deployed: boolean, address?: string) {
    this.campusDeployed = deployed;
    if (address) {
      this.contractAddress = address;
    }

    // Toggle visibility
    this.constructionSign.setVisible(!deployed);
    this.constructionLabel.setVisible(!deployed);

    this.contractMonument.setVisible(deployed);
    this.monumentLabel.setVisible(deployed);
    this.mintBarn.setVisible(deployed);
    this.mintBarnLabel.setVisible(deployed);
    this.truck.setVisible(deployed);
    this.truckLabel.setVisible(deployed);

    // Handle gate opening/closing
    if (deployed && !this.gateOpen) {
      this.openGate();
    } else if (!deployed && this.gateOpen) {
      this.closeGate();
    }

    // Update monument label with address if deployed
    if (deployed && address) {
      this.monumentLabel.setText(`${address.slice(0, 8)}...`);

      // Add subtle animations to campus elements
      this.tweens.add({
        targets: this.contractMonument,
        y: this.contractMonument.y - 2,
        duration: 2000,
        yoyo: true,
        repeat: -1,
        ease: "Sine.easeInOut",
      });

      this.tweens.add({
        targets: this.truck,
        y: this.truck.y - 2,
        duration: 1500,
        yoyo: true,
        repeat: -1,
        ease: "Sine.easeInOut",
      });
    }
  }

  /**
   * Open the gate (called when contract is deployed)
   */
  private openGate() {
    this.gateOpen = true;

    // Completely destroy the collider to ensure player can pass
    if (this.gateCollider) {
      this.gateCollider.destroy();
    }

    // Animate left gate swinging open (rotate outward)
    this.tweens.add({
      targets: this.gateLeft,
      angle: -90,
      duration: 1000,
      ease: "Power2",
    });

    // Animate right gate swinging open (rotate outward)
    this.tweens.add({
      targets: this.gateRight,
      angle: 90,
      duration: 1000,
      ease: "Power2",
    });

    // Update label
    this.gateLabel.setText("🎉 WELCOME TO SAFARI RANCH 🎉");
    this.gateLabel.setStyle({ backgroundColor: "#228B22" });

    // Flash the label to celebrate
    this.tweens.add({
      targets: this.gateLabel,
      alpha: 0.5,
      duration: 300,
      yoyo: true,
      repeat: 3,
      onComplete: () => {
        this.gateLabel.setAlpha(1);
      },
    });
  }

  /**
   * Close the gate (called when contract is reset/undeployed)
   */
  private closeGate() {
    this.gateOpen = false;

    // Recreate the collider
    const gateY = 420;
    this.gateCollider = this.add.rectangle(400, gateY, 800, 30, 0xff0000, 0);
    this.physics.add.existing(this.gateCollider, true);
    this.physics.add.collider(this.player, this.gateCollider);

    // Animate gates closing
    this.tweens.add({
      targets: this.gateLeft,
      angle: 0,
      duration: 1000,
      ease: "Power2",
    });

    this.tweens.add({
      targets: this.gateRight,
      angle: 0,
      duration: 1000,
      ease: "Power2",
    });

    // Update label
    this.gateLabel.setText("🚧 RANCH UNDER CONSTRUCTION 🚧");
    this.gateLabel.setStyle({ backgroundColor: "#FFA500" });
  }

  /**
   * Check if campus is deployed
   */
  isCampusDeployed(): boolean {
    return this.campusDeployed;
  }

  /**
   * Spawn a new animal in a fence
   */
  spawnAnimal(data: AnimalData) {
    console.log("[SafariScene] spawnAnimal called:", data);

    // Check if an animal with this tokenId already exists - if so, skip (prevent duplicates)
    if (this.animals.has(data.tokenId)) {
      console.log("[SafariScene] Animal with tokenId", data.tokenId, "already exists, skipping duplicate spawn");
      return this.animals.get(data.tokenId);
    }

    const textureMap: Record<AnimalType, string> = {
      [AnimalType.Buffalo]: "buffalo",
      [AnimalType.Zebra]: "zebra",
      [AnimalType.Elephant]: "elephant",
      [AnimalType.Lion]: "lion",
      [AnimalType.Giraffe]: "giraffe",
    };

    const texture = textureMap[data.animalType];
    // 3 fence positions
    const fenceCenters: Record<number, { x: number; y: number }> = {
      1: { x: 130, y: 300 }, // Your wallet (left)
      2: { x: 650, y: 150 }, // Friend #1 (top right)
      3: { x: 650, y: 350 }, // Friend #2 (bottom right)
    };
    const fenceCenter = fenceCenters[data.fence] || fenceCenters[1];

    // Random position within fence
    const offsetX = Phaser.Math.Between(-60, 60);
    const offsetY = Phaser.Math.Between(-40, 40);

    // Start position (off screen or at spawn point)
    const startY = 600;
    const animal = this.add.sprite(fenceCenter.x + offsetX, startY, texture).setScale(1.2);
    animal.setData("tokenId", data.tokenId);
    animal.setData("animalType", data.animalType);
    animal.setData("fence", data.fence);

    this.animals.set(data.tokenId, animal);

    // Animate animal walking into fence
    this.tweens.add({
      targets: animal,
      y: fenceCenter.y + offsetY,
      duration: 1500,
      ease: "Power2",
      onComplete: () => {
        // Add idle animation
        this.tweens.add({
          targets: animal,
          x: animal.x + Phaser.Math.Between(-10, 10),
          duration: 2000 + Phaser.Math.Between(0, 1000),
          yoyo: true,
          repeat: -1,
          ease: "Sine.easeInOut",
        });
      },
    });

    // Add token ID label
    const label = this.add
      .text(animal.x, animal.y - 25, `#${data.tokenId}`, {
        fontSize: "10px",
        color: "#FFFFFF",
        backgroundColor: "#00000088",
        padding: { x: 4, y: 2 },
      })
      .setOrigin(0.5);

    // Store the label for later reference (e.g., during transfers)
    this.animalLabels.set(data.tokenId, label);

    // Keep label following animal
    this.tweens.add({
      targets: label,
      y: fenceCenter.y + offsetY - 25,
      duration: 1500,
      ease: "Power2",
    });

    return animal;
  }

  /**
   * Transfer an animal from one fence to another with truck animation
   */
  transferAnimal(tokenId: number, toFence: 1 | 2 | 3): Promise<void> {
    console.log("[SafariScene] transferAnimal called:", tokenId, "->", toFence, "animals in map:", this.animals.size);
    const animal = this.animals.get(tokenId);
    if (!animal) {
      console.warn("[SafariScene] Animal not found in map for tokenId:", tokenId);
      console.log("[SafariScene] Available tokenIds:", Array.from(this.animals.keys()));
      return Promise.resolve();
    }

    const currentFence = animal.getData("fence") as number;
    if (currentFence === toFence) return Promise.resolve();

    // Use truck animation for transfers
    return this.animateTruckTransfer(tokenId, currentFence as 1 | 2 | 3, toFence);
  }

  /**
   * Animate the truck to pick up an animal and deliver it to a new fence
   * Sequence: Truck → Fence 1 (pickup) → Destination (dropoff) → Return to initial position
   */
  private animateTruckTransfer(tokenId: number, fromFence: 1 | 2 | 3, toFence: 1 | 2 | 3): Promise<void> {
    return new Promise(resolve => {
      const animal = this.animals.get(tokenId);
      if (!animal) {
        resolve();
        return;
      }

      // Get the animal's label
      const animalLabel = this.animalLabels.get(tokenId);

      // Fence center positions
      const fenceCenters: Record<number, { x: number; y: number }> = {
        1: { x: 130, y: 300 }, // Your wallet (left)
        2: { x: 650, y: 150 }, // Friend #1 (top right)
        3: { x: 650, y: 350 }, // Friend #2 (bottom right)
      };

      const fromCenter = fenceCenters[fromFence];
      const toCenter = fenceCenters[toFence];
      const destinationOffsetX = Phaser.Math.Between(-40, 40);
      const destinationOffsetY = Phaser.Math.Between(-25, 25);

      // Stop current tweens on animal, label, and truck
      this.tweens.killTweensOf(animal);
      if (animalLabel) this.tweens.killTweensOf(animalLabel);
      this.tweens.killTweensOf(this.truck);
      this.tweens.killTweensOf(this.truckLabel);

      // Step 1: Truck drives to source fence (where the animal is)
      const step1_driveToPickup = () => {
        // Flip truck based on direction (going left)
        const goingLeft = fromCenter.x < this.truck.x;
        this.truck.setFlipX(goingLeft);

        this.tweens.add({
          targets: [this.truck, this.truckLabel],
          x: fromCenter.x,
          y: fromCenter.y - 30, // Park slightly above fence center
          duration: 1200,
          ease: "Power2",
          onComplete: step2_pickupAnimal,
        });
      };

      // Step 2: "Pick up" the animal (hide it and show on truck)
      const step2_pickupAnimal = () => {
        // Hide the animal and its label
        animal.setVisible(false);
        if (animalLabel) animalLabel.setVisible(false);

        // Small bounce effect to indicate pickup
        this.tweens.add({
          targets: this.truck,
          scaleX: this.truck.scaleX * 1.1,
          scaleY: this.truck.scaleY * 1.1,
          duration: 150,
          yoyo: true,
          onComplete: step3_driveToDestination,
        });
      };

      // Step 3: Truck drives to destination fence
      const step3_driveToDestination = () => {
        // Flip truck based on direction
        const goingLeft = toCenter.x < this.truck.x;
        this.truck.setFlipX(goingLeft);

        this.tweens.add({
          targets: [this.truck, this.truckLabel],
          x: toCenter.x,
          y: toCenter.y - 30, // Park slightly above fence center
          duration: 1500,
          ease: "Power2",
          onComplete: step4_dropoffAnimal,
        });
      };

      // Step 4: "Drop off" the animal at destination
      const step4_dropoffAnimal = () => {
        // Update animal data
        animal.setData("fence", toFence);

        // Position animal at destination with offset
        animal.setPosition(toCenter.x + destinationOffsetX, toCenter.y + destinationOffsetY);
        animal.setVisible(true);

        // Position and show the label at the new location
        if (animalLabel) {
          animalLabel.setPosition(toCenter.x + destinationOffsetX, toCenter.y + destinationOffsetY - 25);
          animalLabel.setVisible(true);
          animalLabel.setAlpha(0);
          this.tweens.add({
            targets: animalLabel,
            alpha: 1,
            duration: 300,
          });
        }

        // Small bounce effect to indicate dropoff
        this.tweens.add({
          targets: this.truck,
          scaleX: this.truck.scaleX * 0.95,
          scaleY: this.truck.scaleY * 0.95,
          duration: 150,
          yoyo: true,
          onComplete: step5_returnToBase,
        });

        // Add entrance animation for the animal
        animal.setAlpha(0);
        this.tweens.add({
          targets: animal,
          alpha: 1,
          duration: 300,
        });
      };

      // Step 5: Truck returns to initial position
      const step5_returnToBase = () => {
        // Flip truck based on direction (going back)
        const goingLeft = this.truckInitialX < this.truck.x;
        this.truck.setFlipX(goingLeft);

        this.tweens.add({
          targets: [this.truck, this.truckLabel],
          x: this.truckInitialX,
          y: this.truckInitialY,
          duration: 1200,
          ease: "Power2",
          onComplete: step6_resumeIdleAnimations,
        });

        // Also update label position
        this.tweens.add({
          targets: this.truckLabel,
          x: this.truckInitialX,
          y: this.truckInitialY - 45,
          duration: 1200,
          ease: "Power2",
        });
      };

      // Step 6: Resume idle animations
      const step6_resumeIdleAnimations = () => {
        // Reset truck flip
        this.truck.setFlipX(false);

        // Resume truck idle animation (subtle bounce)
        this.tweens.add({
          targets: this.truck,
          y: this.truck.y - 2,
          duration: 1500,
          yoyo: true,
          repeat: -1,
          ease: "Sine.easeInOut",
        });

        // Resume animal idle animation
        this.tweens.add({
          targets: animal,
          x: animal.x + Phaser.Math.Between(-10, 10),
          duration: 2000 + Phaser.Math.Between(0, 1000),
          yoyo: true,
          repeat: -1,
          ease: "Sine.easeInOut",
        });

        resolve();
      };

      // Start the animation sequence
      step1_driveToPickup();
    });
  }

  /**
   * Update fence labels with custom addresses
   */
  updateFenceLabels(fence1Label: string, fence2Label: string) {
    this.fence1Label.setText(fence1Label);
    this.fence2Label.setText(fence2Label);
  }

  /**
   * Get count of animals in each fence
   */
  getAnimalCounts(): { fence1: number; fence2: number } {
    let fence1 = 0;
    let fence2 = 0;
    this.animals.forEach(animal => {
      const fence = animal.getData("fence") as number;
      if (fence === 1) fence1++;
      else fence2++;
    });
    return { fence1, fence2 };
  }

  /**
   * Clear all animals from the scene (used when redeploying contract)
   */
  clearAnimals() {
    console.log("[SafariScene] Clearing all animals, count:", this.animals.size);
    this.animals.forEach(animal => {
      animal.destroy();
    });
    this.animals.clear();
  }

  update() {
    const body = this.player.body as Phaser.Physics.Arcade.Body;

    // Reset velocity
    body.setVelocity(0);

    // Don't process input if keyboard is disabled
    if (!this.keyboardEnabled) {
      return;
    }

    // Handle movement
    if (this.cursors.left.isDown || this.wasd.A.isDown) {
      body.setVelocityX(-this.playerSpeed);
      this.player.setFlipX(true);
    } else if (this.cursors.right.isDown || this.wasd.D.isDown) {
      body.setVelocityX(this.playerSpeed);
      this.player.setFlipX(false);
    }

    if (this.cursors.up.isDown || this.wasd.W.isDown) {
      body.setVelocityY(-this.playerSpeed);
    } else if (this.cursors.down.isDown || this.wasd.S.isDown) {
      body.setVelocityY(this.playerSpeed);
    }

    // Normalize diagonal movement
    body.velocity.normalize().scale(this.playerSpeed);

    // Check distance to ranger for interaction
    const distanceToRanger = Phaser.Math.Distance.Between(this.player.x, this.player.y, this.ranger.x, this.ranger.y);

    // Check distances to campus elements (only when deployed)
    const distanceToMonument = this.campusDeployed
      ? Phaser.Math.Distance.Between(this.player.x, this.player.y, this.contractMonument.x, this.contractMonument.y)
      : Infinity;

    const distanceToMintBarn = this.campusDeployed
      ? Phaser.Math.Distance.Between(this.player.x, this.player.y, this.mintBarn.x, this.mintBarn.y)
      : Infinity;

    const distanceToTruck = this.campusDeployed
      ? Phaser.Math.Distance.Between(this.player.x, this.player.y, this.truck.x, this.truck.y)
      : Infinity;

    // Check distances to friend fences (always available after deploy)
    const distanceToFence2 = this.campusDeployed
      ? Phaser.Math.Distance.Between(this.player.x, this.player.y, this.fence2Area.x, this.fence2Area.y)
      : Infinity;

    const distanceToFence3 = this.campusDeployed
      ? Phaser.Math.Distance.Between(this.player.x, this.player.y, this.fence3Area.x, this.fence3Area.y)
      : Infinity;

    // Check distance to construction sign (only when NOT deployed)
    const distanceToConstruction = !this.campusDeployed
      ? Phaser.Math.Distance.Between(this.player.x, this.player.y, this.constructionSign.x, this.constructionSign.y)
      : Infinity;

    // Determine which NPC is closest and in range
    const rangerInRange = distanceToRanger < 100;
    const monumentInRange = distanceToMonument < 70;
    const mintBarnInRange = distanceToMintBarn < 80;
    const truckInRange = distanceToTruck < 80;
    const fence2InRange = distanceToFence2 < 80;
    const fence3InRange = distanceToFence3 < 80;
    const constructionInRange = distanceToConstruction < 80;

    // Find the closest interactable
    interface InteractTarget {
      target: "ranger" | "truck" | "mint-barn" | "monument" | "fence-2" | "fence-3";
      distance: number;
      prompt: string;
      x: number;
      y: number;
    }

    const targets: InteractTarget[] = [];

    if (rangerInRange) {
      targets.push({
        target: "ranger",
        distance: distanceToRanger,
        prompt: "Press E to talk",
        x: this.ranger.x,
        y: this.ranger.y - 60,
      });
    }
    if (monumentInRange) {
      targets.push({
        target: "monument",
        distance: distanceToMonument,
        prompt: "Press E to view contract",
        x: this.contractMonument.x,
        y: this.contractMonument.y - 70,
      });
    }
    if (mintBarnInRange) {
      targets.push({
        target: "mint-barn",
        distance: distanceToMintBarn,
        prompt: "Press E to tokenize",
        x: this.mintBarn.x,
        y: this.mintBarn.y - 60,
      });
    }
    if (truckInRange) {
      targets.push({
        target: "truck",
        distance: distanceToTruck,
        prompt: "Press E to transfer",
        x: this.truck.x,
        y: this.truck.y - 50,
      });
    }
    if (fence2InRange) {
      targets.push({
        target: "fence-2",
        distance: distanceToFence2,
        prompt: "Press E to set address",
        x: this.fence2Area.x,
        y: this.fence2Area.y - 60,
      });
    }
    if (fence3InRange) {
      targets.push({
        target: "fence-3",
        distance: distanceToFence3,
        prompt: "Press E to set address",
        x: this.fence3Area.x,
        y: this.fence3Area.y - 60,
      });
    }

    // Handle construction sign separately (just shows a message, no real interaction)
    if (constructionInRange && targets.length === 0) {
      this.canInteract = false;
      this.interactPrompt.setText("Deploy your contract first!");
      this.interactPrompt.setPosition(this.constructionSign.x, this.constructionSign.y - 70);
      this.interactPrompt.setVisible(true);
      return;
    }

    if (targets.length > 0) {
      // Sort by distance and pick closest
      targets.sort((a, b) => a.distance - b.distance);
      const closest = targets[0];

      this.canInteract = true;
      this.currentInteractTarget = closest.target;
      this.interactPrompt.setText(closest.prompt);
      this.interactPrompt.setPosition(closest.x, closest.y);
      this.interactPrompt.setVisible(true);

      // Handle interaction
      if (Phaser.Input.Keyboard.JustDown(this.interactKey)) {
        this.triggerNPCInteraction();
      }
    } else {
      this.canInteract = false;
      this.currentInteractTarget = null;
      this.interactPrompt.setVisible(false);
    }
  }

  private triggerNPCInteraction() {
    if (!this.onNPCInteract || !this.currentInteractTarget) return;

    // Handle fence interactions (rectangles, not sprites)
    if (this.currentInteractTarget === "fence-2") {
      this.onNPCInteract({
        npcId: "fence-2",
        npcName: "Friend #1 Fence",
        position: { x: this.fence2Area.x, y: this.fence2Area.y },
      });
      // Visual feedback on fence label
      this.tweens.add({
        targets: this.fence2Label,
        scaleX: 1.2,
        scaleY: 1.2,
        duration: 100,
        yoyo: true,
      });
      return;
    }

    if (this.currentInteractTarget === "fence-3") {
      this.onNPCInteract({
        npcId: "fence-3",
        npcName: "Friend #2 Fence",
        position: { x: this.fence3Area.x, y: this.fence3Area.y },
      });
      // Visual feedback on fence label
      this.tweens.add({
        targets: this.fence3Label,
        scaleX: 1.2,
        scaleY: 1.2,
        duration: 100,
        yoyo: true,
      });
      return;
    }

    let npcSprite: Phaser.GameObjects.Sprite;

    switch (this.currentInteractTarget) {
      case "ranger":
        npcSprite = this.ranger;
        break;
      case "monument":
        npcSprite = this.contractMonument;
        break;
      case "mint-barn":
        npcSprite = this.mintBarn;
        break;
      case "truck":
        npcSprite = this.truck;
        break;
      default:
        return;
    }

    this.onNPCInteract({
      npcId: npcSprite.getData("id"),
      npcName: npcSprite.getData("name"),
      position: { x: npcSprite.x, y: npcSprite.y },
    });

    // Visual feedback
    this.tweens.add({
      targets: npcSprite,
      scaleX: npcSprite.scaleX * 1.1,
      scaleY: npcSprite.scaleY * 1.1,
      duration: 100,
      yoyo: true,
    });
  }
}
