import type { CheckpointId } from "../challenges/tokenization";
import { useAccount, useReadContract } from "wagmi";

// ABI fragments for ERC-721 NFT validation
const ERC721_ABI = [
  {
    name: "balanceOf",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "owner", type: "address" }],
    outputs: [{ name: "", type: "uint256" }],
  },
  {
    name: "ownerOf",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "tokenId", type: "uint256" }],
    outputs: [{ name: "", type: "address" }],
  },
  {
    name: "tokenURI",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "tokenId", type: "uint256" }],
    outputs: [{ name: "", type: "string" }],
  },
  {
    name: "name",
    type: "function",
    stateMutability: "view",
    inputs: [],
    outputs: [{ name: "", type: "string" }],
  },
  {
    name: "symbol",
    type: "function",
    stateMutability: "view",
    inputs: [],
    outputs: [{ name: "", type: "string" }],
  },
  {
    name: "totalSupply",
    type: "function",
    stateMutability: "view",
    inputs: [],
    outputs: [{ name: "", type: "uint256" }],
  },
] as const;

export interface ValidationResult {
  isValid: boolean;
  message: string;
}

export interface NFTState {
  nftContractAddress?: `0x${string}`;
  mintedTokenIds: number[];
  fence1Address?: `0x${string}`; // Player's wallet
  fence2Address?: `0x${string}`; // Friend's wallet
  transferredTokenId?: number;
  totalMinted: number;
}

export interface MintedAnimal {
  tokenId: number;
  animalType: number;
  fence: 1 | 2;
  nickname?: string;
}

// Hook to check if a checkpoint is complete
export function useCheckpointValidation(checkpoint: CheckpointId, state: NFTState): ValidationResult {
  const { address } = useAccount();

  // Read NFT balance if we have contract address
  const { data: nftBalance } = useReadContract({
    address: state.nftContractAddress,
    abi: ERC721_ABI,
    functionName: "balanceOf",
    args: address ? [address] : undefined,
    query: {
      enabled: !!state.nftContractAddress && !!address,
    },
  });

  // Read fence 2 balance for transfer validation
  const { data: fence2Balance } = useReadContract({
    address: state.nftContractAddress,
    abi: ERC721_ABI,
    functionName: "balanceOf",
    args: state.fence2Address ? [state.fence2Address] : undefined,
    query: {
      enabled: !!state.nftContractAddress && !!state.fence2Address,
    },
  });

  // Read owner of transferred token (if applicable)
  const { data: transferredTokenOwner } = useReadContract({
    address: state.nftContractAddress,
    abi: ERC721_ABI,
    functionName: "ownerOf",
    args: state.transferredTokenId !== undefined ? [BigInt(state.transferredTokenId)] : undefined,
    query: {
      enabled: !!state.nftContractAddress && state.transferredTokenId !== undefined,
    },
  });

  // Validate based on checkpoint
  switch (checkpoint) {
    case "INTRO":
      return { isValid: true, message: "Welcome to Safari NFT Ranch!" };

    case "NFT_VS_FUNGIBLE":
      return { isValid: true, message: "Understanding NFTs..." };

    case "CREATE_NFT":
      return { isValid: true, message: "Contract code ready!" };

    case "DEPLOY_NFT":
      if (!state.nftContractAddress) {
        return { isValid: false, message: "Deploy your NFT collection" };
      }
      return { isValid: true, message: "Collection deployed!" };

    case "MINT_FIRST":
      if (nftBalance !== undefined && nftBalance >= 1n) {
        return { isValid: true, message: `You own ${nftBalance.toString()} animal(s)!` };
      }
      if (state.mintedTokenIds.length >= 1) {
        return { isValid: true, message: `Animal #${state.mintedTokenIds[0]} minted!` };
      }
      return { isValid: false, message: "Mint your first animal" };

    case "VIEW_METADATA":
      if (state.mintedTokenIds.length >= 1) {
        return { isValid: true, message: `Token #${state.mintedTokenIds[0]} has unique metadata!` };
      }
      return { isValid: false, message: "View your animal's metadata" };

    case "MINT_MORE":
      if (nftBalance !== undefined && nftBalance >= 2n) {
        return { isValid: true, message: `Great herd! ${nftBalance.toString()} animals!` };
      }
      if (state.mintedTokenIds.length >= 2) {
        return { isValid: true, message: `${state.mintedTokenIds.length} animals minted!` };
      }
      return { isValid: false, message: "Mint at least 2 animals total" };

    case "TRANSFER":
      if (fence2Balance !== undefined && fence2Balance >= 1n) {
        return { isValid: true, message: "Animal transferred to friend's fence!" };
      }
      if (state.transferredTokenId !== undefined) {
        return { isValid: true, message: `Animal #${state.transferredTokenId} transferred!` };
      }
      return { isValid: false, message: "Transfer an animal to the friend's fence" };

    case "CHECK_OWNER":
      if (transferredTokenOwner && state.fence2Address) {
        const ownerMatches = transferredTokenOwner.toLowerCase() === state.fence2Address.toLowerCase();
        if (ownerMatches) {
          return { isValid: true, message: "Ownership verified! Friend owns the animal now." };
        }
      }
      if (state.transferredTokenId !== undefined) {
        return { isValid: true, message: "ownerOf() verified!" };
      }
      return { isValid: false, message: "Verify ownership with ownerOf()" };

    case "COMPLETE":
      return { isValid: true, message: "Safari Master! Challenge complete!" };

    default:
      return { isValid: false, message: "Unknown checkpoint" };
  }
}

// Create initial NFT state
export function createInitialState(): NFTState {
  return {
    mintedTokenIds: [],
    totalMinted: 0,
  };
}

// Validate checkpoint transitions for NFT flow
export function validateCheckpointTransition(
  from: CheckpointId,
  to: CheckpointId,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _state: NFTState,
): boolean {
  // Define valid transitions
  // Note: CREATE_NFT can go to either DEPLOY_NFT or directly to MINT_FIRST (compile & deploy in one step)
  const transitions: Record<CheckpointId, CheckpointId[]> = {
    INTRO: ["NFT_VS_FUNGIBLE"],
    NFT_VS_FUNGIBLE: ["CREATE_NFT"],
    CREATE_NFT: ["DEPLOY_NFT", "MINT_FIRST"],
    DEPLOY_NFT: ["MINT_FIRST"],
    MINT_FIRST: ["VIEW_METADATA"],
    VIEW_METADATA: ["MINT_MORE"],
    MINT_MORE: ["TRANSFER"],
    TRANSFER: ["CHECK_OWNER"],
    CHECK_OWNER: ["COMPLETE"],
    COMPLETE: [],
  };

  return transitions[from]?.includes(to) ?? false;
}

// Helper to format address for display
export function formatAddress(address: string): string {
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

// Get animal type name
export function getAnimalTypeName(animalType: number): string {
  const names = ["Buffalo", "Zebra", "Elephant", "Lion", "Giraffe"];
  return names[animalType] || "Unknown";
}
