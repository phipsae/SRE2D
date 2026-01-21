export type CheckpointId =
  | "INTRO"
  | "NFT_VS_FUNGIBLE"
  | "CREATE_NFT"
  | "DEPLOY_NFT"
  | "MINT_FIRST"
  | "VIEW_METADATA"
  | "MINT_MORE"
  | "TRANSFER"
  | "CHECK_OWNER"
  | "COMPLETE";

export interface Checkpoint {
  id: CheckpointId;
  name: string;
  description: string;
  npcDialogue: string;
  completionMessage: string;
  requiresEditor: boolean;
  editorTemplate?: "NFT";
}

export const CHECKPOINTS: Checkpoint[] = [
  {
    id: "INTRO",
    name: "Welcome to the Ranch",
    description: "Meet the Safari Ranger",
    npcDialogue:
      "Welcome to the Safari Token Ranch, explorer! I'm Ranger Rick. Here, we tokenize real-world assets - our animals! Each animal becomes a unique digital token on the blockchain. Tokenization lets us prove ownership, track history, and trade assets securely. Ready to learn how to tokenize and trade these magnificent beasts?",
    completionMessage: "The explorer has joined the safari!",
    requiresEditor: false,
  },
  {
    id: "NFT_VS_FUNGIBLE",
    name: "Understanding Tokenization",
    description: "Learn how real assets become digital tokens",
    npcDialogue:
      "Let me explain tokenization. Imagine you have a dollar bill - any dollar is worth the same as another. That's 'fungible'. But each animal here is a unique asset! When we tokenize a Buffalo, it gets a unique ID, recorded traits, and verified ownership. That's 'non-fungible' - each token represents ONE specific asset. Tokenization brings real-world ownership to the blockchain!",
    completionMessage: "You understand tokenization!",
    requiresEditor: false,
  },
  {
    id: "CREATE_NFT",
    name: "Create Your Token Registry",
    description: "Write your ERC-721 tokenization contract",
    npcDialogue:
      "Time to create your token registry! An ERC-721 contract is like a digital asset registry - it tracks every tokenized animal with a unique ID, records who owns each one, and stores their attributes. Think of it as a decentralized ownership database. What will you name your registry?",
    completionMessage: "Your token registry is ready!",
    requiresEditor: true,
    editorTemplate: "NFT",
  },
  {
    id: "DEPLOY_NFT",
    name: "Deploy the Registry",
    description: "Deploy your tokenization contract to the blockchain",
    npcDialogue:
      "Excellent work on the contract! Now we deploy it to the blockchain. This makes your registry official - a permanent, immutable record. Once deployed, you can start tokenizing animals and recording their ownership on-chain forever.",
    completionMessage: "Your Token Registry is now live on-chain!",
    requiresEditor: false,
  },
  {
    id: "MINT_FIRST",
    name: "Tokenize Your First Animal",
    description: "Create your first tokenized asset",
    npcDialogue:
      "Now for the exciting part - tokenizing your first animal! When you 'mint' a token, you're creating a digital certificate of ownership for a real asset. Each tokenized animal gets a unique tokenId - like a serial number. Choose an animal and watch it become a blockchain-verified asset in your wallet!",
    completionMessage: "Your first animal has been tokenized!",
    requiresEditor: false,
  },
  {
    id: "VIEW_METADATA",
    name: "Token Certificates",
    description: "Understand tokenId and on-chain data",
    npcDialogue:
      "See that animal in your fence? Its token ID (#1) is like a digital certificate number. The contract stores all its data: species, name, when it was tokenized. Anyone can verify this information on-chain. This is the power of tokenization - transparent, verifiable ownership!",
    completionMessage: "You can read token data!",
    requiresEditor: false,
  },
  {
    id: "MINT_MORE",
    name: "Building Your Portfolio",
    description: "Tokenize more assets",
    npcDialogue:
      "One tokenized animal is nice, but a portfolio is better! Tokenize a few more animals. Each gets a new token ID: #2, #3, etc. Your 'balanceOf' shows how many tokens you own. In the real world, this could be art, real estate, or any unique asset!",
    completionMessage: "Your portfolio is growing!",
    requiresEditor: false,
  },
  {
    id: "TRANSFER",
    name: "Transferring Ownership",
    description: "Transfer a token to another wallet",
    npcDialogue:
      "Here's where tokenization shines! You can transfer ownership of a SPECIFIC asset by its tokenId. Unlike sending 'some amount' of currency, you're transferring a particular animal. Select a token and transfer it. The blockchain permanently records this ownership change!",
    completionMessage: "Ownership successfully transferred!",
    requiresEditor: false,
  },
  {
    id: "CHECK_OWNER",
    name: "Verifying Ownership",
    description: "Query ownerOf to verify who owns what",
    npcDialogue:
      "Want to verify who owns an asset? Use 'ownerOf(tokenId)' - it returns the owner's address. Try it on the animal you transferred. This is the magic of blockchain tokenization: anyone can verify ownership without trusting a central authority!",
    completionMessage: "You can verify ownership!",
    requiresEditor: false,
  },
  {
    id: "COMPLETE",
    name: "Tokenization Master",
    description: "Challenge complete!",
    npcDialogue:
      "Outstanding work, explorer! You've mastered asset tokenization! You learned that each token represents a unique asset, created an ERC-721 registry, tokenized animals with unique IDs, understood on-chain metadata, and transferred ownership between wallets. This same technology powers NFT art, real estate tokens, gaming items, and more. You're a true Tokenization Master!",
    completionMessage: "Challenge completed!",
    requiresEditor: false,
  },
];

export function getCheckpoint(id: CheckpointId): Checkpoint {
  return CHECKPOINTS.find(c => c.id === id) || CHECKPOINTS[0];
}

export function getNextCheckpoint(currentId: CheckpointId): CheckpointId | null {
  const currentIndex = CHECKPOINTS.findIndex(c => c.id === currentId);
  if (currentIndex === -1 || currentIndex === CHECKPOINTS.length - 1) {
    return null;
  }
  return CHECKPOINTS[currentIndex + 1].id;
}

export function getCheckpointProgress(currentId: CheckpointId): number {
  const currentIndex = CHECKPOINTS.findIndex(c => c.id === currentId);
  return Math.round(((currentIndex + 1) / CHECKPOINTS.length) * 100);
}
