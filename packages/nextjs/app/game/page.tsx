"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useAccount, useReadContract } from "wagmi";
import { DialogueBox, type Message } from "~~/components/dialogue/DialogueBox";
import { CodeEditor, SAFARI_NFT_TEMPLATE } from "~~/components/editor/CodeEditor";
import type { GameCanvasRef, NPCInteractionEvent } from "~~/components/game/GameCanvas";
import { AnimalType } from "~~/components/game/scenes/SafariScene";
import { MintDialog } from "~~/components/mint";
import { TerminalPanel } from "~~/components/terminal";
import { FenceAddressDialog, TransferDialog } from "~~/components/transfer";
import {
  CHECKPOINTS,
  type CheckpointId,
  getCheckpoint,
  getCheckpointProgress,
  getNextCheckpoint,
} from "~~/lib/challenges/tokenization";
import { type ChatMessage, chat, getOfflineResponse } from "~~/lib/llm/npcChat";

// Dynamic import for Phaser (client-side only)
const GameCanvas = dynamic(() => import("~~/components/game/GameCanvas").then(mod => mod.GameCanvas), {
  ssr: false,
  loading: () => <GameLoading />,
});

function GameLoading() {
  return (
    <div className="w-[800px] h-[600px] bg-emerald-950 rounded-lg flex items-center justify-center border-2 border-emerald-500/30">
      <div className="text-center">
        <div className="text-4xl mb-4 animate-pulse">🦁</div>
        <p className="text-emerald-300">Loading Safari Ranch...</p>
      </div>
    </div>
  );
}

interface MintedAnimal {
  tokenId: number;
  animalType: AnimalType;
  fence: 1 | 2 | 3;
  nickname: string;
}

// Storage key for persisting game state
const STORAGE_KEY = "safari-nft-game-state";

interface FriendAddresses {
  friend1: string;
  friend2: string;
}

// Default Anvil test addresses
const DEFAULT_FRIEND_ADDRESSES: FriendAddresses = {
  friend1: "0x70997970C51812dc3A010C7d01b50e0d17dc79C8", // Anvil #1
  friend2: "0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC", // Anvil #2
};

// Checkpoint order for progress comparison
const CHECKPOINT_ORDER: CheckpointId[] = [
  "INTRO",
  "NFT_VS_FUNGIBLE",
  "CREATE_NFT",
  "DEPLOY_NFT",
  "MINT_FIRST",
  "VIEW_METADATA",
  "MINT_MORE",
  "TRANSFER",
  "CHECK_OWNER",
  "COMPLETE",
];

// Helper to check if user has reached a required checkpoint
function hasReachedCheckpoint(current: CheckpointId, required: CheckpointId): boolean {
  return CHECKPOINT_ORDER.indexOf(current) >= CHECKPOINT_ORDER.indexOf(required);
}

// Hints for each checkpoint telling the user what to do next
const CHECKPOINT_HINTS: Record<CheckpointId, string> = {
  INTRO: "Talk to Ranger Rick to begin your adventure",
  NFT_VS_FUNGIBLE: "Talk to Ranger Rick to learn about tokens",
  CREATE_NFT: "Click 'Open Contract Editor' to create your registry",
  DEPLOY_NFT: "Fill in your collection details and click 'Compile & Deploy'",
  MINT_FIRST: "Walk to the Tokenization Station (barn) and mint your first animal",
  VIEW_METADATA: "Talk to Ranger Rick about your tokenized animal",
  MINT_MORE: "Mint more animals at the Tokenization Station",
  TRANSFER: "Walk to the Transfer Truck and send an animal to a friend",
  CHECK_OWNER: "Talk to Ranger Rick about ownership verification",
  COMPLETE: "Congratulations! You've completed all quests!",
};

interface SavedGameState {
  currentCheckpoint: CheckpointId;
  nftContractAddress: string | null;
  mintedAnimals: MintedAnimal[];
  nextTokenId: number;
  messages: Message[];
  apiKey: string;
  friendAddresses?: FriendAddresses;
}

// Load saved state from localStorage
function loadGameState(): Partial<SavedGameState> {
  if (typeof window === "undefined") return {};
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      // Convert message timestamps back to Date objects
      if (parsed.messages) {
        parsed.messages = parsed.messages.map((m: Message & { timestamp: string }) => ({
          ...m,
          timestamp: new Date(m.timestamp),
        }));
      }
      return parsed;
    }
  } catch (e) {
    console.error("Failed to load game state:", e);
  }
  return {};
}

// Check if contract was deployed via yarn deploy (foundry)
async function checkFoundryDeployment(): Promise<{ deployed: boolean; address?: string }> {
  try {
    const response = await fetch("/api/foundry-deploy");
    const result = await response.json();
    return result;
  } catch {
    return { deployed: false };
  }
}

// Save state to localStorage
function saveGameState(state: SavedGameState) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (e) {
    console.error("Failed to save game state:", e);
  }
}

// Animal type names (constant outside component to avoid recreation)
const animalTypeNames = ["Buffalo", "Zebra", "Elephant", "Lion", "Giraffe"];

export default function GamePage() {
  const { address, isConnected } = useAccount();
  const gameCanvasRef = useRef<GameCanvasRef>(null);
  const [isInitialized, setIsInitialized] = useState(false);

  // Load initial state from localStorage
  const [currentCheckpoint, setCurrentCheckpoint] = useState<CheckpointId>("INTRO");
  const [isDialogueOpen, setIsDialogueOpen] = useState(false);
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [apiKey, setApiKey] = useState("");
  const [showApiKeyInput, setShowApiKeyInput] = useState(false);

  // Compilation state
  const [isCompiling, setIsCompiling] = useState(false);
  const [compilationError, setCompilationError] = useState<string | null>(null);
  const [compilationSuccess, setCompilationSuccess] = useState(false);

  // Foundry deployment state
  const [isFoundryDeploying, setIsFoundryDeploying] = useState(false);
  const [foundryDeployError, setFoundryDeployError] = useState<string | null>(null);

  // Terminal state
  const [isTerminalExpanded, setIsTerminalExpanded] = useState(false);
  const [isAnvilRunning, setIsAnvilRunning] = useState(false);

  // NFT state
  const [nftContractAddress, setNftContractAddress] = useState<string | null>(null);
  const [mintedAnimals, setMintedAnimals] = useState<MintedAnimal[]>([]);
  const [nextTokenId, setNextTokenId] = useState(1);

  // Friend addresses for transfers
  const [friendAddresses, setFriendAddresses] = useState<FriendAddresses>(DEFAULT_FRIEND_ADDRESSES);

  // Read contract name and symbol dynamically
  const erc721NameAbi = [
    { type: "function", name: "name", inputs: [], outputs: [{ type: "string" }], stateMutability: "view" },
  ] as const;
  const erc721SymbolAbi = [
    { type: "function", name: "symbol", inputs: [], outputs: [{ type: "string" }], stateMutability: "view" },
  ] as const;

  const { data: contractName } = useReadContract({
    address: nftContractAddress as `0x${string}` | undefined,
    abi: erc721NameAbi,
    functionName: "name",
    query: { enabled: !!nftContractAddress },
  });

  const { data: contractSymbol } = useReadContract({
    address: nftContractAddress as `0x${string}` | undefined,
    abi: erc721SymbolAbi,
    functionName: "symbol",
    query: { enabled: !!nftContractAddress },
  });

  const checkpoint = getCheckpoint(currentCheckpoint);
  const progress = getCheckpointProgress(currentCheckpoint);

  // Load saved state on mount and check for foundry deployments
  useEffect(() => {
    const initializeState = async () => {
      const saved = loadGameState();
      if (saved.currentCheckpoint) setCurrentCheckpoint(saved.currentCheckpoint);
      if (saved.nftContractAddress) setNftContractAddress(saved.nftContractAddress);
      if (saved.mintedAnimals) setMintedAnimals(saved.mintedAnimals);
      if (saved.nextTokenId) setNextTokenId(saved.nextTokenId);
      if (saved.messages) setMessages(saved.messages);
      if (saved.apiKey) setApiKey(saved.apiKey);
      if (saved.friendAddresses) setFriendAddresses(saved.friendAddresses);

      // If no contract address in localStorage, check if one was deployed via yarn deploy
      if (!saved.nftContractAddress) {
        console.log("[Page] No saved contract, checking foundry deployment...");
        const foundryStatus = await checkFoundryDeployment();
        if (foundryStatus.deployed && foundryStatus.address) {
          console.log("[Page] Found foundry deployment:", foundryStatus.address);
          setNftContractAddress(foundryStatus.address);
          // Skip to mint checkpoint if contract exists
          if (
            !saved.currentCheckpoint ||
            saved.currentCheckpoint === "INTRO" ||
            saved.currentCheckpoint === "CREATE_NFT"
          ) {
            setCurrentCheckpoint("MINT_FIRST");
          }
        }
      }

      setIsInitialized(true);
    };

    initializeState();
  }, []);

  // Save state whenever it changes
  useEffect(() => {
    if (!isInitialized) return; // Don't save until we've loaded
    saveGameState({
      currentCheckpoint,
      nftContractAddress,
      mintedAnimals,
      nextTokenId,
      messages,
      apiKey,
      friendAddresses,
    });
  }, [
    isInitialized,
    currentCheckpoint,
    nftContractAddress,
    mintedAnimals,
    nextTokenId,
    messages,
    apiKey,
    friendAddresses,
  ]);

  // Restore animals in game scene after load
  const [animalsRestored, setAnimalsRestored] = useState(false);

  useEffect(() => {
    if (isInitialized && mintedAnimals.length > 0 && !animalsRestored) {
      // Poll until scene is ready, then spawn animals
      const checkAndSpawn = () => {
        if (gameCanvasRef.current?.isReady()) {
          console.log("[Page] Scene ready, spawning", mintedAnimals.length, "animals");
          mintedAnimals.forEach(animal => {
            console.log("[Page] Spawning animal:", animal);
            gameCanvasRef.current?.spawnAnimal({
              tokenId: animal.tokenId,
              animalType: animal.animalType,
              fence: animal.fence,
              nickname: animal.nickname,
            });
          });
          setAnimalsRestored(true);
          return true;
        }
        return false;
      };

      // Try immediately
      if (checkAndSpawn()) return;

      // Otherwise poll every 200ms
      const interval = setInterval(() => {
        if (checkAndSpawn()) {
          clearInterval(interval);
        }
      }, 200);

      return () => clearInterval(interval);
    }
  }, [isInitialized, mintedAnimals, animalsRestored]);

  // Restore campus state after load (if contract was deployed)
  const [campusRestored, setCampusRestored] = useState(false);

  useEffect(() => {
    if (isInitialized && nftContractAddress && !campusRestored) {
      const checkAndSetCampus = () => {
        if (gameCanvasRef.current?.isReady()) {
          console.log("[Page] Scene ready, setting campus deployed with address:", nftContractAddress);
          gameCanvasRef.current.setCampusDeployed(true, nftContractAddress);
          setCampusRestored(true);
          return true;
        }
        return false;
      };

      if (checkAndSetCampus()) return;

      const interval = setInterval(() => {
        if (checkAndSetCampus()) {
          clearInterval(interval);
        }
      }, 200);

      return () => clearInterval(interval);
    }
  }, [isInitialized, nftContractAddress, campusRestored]);

  // Dialog states
  const [isTransferDialogOpen, setIsTransferDialogOpen] = useState(false);
  const [isMintDialogOpen, setIsMintDialogOpen] = useState(false);
  const [isContractInfoOpen, setIsContractInfoOpen] = useState(false);
  const [isContractEditorOpen, setIsContractEditorOpen] = useState(false);
  const [contractCode, setContractCode] = useState<string | null>(null);
  const [isLoadingContract, setIsLoadingContract] = useState(false);
  const [isSavingContract, setIsSavingContract] = useState(false);
  const [contractSaveError, setContractSaveError] = useState<string | null>(null);
  const [isRedeploying, setIsRedeploying] = useState(false);
  const [redeployError, setRedeployError] = useState<string | null>(null);

  // Constructor parameters for redeployment
  const [nftCollectionName, setNftCollectionName] = useState("Safari Animals");
  const [nftSymbol, setNftSymbol] = useState("SAFARI");

  // Fence address editing state
  const [editingFence, setEditingFence] = useState<2 | 3 | null>(null);

  // Handle NPC interaction from game
  const handleNPCInteract = useCallback(
    (event: NPCInteractionEvent) => {
      switch (event.npcId) {
        case "truck-1":
          // Check if user has reached TRANSFER checkpoint
          if (!hasReachedCheckpoint(currentCheckpoint, "TRANSFER")) {
            const blockedMsg: Message = {
              role: "npc",
              content: `Hold on, explorer! Before you can transfer animals, you need to complete some earlier quests first. ${CHECKPOINT_HINTS[currentCheckpoint]}`,
              timestamp: new Date(),
            };
            setMessages(prev => [...prev, blockedMsg]);
            setIsDialogueOpen(true);
            return;
          }
          // Open transfer dialog
          setIsTransferDialogOpen(true);
          break;
        case "mint-barn":
          // Check if user has reached MINT_FIRST checkpoint
          if (!hasReachedCheckpoint(currentCheckpoint, "MINT_FIRST")) {
            const blockedMsg: Message = {
              role: "npc",
              content: `Not so fast, explorer! You need to set up your token registry before you can mint animals. ${CHECKPOINT_HINTS[currentCheckpoint]}`,
              timestamp: new Date(),
            };
            setMessages(prev => [...prev, blockedMsg]);
            setIsDialogueOpen(true);
            return;
          }
          // Open mint dialog
          setIsMintDialogOpen(true);
          break;
        case "monument-1":
          // Open contract info dialog
          setIsContractInfoOpen(true);
          break;
        case "fence-2":
          // Open fence address editor for Friend #1
          setEditingFence(2);
          break;
        case "fence-3":
          // Open fence address editor for Friend #2
          setEditingFence(3);
          break;
        case "ranger-1":
        default:
          // Open dialogue with ranger
          setIsDialogueOpen(true);

          // Add initial NPC greeting if no messages yet
          if (messages.length === 0) {
            const greeting = checkpoint.npcDialogue;
            setMessages([{ role: "npc", content: greeting, timestamp: new Date() }]);
            setChatHistory([{ role: "assistant", content: greeting }]);
          }
          break;
      }
    },
    [messages.length, checkpoint.npcDialogue, currentCheckpoint],
  );

  // Handle sending messages
  const handleSendMessage = useCallback(
    async (content: string) => {
      // Add player message
      const playerMessage: Message = { role: "player", content, timestamp: new Date() };
      setMessages(prev => [...prev, playerMessage]);

      const newChatHistory: ChatMessage[] = [...chatHistory, { role: "user", content }];
      setChatHistory(newChatHistory);

      setIsLoading(true);

      try {
        let response;

        if (apiKey) {
          // Use OpenAI API
          response = await chat(newChatHistory, currentCheckpoint, apiKey);
        } else {
          // Use offline responses
          response = getOfflineResponse(content, currentCheckpoint);
        }

        // Add NPC response
        const npcMessage: Message = { role: "npc", content: response.message, timestamp: new Date() };
        setMessages(prev => [...prev, npcMessage]);
        setChatHistory(prev => [...prev, { role: "assistant", content: response.message }]);

        // Check if we should advance the checkpoint
        if (response.shouldAdvanceCheckpoint) {
          const nextCheckpointId = getNextCheckpoint(currentCheckpoint);
          if (nextCheckpointId) {
            setCurrentCheckpoint(nextCheckpointId);
          }
        }

        // Check if we should open the editor
        if (response.shouldOpenEditor) {
          setTimeout(() => {
            setIsEditorOpen(true);
          }, 800);
        }
      } catch (error) {
        console.error("Chat error:", error);
        const errorMessage: Message = {
          role: "npc",
          content: "Hmm, my radio seems to have some interference. Try again, explorer!",
          timestamp: new Date(),
        };
        setMessages(prev => [...prev, errorMessage]);
      } finally {
        setIsLoading(false);
      }
    },
    [chatHistory, apiKey, currentCheckpoint],
  );

  // Handle compilation (deploy NFT contract) - NOW WITH REAL COMPILATION!
  const handleCompile = useCallback(
    async (code: string, values: Record<string, string>) => {
      setIsCompiling(true);
      setCompilationError(null);
      setCompilationSuccess(false);

      // Check for empty values first
      const hasEmptyValues = Object.values(values).some(v => !v || v.trim() === "");
      if (hasEmptyValues) {
        setCompilationError("Please fill in all the blank fields!");
        setIsCompiling(false);
        return;
      }

      try {
        // Call the real compile-deploy API
        const response = await fetch("/api/compile-deploy", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            code,
            contractName: "SafariNFT",
            constructorArgs: [values.collectionName, values.collectionSymbol],
          }),
        });

        const result = await response.json();

        if (!result.success) {
          // Handle specific error types
          if (result.error.includes("Cannot connect to Anvil")) {
            setCompilationError("Anvil not running! Run 'yarn chain' in another terminal first.");
          } else if (result.error === "Compilation failed") {
            setCompilationError(`Compilation error: ${result.details?.substring(0, 200) || "Unknown error"}`);
          } else {
            setCompilationError(result.error || "Deployment failed");
          }
          setIsCompiling(false);
          return;
        }

        // Success! Store the real deployed address
        setNftContractAddress(result.address);
        setCompilationSuccess(true);
        setIsCompiling(false);

        // Update the game campus to show deployed state
        if (gameCanvasRef.current) {
          gameCanvasRef.current.setCampusDeployed(true, result.address);
        }

        // Add success message with real address
        const deployMsg: Message = {
          role: "npc",
          content: `Excellent! Your token registry is now live at: ${result.address}\n\nYour Token Campus is ready! Walk to the Tokenization Station to create new tokens, or use the Transfer Truck to change ownership.`,
          timestamp: new Date(),
        };
        setMessages(prev => [...prev, deployMsg]);

        // Advance checkpoint after successful compilation
        setTimeout(() => {
          const targetCheckpoint =
            currentCheckpoint === "CREATE_NFT" ? "MINT_FIRST" : getNextCheckpoint(currentCheckpoint);
          if (targetCheckpoint) {
            setCurrentCheckpoint(targetCheckpoint as CheckpointId);

            const targetCp = getCheckpoint(targetCheckpoint as CheckpointId);
            const completionMsg: Message = {
              role: "npc",
              content: `Your collection "${values.collectionName || "Safari Animals"}" is now live on the blockchain! ${targetCp.npcDialogue}`,
              timestamp: new Date(),
            };
            setMessages(prev => [...prev, completionMsg]);
          }
          setIsEditorOpen(false);
        }, 1500);
      } catch (error) {
        console.error("Compile/deploy error:", error);
        setCompilationError("Network error - make sure the dev server and Anvil are running");
        setIsCompiling(false);
      }
    },
    [currentCheckpoint],
  );

  // Advance to next checkpoint
  const advanceCheckpoint = useCallback(() => {
    const nextCheckpointId = getNextCheckpoint(currentCheckpoint);
    if (nextCheckpointId) {
      setCurrentCheckpoint(nextCheckpointId);
      const nextCp = getCheckpoint(nextCheckpointId);
      const npcMessage: Message = {
        role: "npc",
        content: `${checkpoint.completionMessage} ${nextCp.npcDialogue}`,
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, npcMessage]);
    }
  }, [currentCheckpoint, checkpoint.completionMessage]);

  // Mint a new animal - NOW CALLS REAL CONTRACT!
  const [isMinting, setIsMinting] = useState(false);

  const handleMintAnimal = useCallback(
    async (animalType: AnimalType, customNickname?: string) => {
      if (!nftContractAddress) {
        const errorMsg: Message = {
          role: "npc",
          content:
            "You need to deploy your token registry first! Open the editor and compile your tokenization contract.",
          timestamp: new Date(),
        };
        setMessages(prev => [...prev, errorMsg]);
        return;
      }

      if (isMinting) return;
      setIsMinting(true);

      const nickname = customNickname || `${animalTypeNames[animalType]} #${nextTokenId}`;

      // Add pending message
      const pendingMsg: Message = {
        role: "npc",
        content: `Tokenizing "${nickname}" (${animalTypeNames[animalType]})... creating blockchain record!`,
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, pendingMsg]);

      try {
        const response = await fetch("/api/mint", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contractAddress: nftContractAddress,
            animalType,
            nickname,
          }),
        });

        const result = await response.json();

        if (!result.success) {
          const errorMsg: Message = {
            role: "npc",
            content: `Tokenization failed: ${result.error}. Make sure Anvil is running (yarn chain)!`,
            timestamp: new Date(),
          };
          setMessages(prev => [...prev, errorMsg]);
          setIsMinting(false);
          return;
        }

        const tokenId = result.tokenId;
        setNextTokenId(tokenId + 1);

        const newAnimal: MintedAnimal = {
          tokenId,
          animalType,
          fence: 1,
          nickname: result.nickname,
        };

        setMintedAnimals(prev => [...prev, newAnimal]);

        // Spawn in game
        if (gameCanvasRef.current) {
          gameCanvasRef.current.spawnAnimal({
            tokenId,
            animalType,
            fence: 1,
            nickname: newAnimal.nickname,
          });
        }

        // Add success message
        const npcMessage: Message = {
          role: "npc",
          content: `🎉 Tokenization complete! Your ${animalTypeNames[animalType]} is now Token #${tokenId}. The ownership is permanently recorded on the blockchain - you are the verified owner!`,
          timestamp: new Date(),
        };
        setMessages(prev => [...prev, npcMessage]);

        // Check if we should advance checkpoint
        if (currentCheckpoint === "MINT_FIRST" || currentCheckpoint === "DEPLOY_NFT") {
          advanceCheckpoint();
        } else if (currentCheckpoint === "VIEW_METADATA" && mintedAnimals.length >= 1) {
          advanceCheckpoint();
        } else if (currentCheckpoint === "MINT_MORE" && mintedAnimals.length >= 1) {
          advanceCheckpoint();
        }
      } catch (error) {
        console.error("Mint error:", error);
        const errorMsg: Message = {
          role: "npc",
          content: "Network error while minting. Make sure the dev server and Anvil are running!",
          timestamp: new Date(),
        };
        setMessages(prev => [...prev, errorMsg]);
      } finally {
        setIsMinting(false);
      }
    },
    [nftContractAddress, nextTokenId, currentCheckpoint, mintedAnimals.length, isMinting, advanceCheckpoint],
  );

  // Transfer an animal - NOW CALLS REAL CONTRACT!
  const [isTransferring, setIsTransferring] = useState(false);

  // Handler for the transfer dialog
  const handleTransferFromDialog = useCallback(
    async (tokenId: number, toFence: 2 | 3, toAddress: string) => {
      if (!nftContractAddress) {
        const errorMsg: Message = {
          role: "npc",
          content: "You need to deploy your contract first!",
          timestamp: new Date(),
        };
        setMessages(prev => [...prev, errorMsg]);
        return;
      }

      if (isTransferring) return;
      setIsTransferring(true);

      const animal = mintedAnimals.find(a => a.tokenId === tokenId);

      // Add pending message
      const pendingMsg: Message = {
        role: "npc",
        content: `🚚 Transferring ${animal?.nickname || `Animal #${tokenId}`} to ${toFence === 2 ? "Friend #1" : "Friend #2"}... calling transferFrom() on the blockchain!`,
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, pendingMsg]);

      try {
        const response = await fetch("/api/transfer", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contractAddress: nftContractAddress,
            tokenId,
            toAddress,
          }),
        });

        const result = await response.json();

        if (!result.success) {
          const errorMsg: Message = {
            role: "npc",
            content: `Transfer failed: ${result.error}`,
            timestamp: new Date(),
          };
          setMessages(prev => [...prev, errorMsg]);
          setIsTransferring(false);
          return;
        }

        // Update local state
        setMintedAnimals(prev => prev.map(a => (a.tokenId === tokenId ? { ...a, fence: toFence } : a)));

        // Animate in game
        if (gameCanvasRef.current) {
          gameCanvasRef.current.transferAnimal(tokenId, toFence);
        }

        // Add success message
        const npcMessage: Message = {
          role: "npc",
          content: `🎉 Transfer complete! ${animal?.nickname || `Animal #${tokenId}`} now belongs to ${toAddress.slice(0, 10)}... You no longer own this animal - they do!`,
          timestamp: new Date(),
        };
        setMessages(prev => [...prev, npcMessage]);

        // Advance checkpoint - transfer can advance from VIEW_METADATA, MINT_MORE, or TRANSFER
        if (
          currentCheckpoint === "TRANSFER" ||
          currentCheckpoint === "MINT_MORE" ||
          currentCheckpoint === "VIEW_METADATA"
        ) {
          advanceCheckpoint();
        }
      } catch (error) {
        console.error("Transfer error:", error);
        const errorMsg: Message = {
          role: "npc",
          content: "Network error while transferring. Make sure Anvil is running!",
          timestamp: new Date(),
        };
        setMessages(prev => [...prev, errorMsg]);
      } finally {
        setIsTransferring(false);
      }
    },
    [nftContractAddress, mintedAnimals, currentCheckpoint, isTransferring, advanceCheckpoint],
  );

  // Deploy using yarn deploy (Foundry) - kept for potential future use
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const _handleFoundryDeploy = useCallback(async () => {
    if (isFoundryDeploying) return;

    setIsFoundryDeploying(true);
    setFoundryDeployError(null);

    // Add pending message
    const pendingMsg: Message = {
      role: "npc",
      content: "Running yarn deploy... This compiles and deploys your SafariNFT contract using Foundry!",
      timestamp: new Date(),
    };
    setMessages(prev => [...prev, pendingMsg]);

    try {
      const response = await fetch("/api/foundry-deploy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });

      const result = await response.json();

      if (!result.success) {
        setFoundryDeployError(result.error || "Deployment failed");
        const errorMsg: Message = {
          role: "npc",
          content: `Deployment failed: ${result.error}. Make sure Anvil is running (yarn chain)!`,
          timestamp: new Date(),
        };
        setMessages(prev => [...prev, errorMsg]);
        setIsFoundryDeploying(false);
        return;
      }

      // Success! Store the deployed address
      setNftContractAddress(result.address);
      setIsFoundryDeploying(false);

      // Update the game campus to show deployed state
      if (gameCanvasRef.current) {
        gameCanvasRef.current.setCampusDeployed(true, result.address);
      }

      // Add success message
      const successMsg: Message = {
        role: "npc",
        content: `Excellent! SafariNFT deployed successfully at ${result.address}!\n\nYour Contract Campus is now open! Walk to the Mint Barn to create animals, or the Transfer Truck to send them to friends.`,
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, successMsg]);

      // Advance to mint checkpoint
      setCurrentCheckpoint("MINT_FIRST");
    } catch (error) {
      console.error("Foundry deploy error:", error);
      setFoundryDeployError("Network error - make sure the dev server is running");
      const errorMsg: Message = {
        role: "npc",
        content: "Network error during deployment. Make sure the dev server is running!",
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, errorMsg]);
      setIsFoundryDeploying(false);
    }
  }, [isFoundryDeploying]);

  // Handle deployment success from terminal
  const handleTerminalDeploySuccess = useCallback(
    (address: string) => {
      console.log("[Page] Terminal deploy success:", address);
      setNftContractAddress(address);

      // Update the game campus to show deployed state
      if (gameCanvasRef.current) {
        gameCanvasRef.current.setCampusDeployed(true, address);
      }

      // Add success message
      const successMsg: Message = {
        role: "npc",
        content: `Contract deployed at ${address}! Your Contract Campus is now open. Walk to the Mint Barn to create animals!`,
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, successMsg]);

      // Advance to mint checkpoint
      if (currentCheckpoint === "INTRO" || currentCheckpoint === "CREATE_NFT") {
        setCurrentCheckpoint("MINT_FIRST");
      }
    },
    [currentCheckpoint],
  );

  // Load contract code from file
  const loadContractCode = useCallback(async () => {
    setIsLoadingContract(true);
    try {
      const response = await fetch("/api/contract-file");
      const result = await response.json();
      if (result.success) {
        setContractCode(result.code);
      } else {
        console.error("Failed to load contract:", result.error);
      }
    } catch (error) {
      console.error("Error loading contract:", error);
    } finally {
      setIsLoadingContract(false);
    }
  }, []);

  // Save contract code to file
  const saveContractCode = useCallback(async (code: string) => {
    setIsSavingContract(true);
    setContractSaveError(null);
    try {
      const response = await fetch("/api/contract-file", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code }),
      });
      const result = await response.json();
      if (!result.success) {
        setContractSaveError(result.error || "Failed to save contract");
        return false;
      }
      return true;
    } catch (error) {
      console.error("Error saving contract:", error);
      setContractSaveError("Network error while saving");
      return false;
    } finally {
      setIsSavingContract(false);
    }
  }, []);

  // Redeploy the contract
  const handleRedeploy = useCallback(async () => {
    if (!contractCode) return;

    setIsRedeploying(true);
    setRedeployError(null);

    // First save the contract
    const saved = await saveContractCode(contractCode);
    if (!saved) {
      setIsRedeploying(false);
      return;
    }

    // Add pending message
    const pendingMsg: Message = {
      role: "npc",
      content: "Recompiling and redeploying your updated contract... This will create a new contract instance!",
      timestamp: new Date(),
    };
    setMessages(prev => [...prev, pendingMsg]);

    try {
      // Use the foundry deploy endpoint with constructor parameters
      const response = await fetch("/api/foundry-deploy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: nftCollectionName,
          symbol: nftSymbol,
        }),
      });

      const result = await response.json();

      if (!result.success) {
        setRedeployError(result.error || "Redeployment failed");
        const errorMsg: Message = {
          role: "npc",
          content: `Redeployment failed: ${result.error}. Check your contract for errors!`,
          timestamp: new Date(),
        };
        setMessages(prev => [...prev, errorMsg]);
        setIsRedeploying(false);
        return;
      }

      // Success! Update the contract address
      setNftContractAddress(result.address);

      // Clear minted animals since this is a new contract
      setMintedAnimals([]);
      setNextTokenId(1);

      // Update the game campus
      if (gameCanvasRef.current) {
        gameCanvasRef.current.setCampusDeployed(true, result.address);
        // Clear animals from scene
        gameCanvasRef.current.clearAnimals();
      }

      // Add success message
      const successMsg: Message = {
        role: "npc",
        content: `Contract redeployed at new address: ${result.address}!\n\nNote: This is a fresh contract instance. Previous tokens are still on the old contract, but you'll need to mint new ones on this updated contract.`,
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, successMsg]);

      setIsContractEditorOpen(false);
    } catch (error) {
      console.error("Redeploy error:", error);
      setRedeployError("Network error during redeployment");
      const errorMsg: Message = {
        role: "npc",
        content: "Network error during redeployment. Make sure Anvil is running!",
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, errorMsg]);
    } finally {
      setIsRedeploying(false);
    }
  }, [contractCode, saveContractCode, nftCollectionName, nftSymbol]);

  // Open contract editor
  const openContractEditor = useCallback(() => {
    setIsContractInfoOpen(false);
    setIsContractEditorOpen(true);
    loadContractCode();
  }, [loadContractCode]);

  // Keyboard handler for ESC
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (isContractEditorOpen) {
          setIsContractEditorOpen(false);
        } else if (isEditorOpen) {
          setIsEditorOpen(false);
        } else if (isDialogueOpen) {
          setIsDialogueOpen(false);
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isDialogueOpen, isEditorOpen, isContractEditorOpen]);

  // Animals in each fence
  const fence1Animals = mintedAnimals.filter(a => a.fence === 1);
  const fence2Animals = mintedAnimals.filter(a => a.fence === 2);
  const fence3Animals = mintedAnimals.filter(a => a.fence === 3);

  return (
    <div className="min-h-screen bg-gradient-to-b from-sky-900 via-emerald-950/40 to-slate-950 overflow-visible">
      {/* Header */}
      <header className="bg-slate-900/80 backdrop-blur-sm border-b border-emerald-500/20 sticky top-0 z-10 overflow-visible">
        <div className="container mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <h1 className="text-xl font-bold text-emerald-200">🦁 Safari Token Ranch - Asset Tokenization</h1>
          </div>

          <div className="flex items-center gap-4">
            {/* Progress */}
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-400">Progress:</span>
              <div className="w-32 h-2 bg-slate-700 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-emerald-500 to-yellow-500 transition-all duration-500"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <span className="text-sm text-emerald-300">{progress}%</span>
            </div>

            {/* API Key Toggle */}
            <button
              onClick={() => setShowApiKeyInput(!showApiKeyInput)}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-gray-300 rounded text-sm"
            >
              {apiKey ? "🔑 API Key Set" : "⚙️ Set API Key"}
            </button>

            {/* Wallet Status */}
            <div className="flex items-center gap-2">
              <div className={`w-2 h-2 rounded-full ${isConnected ? "bg-green-500" : "bg-red-500"}`} />
              <span className="text-sm text-gray-400">
                {isConnected ? `${address?.slice(0, 6)}...${address?.slice(-4)}` : "Not connected"}
              </span>
            </div>
          </div>
        </div>

        {/* API Key Input */}
        {showApiKeyInput && (
          <div className="border-t border-emerald-500/20 bg-slate-900/50 p-4">
            <div className="container mx-auto max-w-md">
              <label className="block text-sm text-gray-400 mb-2">
                OpenAI API Key (optional - enables smarter Ranger responses)
              </label>
              <input
                type="password"
                value={apiKey}
                onChange={e => setApiKey(e.target.value)}
                placeholder="sk-..."
                className="w-full bg-slate-800 border border-slate-600 rounded px-3 py-2 text-white text-sm"
              />
              <p className="text-xs text-gray-500 mt-1">Your key is stored locally and never sent to our servers.</p>
            </div>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        <div className="flex flex-col lg:flex-row gap-8 items-start justify-center">
          {/* Game Canvas */}
          <div className="relative">
            <GameCanvas
              ref={gameCanvasRef}
              onNPCInteract={handleNPCInteract}
              isPaused={
                isDialogueOpen ||
                isEditorOpen ||
                isTransferDialogOpen ||
                isMintDialogOpen ||
                isContractInfoOpen ||
                isContractEditorOpen ||
                editingFence !== null
              }
            />
          </div>

          {/* Side Panel */}
          <div className="w-full lg:w-80 space-y-4">
            {/* Current Quest */}
            <div className="bg-slate-900/90 backdrop-blur rounded-lg px-4 py-3 border border-emerald-500/30">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-yellow-400">📜</span>
                <span className="text-sm font-semibold text-emerald-200">Current Quest</span>
              </div>
              <p className="text-sm text-gray-300">{checkpoint.name}</p>
              <p className="text-xs text-gray-500 mt-1">{checkpoint.description}</p>
            </div>

            {/* Next Step Hint */}
            <div className="bg-amber-900/40 backdrop-blur rounded-lg px-4 py-3 border border-amber-500/40">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-amber-400">💡</span>
                <span className="text-sm font-semibold text-amber-200">Next Step</span>
              </div>
              <p className="text-sm text-amber-100">{CHECKPOINT_HINTS[currentCheckpoint]}</p>
            </div>

            {/* Quest Log */}
            <div className="bg-slate-900/80 backdrop-blur rounded-lg border border-emerald-500/20 p-4">
              <h2 className="text-lg font-bold text-emerald-200 mb-4 flex items-center gap-2">
                <span>📖</span> Quest Log
              </h2>

              <div className="space-y-2 max-h-64 overflow-y-auto">
                {CHECKPOINTS.map((cp, index) => {
                  const isCurrent = cp.id === currentCheckpoint;
                  const isPast = CHECKPOINTS.findIndex(c => c.id === currentCheckpoint) > index;

                  return (
                    <div
                      key={cp.id}
                      className={`flex items-center gap-3 p-2 rounded ${
                        isCurrent
                          ? "bg-emerald-900/50 border border-emerald-500/50"
                          : isPast
                            ? "opacity-50"
                            : "opacity-30"
                      }`}
                    >
                      <div
                        className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                          isPast
                            ? "bg-green-600 text-white"
                            : isCurrent
                              ? "bg-emerald-600 text-white"
                              : "bg-slate-700 text-gray-400"
                        }`}
                      >
                        {isPast ? "✓" : index + 1}
                      </div>
                      <span className={`text-sm ${isCurrent ? "text-white" : "text-gray-400"}`}>{cp.name}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Chain Status & Quick Actions */}
            <div className="bg-slate-900/80 backdrop-blur rounded-lg border border-emerald-500/20 p-4">
              {/* Chain Status */}
              <div className="flex items-center justify-between mb-3 pb-3 border-b border-slate-700">
                <h3 className="text-sm font-semibold text-gray-400">Chain Status</h3>
                <div className="flex items-center gap-2">
                  <div
                    className={`w-2 h-2 rounded-full ${isAnvilRunning ? "bg-green-500 animate-pulse" : "bg-red-500"}`}
                  />
                  <span className={`text-xs ${isAnvilRunning ? "text-green-400" : "text-red-400"}`}>
                    {isAnvilRunning ? "Anvil Running" : "Anvil Stopped"}
                  </span>
                </div>
              </div>

              <h3 className="text-sm font-semibold text-gray-400 mb-3">Quick Actions</h3>
              <div className="space-y-2">
                <button
                  onClick={() => setIsDialogueOpen(true)}
                  className="w-full py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded text-sm font-medium transition-colors"
                >
                  💬 Talk to Ranger
                </button>
                {checkpoint.requiresEditor && (
                  <button
                    onClick={() => setIsEditorOpen(true)}
                    className="w-full py-2 bg-amber-600 hover:bg-amber-500 text-white rounded text-sm font-medium transition-colors"
                  >
                    📝 Open Contract Editor
                  </button>
                )}
                <button
                  onClick={() => setIsTerminalExpanded(!isTerminalExpanded)}
                  className="w-full py-2 bg-slate-700 hover:bg-slate-600 text-white rounded text-sm font-medium transition-colors"
                >
                  🖥️ {isTerminalExpanded ? "Hide" : "Show"} Terminal
                </button>
                {!nftContractAddress && !isAnvilRunning && (
                  <p className="text-xs text-yellow-400 text-center py-1">
                    ⚠️ Start Anvil first (click Terminal → Start Chain)
                  </p>
                )}
                {foundryDeployError && <p className="text-xs text-red-400">{foundryDeployError}</p>}
                <button
                  onClick={async () => {
                    if (confirm("Reset all progress? This cannot be undone.")) {
                      // Reset server-side deployment state first
                      try {
                        await fetch("/api/foundry-deploy", { method: "DELETE" });
                      } catch (e) {
                        console.warn("Could not reset server state:", e);
                      }
                      // Clear client-side state
                      localStorage.removeItem(STORAGE_KEY);
                      window.location.reload();
                    }
                  }}
                  className="w-full py-2 bg-slate-700 hover:bg-red-600 text-gray-300 hover:text-white rounded text-sm font-medium transition-colors"
                >
                  🔄 Reset Progress
                </button>
              </div>
            </div>

            {/* Token Campus Info (after deployment) */}
            {nftContractAddress && (
              <div className="bg-slate-900/80 backdrop-blur rounded-lg border border-emerald-500/20 p-4">
                <h3 className="text-sm font-semibold text-emerald-300 mb-2">🏛️ Token Campus</h3>
                <p className="text-xs text-gray-400 mb-3">Your registry is live! Walk to the campus to interact:</p>
                <div className="space-y-2 text-xs">
                  <div className="flex items-center gap-2 text-gray-300">
                    <span className="text-lg">🏠</span>
                    <span>
                      <strong>Tokenization Station</strong> - Create new tokens
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-gray-300">
                    <span className="text-lg">🚚</span>
                    <span>
                      <strong>Transfer Truck</strong> - Change ownership
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-gray-300">
                    <span className="text-lg">📜</span>
                    <span>
                      <strong>Registry</strong> - View token info
                    </span>
                  </div>
                </div>
                <div className="mt-3 pt-3 border-t border-slate-700">
                  <p className="text-xs font-mono text-emerald-400 truncate" title={nftContractAddress}>
                    {nftContractAddress.slice(0, 20)}...
                  </p>
                </div>
              </div>
            )}

            {/* Animal Inventory */}
            {mintedAnimals.length > 0 && (
              <div className="bg-slate-900/80 backdrop-blur rounded-lg border border-emerald-500/20 p-4">
                {/* Your Animals */}
                <h3 className="text-sm font-semibold text-emerald-300 mb-2">🏠 Your Wallet ({fence1Animals.length})</h3>
                <div className="space-y-1 max-h-24 overflow-y-auto mb-3">
                  {fence1Animals.length === 0 ? (
                    <p className="text-xs text-gray-500 italic">No animals yet</p>
                  ) : (
                    fence1Animals.map(animal => (
                      <div key={animal.tokenId} className="flex items-center gap-2 bg-slate-800 p-2 rounded text-xs">
                        <span>{["🦬", "🦓", "🐘", "🦁", "🦒"][animal.animalType]}</span>
                        <span className="text-white">{animal.nickname}</span>
                        <span className="text-gray-500">#{animal.tokenId}</span>
                      </div>
                    ))
                  )}
                </div>

                {/* Friend #1 */}
                <h3 className="text-sm font-semibold text-blue-300 mb-2">👤 Friend #1 ({fence2Animals.length})</h3>
                <div className="space-y-1 max-h-16 overflow-y-auto mb-3">
                  {fence2Animals.length === 0 ? (
                    <p className="text-xs text-gray-500 italic">Empty</p>
                  ) : (
                    fence2Animals.map(animal => (
                      <div
                        key={animal.tokenId}
                        className="flex items-center gap-2 bg-slate-800/50 p-2 rounded text-xs text-gray-400"
                      >
                        <span>{["🦬", "🦓", "🐘", "🦁", "🦒"][animal.animalType]}</span>
                        <span>{animal.nickname}</span>
                        <span className="text-gray-600">#{animal.tokenId}</span>
                      </div>
                    ))
                  )}
                </div>

                {/* Friend #2 */}
                <h3 className="text-sm font-semibold text-purple-300 mb-2">👥 Friend #2 ({fence3Animals.length})</h3>
                <div className="space-y-1 max-h-16 overflow-y-auto">
                  {fence3Animals.length === 0 ? (
                    <p className="text-xs text-gray-500 italic">Empty</p>
                  ) : (
                    fence3Animals.map(animal => (
                      <div
                        key={animal.tokenId}
                        className="flex items-center gap-2 bg-slate-800/50 p-2 rounded text-xs text-gray-400"
                      >
                        <span>{["🦬", "🦓", "🐘", "🦁", "🦒"][animal.animalType]}</span>
                        <span>{animal.nickname}</span>
                        <span className="text-gray-600">#{animal.tokenId}</span>
                      </div>
                    ))
                  )}
                </div>

                {/* Transfer hint */}
                {fence1Animals.length > 0 && (
                  <div className="mt-3 pt-3 border-t border-slate-700">
                    <p className="text-xs text-amber-400">🚚 Walk to the Transfer Truck to send animals!</p>
                  </div>
                )}
              </div>
            )}

            {/* Contract Info */}
            {nftContractAddress && (
              <div className="bg-slate-900/80 backdrop-blur rounded-lg border border-emerald-500/20 p-4">
                <h3 className="text-sm font-semibold text-gray-400 mb-3">NFT Contract</h3>
                <div className="text-xs font-mono bg-slate-800 p-2 rounded">
                  <span className="text-gray-500">Address:</span>
                  <span className="text-emerald-400 ml-2">{nftContractAddress.slice(0, 10)}...</span>
                </div>
                <div className="text-xs mt-2 text-gray-500">Total Minted: {mintedAnimals.length}</div>
              </div>
            )}
          </div>
        </div>

        {/* Instructions */}
        <div className="mt-8 text-center text-gray-500 text-sm">
          <p>
            Walk to the Ranger and press <kbd className="px-2 py-1 bg-slate-800 rounded">E</kbd> to interact
          </p>
        </div>
      </main>

      {/* Dialogue Box */}
      {isDialogueOpen && (
        <DialogueBox
          npcName="Ranger Rick"
          messages={messages}
          onSendMessage={handleSendMessage}
          onClose={() => setIsDialogueOpen(false)}
          isLoading={isLoading}
          onOpenEditor={() => {
            setIsDialogueOpen(false);
            setIsEditorOpen(true);
          }}
          showEditorButton={checkpoint.requiresEditor}
        />
      )}

      {/* Code Editor */}
      {isEditorOpen && (
        <CodeEditor
          template={SAFARI_NFT_TEMPLATE}
          onCompile={handleCompile}
          onClose={() => setIsEditorOpen(false)}
          isCompiling={isCompiling}
          compilationError={compilationError}
          compilationSuccess={compilationSuccess}
        />
      )}

      {/* Transfer Dialog */}
      <TransferDialog
        isOpen={isTransferDialogOpen}
        onClose={() => setIsTransferDialogOpen(false)}
        animals={mintedAnimals}
        onTransfer={handleTransferFromDialog}
        isTransferring={isTransferring}
        friendAddresses={friendAddresses}
        onAddressesChange={setFriendAddresses}
      />

      {/* Fence Address Dialog */}
      {editingFence !== null && (
        <FenceAddressDialog
          isOpen={true}
          fenceNumber={editingFence}
          currentAddress={editingFence === 2 ? friendAddresses.friend1 : friendAddresses.friend2}
          onSave={address => {
            if (editingFence === 2) {
              setFriendAddresses({ ...friendAddresses, friend1: address });
            } else {
              setFriendAddresses({ ...friendAddresses, friend2: address });
            }
          }}
          onClose={() => setEditingFence(null)}
        />
      )}

      {/* Mint Dialog */}
      <MintDialog
        isOpen={isMintDialogOpen}
        onClose={() => setIsMintDialogOpen(false)}
        onMint={async (animalType, nickname) => {
          await handleMintAnimal(animalType as AnimalType, nickname);
        }}
        isMinting={isMinting}
        contractAddress={nftContractAddress}
        isFirstMint={mintedAnimals.length === 0}
      />

      {/* Contract Info Dialog */}
      {isContractInfoOpen && (
        <div
          className="fixed inset-0 bg-black/70 flex items-center justify-center z-50"
          onClick={() => setIsContractInfoOpen(false)}
        >
          <div
            className="bg-slate-900 rounded-xl border-2 border-blue-500/50 p-6 max-w-md w-full mx-4 shadow-2xl"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 mb-6">
              <div className="text-4xl">📜</div>
              <div>
                <h2 className="text-xl font-bold text-blue-400">Token Registry</h2>
                <p className="text-sm text-gray-400">Your deployed tokenization contract</p>
              </div>
            </div>

            <div className="space-y-4">
              <div className="bg-slate-800 rounded-lg p-4">
                <h3 className="text-sm font-semibold text-gray-300 mb-2">Registry Address</h3>
                <p className="font-mono text-xs text-emerald-400 break-all">
                  {nftContractAddress || "Not deployed yet"}
                </p>
              </div>

              <div className="bg-slate-800 rounded-lg p-4">
                <h3 className="text-sm font-semibold text-gray-300 mb-2">Registry Info</h3>
                <div className="space-y-1 text-sm text-gray-400">
                  <div>
                    Name: <span className="text-white">{contractName || "Loading..."}</span>
                  </div>
                  <div>
                    Symbol: <span className="text-white">{contractSymbol || "Loading..."}</span>
                  </div>
                  <div>
                    Tokens Issued: <span className="text-white">{mintedAnimals.length}</span>
                  </div>
                  <div>
                    Standard: <span className="text-white">ERC-721</span>
                  </div>
                </div>
              </div>

              <div className="bg-blue-900/30 border border-blue-500/30 rounded-lg p-4">
                <h3 className="text-sm font-semibold text-blue-300 mb-2">🎓 What is a Token Registry?</h3>
                <p className="text-xs text-blue-200 leading-relaxed">
                  This is your tokenization smart contract - a permanent registry on the blockchain. Every animal you
                  tokenize is recorded here with a unique token ID. Anyone can verify ownership by querying this
                  registry!
                </p>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={openContractEditor}
                  className="flex-1 py-2 bg-amber-600 hover:bg-amber-500 text-white rounded-lg transition-colors flex items-center justify-center gap-2"
                >
                  <span>📝</span> Edit Contract
                </button>
                <button
                  onClick={() => setIsContractInfoOpen(false)}
                  className="flex-1 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg transition-colors"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Contract Editor Dialog */}
      {isContractEditorOpen && (
        <div
          className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          onKeyDown={e => e.stopPropagation()}
          onKeyUp={e => e.stopPropagation()}
        >
          <div className="bg-slate-900 rounded-xl shadow-2xl w-full max-w-6xl h-[90vh] border border-amber-500/30 overflow-hidden flex flex-col">
            {/* Header */}
            <div className="bg-gradient-to-r from-amber-900/50 to-orange-900/50 px-6 py-4 border-b border-amber-500/30 flex items-center justify-between shrink-0">
              <div>
                <h2 className="text-lg font-bold text-amber-200 flex items-center gap-2">
                  <span>📝</span>
                  Edit SafariNFT Contract
                </h2>
                <p className="text-sm text-amber-400">Modify your contract and redeploy to update the on-chain code</p>
              </div>
              <button
                onClick={() => setIsContractEditorOpen(false)}
                className="text-gray-400 hover:text-white transition-colors p-2"
              >
                ✕
              </button>
            </div>

            <div className="flex-1 flex overflow-hidden">
              {/* Left: Info Panel */}
              <div className="w-72 border-r border-slate-700 p-4 overflow-y-auto shrink-0 bg-slate-950/50">
                <h3 className="text-sm font-semibold text-amber-300 mb-4 flex items-center gap-2">
                  <span>ℹ️</span>
                  Contract Info
                </h3>

                <div className="space-y-4">
                  <div className="bg-slate-800 rounded-lg p-3">
                    <h4 className="text-xs font-semibold text-gray-400 mb-1">Current Address</h4>
                    <p className="font-mono text-xs text-emerald-400 break-all">
                      {nftContractAddress || "Not deployed"}
                    </p>
                  </div>

                  <div className="bg-slate-800 rounded-lg p-3">
                    <h4 className="text-xs font-semibold text-gray-400 mb-1">Tokens Minted</h4>
                    <p className="text-white">{mintedAnimals.length}</p>
                  </div>

                  {/* Constructor Parameters */}
                  <div className="bg-slate-800 rounded-lg p-3">
                    <h4 className="text-xs font-semibold text-gray-400 mb-2">Constructor Parameters</h4>
                    <div className="space-y-2">
                      <div>
                        <label className="text-xs text-gray-500 block mb-1">Collection Name</label>
                        <input
                          type="text"
                          value={nftCollectionName}
                          onChange={e => setNftCollectionName(e.target.value)}
                          onKeyDown={e => e.stopPropagation()}
                          onKeyUp={e => e.stopPropagation()}
                          placeholder="Safari Animals"
                          className="w-full bg-slate-700 border border-slate-600 rounded px-2 py-1.5 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-amber-500"
                        />
                      </div>
                      <div>
                        <label className="text-xs text-gray-500 block mb-1">Symbol</label>
                        <input
                          type="text"
                          value={nftSymbol}
                          onChange={e => setNftSymbol(e.target.value.toUpperCase())}
                          onKeyDown={e => e.stopPropagation()}
                          onKeyUp={e => e.stopPropagation()}
                          placeholder="SAFARI"
                          maxLength={10}
                          className="w-full bg-slate-700 border border-slate-600 rounded px-2 py-1.5 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-amber-500 uppercase"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="bg-amber-900/30 border border-amber-500/30 rounded-lg p-3">
                    <h4 className="text-xs font-semibold text-amber-300 mb-2">⚠️ Important</h4>
                    <p className="text-xs text-amber-200 leading-relaxed">
                      Redeploying creates a <strong>new contract</strong> at a new address. Existing tokens on the old
                      contract will remain there.
                    </p>
                  </div>

                  {/* Error display */}
                  {(contractSaveError || redeployError) && (
                    <div className="bg-red-900/30 border border-red-500/50 rounded-lg p-3">
                      <p className="text-red-400 text-xs font-medium">❌ Error</p>
                      <p className="text-red-300 text-xs mt-1">{contractSaveError || redeployError}</p>
                    </div>
                  )}
                </div>

                {/* Actions */}
                <div className="mt-6 space-y-2">
                  <button
                    onClick={handleRedeploy}
                    disabled={isRedeploying || isSavingContract || !contractCode}
                    className="w-full py-3 bg-amber-600 hover:bg-amber-500 disabled:bg-gray-700 disabled:cursor-not-allowed text-white rounded-lg font-semibold transition-colors flex items-center justify-center gap-2"
                  >
                    {isRedeploying ? (
                      <>
                        <span className="animate-spin">⚙️</span>
                        Redeploying...
                      </>
                    ) : isSavingContract ? (
                      <>
                        <span className="animate-spin">💾</span>
                        Saving...
                      </>
                    ) : (
                      <>
                        <span>🚀</span>
                        Save & Redeploy
                      </>
                    )}
                  </button>

                  <button
                    onClick={() => setIsContractEditorOpen(false)}
                    className="w-full py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </div>

              {/* Right: Code Editor */}
              <div className="flex-1 overflow-hidden relative">
                {isLoadingContract ? (
                  <div className="absolute inset-0 flex items-center justify-center bg-slate-900">
                    <div className="text-center">
                      <div className="text-4xl mb-4 animate-pulse">📄</div>
                      <p className="text-gray-400">Loading contract...</p>
                    </div>
                  </div>
                ) : contractCode !== null ? (
                  <textarea
                    value={contractCode}
                    onChange={e => setContractCode(e.target.value)}
                    onKeyDown={e => e.stopPropagation()}
                    onKeyUp={e => e.stopPropagation()}
                    className="w-full h-full bg-slate-950 text-emerald-300 font-mono text-sm p-4 resize-none focus:outline-none"
                    spellCheck={false}
                  />
                ) : (
                  <div className="absolute inset-0 flex items-center justify-center bg-slate-900">
                    <div className="text-center">
                      <div className="text-4xl mb-4">❌</div>
                      <p className="text-red-400">Failed to load contract</p>
                      <button
                        onClick={loadContractCode}
                        className="mt-4 px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded"
                      >
                        Retry
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Terminal Panel */}
      <TerminalPanel
        isExpanded={isTerminalExpanded}
        onToggleExpand={() => setIsTerminalExpanded(!isTerminalExpanded)}
        onDeploySuccess={handleTerminalDeploySuccess}
        onAnvilStatusChange={setIsAnvilRunning}
      />

      {/* Spacer for terminal */}
      <div className={isTerminalExpanded ? "h-80" : "h-12"} />
    </div>
  );
}
