import * as Phaser from "phaser";

export interface NPCInteractionEvent {
  npcId: string;
  npcName: string;
  position: { x: number; y: number };
}

export class MarketplaceScene extends Phaser.Scene {
  private player!: Phaser.GameObjects.Sprite;
  private merchant!: Phaser.GameObjects.Sprite;
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private wasd!: {
    W: Phaser.Input.Keyboard.Key;
    A: Phaser.Input.Keyboard.Key;
    S: Phaser.Input.Keyboard.Key;
    D: Phaser.Input.Keyboard.Key;
  };
  private interactKey!: Phaser.Input.Keyboard.Key;
  private interactionZone!: Phaser.GameObjects.Zone;
  private canInteract: boolean = false;
  private interactPrompt!: Phaser.GameObjects.Text;
  private playerSpeed: number = 200;

  // Event emitter for React communication
  private onNPCInteract?: (event: NPCInteractionEvent) => void;
  private keyboardEnabled: boolean = true;

  constructor() {
    super({ key: "MarketplaceScene" });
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
    // Create simple colored sprites programmatically
    this.createPlayerTexture();
    this.createMerchantTexture();
    this.createTileTextures();
  }

  private createPlayerTexture() {
    const graphics = this.make.graphics({ x: 0, y: 0 });
    // Player body (blue knight)
    graphics.fillStyle(0x4a90d9);
    graphics.fillRect(8, 8, 16, 20);
    // Player head
    graphics.fillStyle(0xf5d6ba);
    graphics.fillCircle(16, 6, 6);
    // Player eyes
    graphics.fillStyle(0x333333);
    graphics.fillCircle(14, 5, 1);
    graphics.fillCircle(18, 5, 1);
    graphics.generateTexture("player", 32, 32);
    graphics.destroy();
  }

  private createMerchantTexture() {
    const graphics = this.make.graphics({ x: 0, y: 0 });
    // Merchant body (purple robe)
    graphics.fillStyle(0x9b59b6);
    graphics.fillRect(8, 10, 16, 18);
    // Merchant head
    graphics.fillStyle(0xf5d6ba);
    graphics.fillCircle(16, 8, 7);
    // Merchant hat (wizard style)
    graphics.fillStyle(0x8e44ad);
    graphics.fillTriangle(16, -4, 6, 8, 26, 8);
    // Merchant beard
    graphics.fillStyle(0xcccccc);
    graphics.fillRect(12, 10, 8, 6);
    // Eyes
    graphics.fillStyle(0x333333);
    graphics.fillCircle(13, 7, 1);
    graphics.fillCircle(19, 7, 1);
    // Sparkle effect (small diamond)
    graphics.fillStyle(0xf1c40f);
    graphics.fillTriangle(28, 2, 26, 5, 30, 5);
    graphics.fillTriangle(28, 8, 26, 5, 30, 5);
    graphics.generateTexture("merchant", 32, 32);
    graphics.destroy();
  }

  private createTileTextures() {
    // Floor tile
    const floor = this.make.graphics({ x: 0, y: 0 });
    floor.fillStyle(0x2d2d44);
    floor.fillRect(0, 0, 32, 32);
    floor.fillStyle(0x3d3d54);
    floor.fillRect(1, 1, 30, 30);
    // Add subtle pattern
    floor.fillStyle(0x2d2d44);
    floor.fillRect(0, 15, 32, 2);
    floor.fillRect(15, 0, 2, 32);
    floor.generateTexture("floor", 32, 32);
    floor.destroy();

    // Wall tile
    const wall = this.make.graphics({ x: 0, y: 0 });
    wall.fillStyle(0x4a4a6a);
    wall.fillRect(0, 0, 32, 32);
    wall.fillStyle(0x5a5a7a);
    wall.fillRect(2, 2, 28, 28);
    wall.fillStyle(0x3a3a5a);
    wall.fillRect(0, 28, 32, 4);
    wall.generateTexture("wall", 32, 32);
    wall.destroy();

    // Market stall
    const stall = this.make.graphics({ x: 0, y: 0 });
    stall.fillStyle(0x8b4513);
    stall.fillRect(0, 16, 64, 32);
    stall.fillStyle(0xa0522d);
    stall.fillRect(2, 18, 60, 28);
    // Awning
    stall.fillStyle(0xc0392b);
    stall.fillRect(0, 0, 64, 16);
    stall.fillStyle(0xe74c3c);
    for (let i = 0; i < 4; i++) {
      stall.fillRect(i * 16, 0, 8, 16);
    }
    // Items on stall
    stall.fillStyle(0xf1c40f);
    stall.fillCircle(16, 24, 6);
    stall.fillStyle(0x3498db);
    stall.fillCircle(32, 24, 6);
    stall.fillStyle(0x2ecc71);
    stall.fillCircle(48, 24, 6);
    stall.generateTexture("stall", 64, 48);
    stall.destroy();
  }

  create() {
    // Create tilemap floor
    this.createFloor();

    // Create market stall behind merchant
    this.add.image(400, 200, "stall").setScale(2);

    // Create merchant NPC
    this.merchant = this.add.sprite(400, 280, "merchant").setScale(2);
    this.merchant.setData("id", "merchant-1");
    this.merchant.setData("name", "Mystical Token Merchant");

    // Add floating animation to merchant
    this.tweens.add({
      targets: this.merchant,
      y: this.merchant.y - 5,
      duration: 1500,
      yoyo: true,
      repeat: -1,
      ease: "Sine.easeInOut",
    });

    // Add glow effect to merchant
    const glowFx = this.merchant.preFX?.addGlow(0x9b59b6, 2, 0, false, 0.1, 16);
    if (glowFx) {
      this.tweens.add({
        targets: glowFx,
        outerStrength: 4,
        duration: 1000,
        yoyo: true,
        repeat: -1,
      });
    }

    // Create interaction zone around merchant
    this.interactionZone = this.add.zone(400, 280, 100, 100);
    this.physics.world.enable(this.interactionZone);
    (this.interactionZone.body as Phaser.Physics.Arcade.Body).setAllowGravity(false);

    // Create player
    this.player = this.add.sprite(400, 450, "player").setScale(2);
    this.physics.world.enable(this.player);
    (this.player.body as Phaser.Physics.Arcade.Body).setCollideWorldBounds(true);

    // Create interact prompt (hidden by default)
    this.interactPrompt = this.add
      .text(400, 350, "Press E to interact", {
        fontSize: "16px",
        color: "#ffffff",
        backgroundColor: "#000000aa",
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

    // Setup collision detection with interaction zone
    this.physics.add.overlap(this.player, this.interactionZone, this.handleNearMerchant, undefined, this);

    // Add scene title
    this.add
      .text(400, 50, "🏪 The Mystical Marketplace", {
        fontSize: "24px",
        color: "#f1c40f",
        fontStyle: "bold",
      })
      .setOrigin(0.5);

    // Add instructions
    this.add
      .text(400, 570, "WASD or Arrow Keys to move", {
        fontSize: "14px",
        color: "#888888",
      })
      .setOrigin(0.5);
  }

  private createFloor() {
    // Create a grid of floor tiles
    for (let x = 0; x < 25; x++) {
      for (let y = 0; y < 19; y++) {
        const isWall = y === 0 || y === 18 || x === 0 || x === 24;
        const texture = isWall ? "wall" : "floor";
        this.add.image(x * 32 + 16, y * 32 + 16, texture);
      }
    }
  }

  private handleNearMerchant() {
    this.canInteract = true;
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

    // Check distance to merchant for interaction
    const distance = Phaser.Math.Distance.Between(this.player.x, this.player.y, this.merchant.x, this.merchant.y);

    if (distance < 80) {
      this.canInteract = true;
      this.interactPrompt.setVisible(true);
      this.interactPrompt.setPosition(this.merchant.x, this.merchant.y - 60);

      // Handle interaction
      if (Phaser.Input.Keyboard.JustDown(this.interactKey)) {
        this.triggerNPCInteraction();
      }
    } else {
      this.canInteract = false;
      this.interactPrompt.setVisible(false);
    }
  }

  private triggerNPCInteraction() {
    if (this.onNPCInteract) {
      this.onNPCInteract({
        npcId: this.merchant.getData("id"),
        npcName: this.merchant.getData("name"),
        position: { x: this.merchant.x, y: this.merchant.y },
      });
    }

    // Visual feedback
    this.tweens.add({
      targets: this.merchant,
      scaleX: 2.2,
      scaleY: 2.2,
      duration: 100,
      yoyo: true,
    });
  }
}
