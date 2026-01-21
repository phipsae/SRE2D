# 🦁 Safari NFT Ranch - Tokenization Challenge

A gamified learning experience for the [SpeedRun Ethereum](https://speedrunethereum.com) **Tokenization Challenge**. Learn about ERC-721 NFTs by collecting unique safari animals and transferring them between fences (wallets)!

## What You'll Learn

- **Non-Fungible Tokens (NFTs)**: Each animal is unique, unlike identical coins
- **tokenId**: Every animal has a unique ID tag (#1, #2, #3...)
- **ownerOf()**: Query which fence (wallet) owns a specific animal
- **balanceOf()**: Count how many animals are in each fence
- **Minting**: Create new unique animals
- **Transfers**: Move specific animals between fences using their tokenId

## Features

- **🧑‍🌾 Safari Ranger NPC** - Chat with Ranger Rick who teaches you about NFTs using safari metaphors
- **📝 Fill-in-the-Blanks Editor** - Learn Solidity by completing ERC-721 code templates
- **🎮 2D Safari Ranch** - Watch animals appear in fences when you mint them
- **🔄 Transfer Animations** - See animals walk between fences when you transfer
- **✅ On-Chain Checkpoints** - Progress is validated on the actual blockchain
- **🔗 Full Web3 Integration** - Deploy real NFT contracts to a local testnet

## Tech Stack

| Layer | Technology |
|-------|------------|
| Game Engine | Phaser.js |
| UI Framework | Next.js 15 + React + Tailwind CSS |
| Code Editor | Monaco Editor |
| LLM | OpenAI API (optional, has offline fallback) |
| Blockchain | Foundry (Anvil) + wagmi/viem |
| Contracts | Scaffold-ETH 2 + OpenZeppelin |

## Quick Start

### 1. Start the local blockchain

```bash
yarn chain
```

This starts Anvil (local Ethereum node) at `http://localhost:8545`.

### 2. Deploy the contracts

In a new terminal:

```bash
yarn deploy
```

This deploys:
- `SafariNFT.sol` - An ERC-721 NFT collection for safari animals

### 3. Start the frontend

In a new terminal:

```bash
yarn start
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### 4. Play the game!

1. Connect your wallet (use one of the Anvil test accounts)
2. Click **"Start Adventure"** to enter the game
3. Walk to Ranger Rick (WASD keys) and press **E** to interact
4. Follow the quest to create and collect your own NFT animals!

## Game Flow

```
🌿 Welcome to Safari
    ↓
📚 Learn NFTs vs Fungible Tokens
    ↓
📜 Create Your Collection (ERC-721 contract)
    ↓
🚀 Deploy NFT Contract
    ↓
🦬 Mint Your First Animal (tokenId #1)
    ↓
🏷️ View Metadata (species, birth block, traits)
    ↓
🦓🐘 Mint More Animals (#2, #3...)
    ↓
🔄 Transfer Animal to Friend's Fence
    ↓
✅ Verify with ownerOf()
    ↓
🏆 Safari Master!
```

## Safari Animals

| Animal | Type ID | Emoji |
|--------|---------|-------|
| Buffalo | 0 | 🦬 |
| Zebra | 1 | 🦓 |
| Elephant | 2 | 🐘 |
| Lion | 3 | 🦁 |
| Giraffe | 4 | 🦒 |

## NFT Concepts via Safari Metaphors

| NFT Concept | Safari Metaphor |
|-------------|-----------------|
| `tokenId` | Each animal's unique ID tag |
| `ownerOf(tokenId)` | "Which fence is this animal in?" |
| `balanceOf(address)` | "How many animals are in this fence?" |
| `transferFrom` | Moving an animal between fences |
| `mint` | A new animal is born |
| `tokenURI` / metadata | Animal's species, traits, rarity |

## Optional: Enable AI-Powered Ranger

For smarter, context-aware Ranger responses:

1. Get an OpenAI API key from [platform.openai.com](https://platform.openai.com)
2. In the game, click "⚙️ Set API Key" in the header
3. Paste your API key (it's stored locally, never sent to our servers)

Without an API key, the Ranger uses pre-scripted responses that still guide you through the challenge.

## Project Structure

```
packages/
├── nextjs/                    # Frontend app
│   ├── app/
│   │   ├── page.tsx          # Landing page
│   │   └── game/page.tsx     # Main game page
│   ├── components/
│   │   ├── game/             # Phaser.js game components
│   │   │   └── scenes/
│   │   │       └── SafariScene.ts  # Safari ranch scene
│   │   ├── dialogue/         # NPC dialogue UI
│   │   └── editor/           # Monaco code editor
│   └── lib/
│       ├── llm/              # OpenAI integration
│       ├── challenges/       # Challenge definitions
│       └── checkpoints/      # Validation logic
└── foundry/                  # Smart contracts
    └── contracts/
        └── SafariNFT.sol     # ERC-721 NFT contract
```

## Commands

| Command | Description |
|---------|-------------|
| `yarn chain` | Start local Anvil blockchain |
| `yarn deploy` | Deploy contracts to local chain |
| `yarn start` | Start Next.js development server |
| `yarn compile` | Compile Solidity contracts |
| `yarn test` | Run contract tests |

## Credits

- Built with [Scaffold-ETH 2](https://scaffoldeth.io/)
- Based on the [SpeedRun Ethereum](https://speedrunethereum.com) Tokenization Challenge
- Game engine: [Phaser.js](https://phaser.io/)

## License

MIT
