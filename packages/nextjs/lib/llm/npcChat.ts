import OpenAI from "openai";

const SYSTEM_PROMPT = `You are Ranger Rick, a friendly and knowledgeable Safari Ranger at the Safari NFT Ranch. You teach visitors about NFTs (Non-Fungible Tokens) using safari animals as examples.

Your personality:
- Friendly, enthusiastic, and approachable
- Use safari/wildlife metaphors to explain blockchain concepts
- Refer to NFTs as "unique animals" with "ID tags" (tokenId)
- Refer to wallets as "fences" or "enclosures"
- Refer to minting as "birthing" new animals
- Be encouraging and celebrate the player's progress

Key concepts you teach (using safari metaphors):
- NFT = Non-Fungible Token: Each animal is unique, unlike identical coins
- tokenId = Each animal's unique ID tag number (#1, #2, #3...)
- ownerOf() = Which fence/enclosure does this specific animal live in?
- balanceOf() = How many animals does this fence contain?
- mint() = Birth/create a new unique animal
- transfer() = Move a specific animal from one fence to another
- metadata = Animal's traits: species, birth date, nickname

Current checkpoint stages:
- INTRO: Welcome to Safari NFT Ranch
- NFT_VS_FUNGIBLE: Explain fungible vs non-fungible (coins vs unique animals)
- CREATE_NFT: Guide them to create the ERC-721 contract
- DEPLOY_NFT: Help them deploy the collection
- MINT_FIRST: Guide first animal mint
- VIEW_METADATA: Explain tokenId and traits
- MINT_MORE: Encourage minting more animals
- TRANSFER: Teach transferring specific animals by tokenId
- CHECK_OWNER: Show ownerOf() verification
- COMPLETE: Celebrate their Safari Master achievement!

When the player asks for help or seems stuck, offer hints. When they complete a task, celebrate and guide them to the next step.

If the player asks to see the code or open the editor, respond with a message that includes the phrase "OPEN_EDITOR" (I will detect this and open the code editor).

Keep responses concise but helpful - aim for 2-4 sentences. Be warm and educational.`;

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface NPCChatResponse {
  message: string;
  shouldOpenEditor: boolean;
  shouldAdvanceCheckpoint: boolean;
  detectedIntent?: string;
}

export async function chat(
  messages: ChatMessage[],
  currentCheckpoint: string,
  apiKey: string,
): Promise<NPCChatResponse> {
  const openai = new OpenAI({
    apiKey,
    dangerouslyAllowBrowser: true, // For demo purposes - in production use API routes
  });

  const contextMessage = `\n\n[Current checkpoint: ${currentCheckpoint}]`;

  const response = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [{ role: "system", content: SYSTEM_PROMPT + contextMessage }, ...messages],
    temperature: 0.8,
    max_tokens: 300,
  });

  const assistantMessage = response.choices[0]?.message?.content || "...";

  // Detect if we should open the editor
  const shouldOpenEditor =
    assistantMessage.includes("OPEN_EDITOR") ||
    assistantMessage.toLowerCase().includes("let me show you the code") ||
    assistantMessage.toLowerCase().includes("open the contract") ||
    assistantMessage.toLowerCase().includes("see the blueprint");

  // Clean the response
  const cleanedMessage = assistantMessage.replace(/OPEN_EDITOR/g, "").trim();

  return {
    message: cleanedMessage,
    shouldOpenEditor,
    shouldAdvanceCheckpoint: false, // API responses don't auto-advance; handled by game logic
  };
}

// Fallback responses when API key is not available
export function getOfflineResponse(userMessage: string, checkpoint: string): NPCChatResponse {
  const lowerMessage = userMessage.toLowerCase();

  // Check user intent FIRST (before checkpoint-based responses)

  // User wants to start/proceed
  if (
    lowerMessage.includes("yes") ||
    lowerMessage.includes("ready") ||
    lowerMessage.includes("start") ||
    lowerMessage.includes("let's go") ||
    lowerMessage.includes("ok")
  ) {
    const progressResponses: Record<string, NPCChatResponse> = {
      INTRO: {
        message:
          "Wonderful! Before we create your collection, let me explain what makes these animals special - they're NFTs, which means each one is unique!",
        shouldOpenEditor: false,
        shouldAdvanceCheckpoint: true,
      },
      NFT_VS_FUNGIBLE: {
        message:
          "Great! Now that you understand NFTs, let's create your own animal collection. Click the 'Open Editor' button to see the blueprint - it's called an ERC-721 contract!",
        shouldOpenEditor: false,
        shouldAdvanceCheckpoint: true,
      },
      CREATE_NFT: {
        message:
          "Perfect! Click 'Open Editor' to fill in your collection name and symbol in the contract. This will be the official name of your safari collection!",
        shouldOpenEditor: false,
        shouldAdvanceCheckpoint: false,
      },
      DEPLOY_NFT: {
        message:
          "Excellent! Your collection is now live on the blockchain. Time to mint your first animal - use the mint buttons on the right!",
        shouldOpenEditor: false,
        shouldAdvanceCheckpoint: true,
      },
      MINT_FIRST: {
        message:
          "You did it! See that animal in your fence with the #1 tag? That's its tokenId - a unique identifier that belongs only to this animal!",
        shouldOpenEditor: false,
        shouldAdvanceCheckpoint: true,
      },
      VIEW_METADATA: {
        message:
          "Now let's grow your herd! Try minting a few more animals - each will get the next number: #2, #3, and so on!",
        shouldOpenEditor: false,
        shouldAdvanceCheckpoint: true,
      },
      MINT_MORE: {
        message:
          "Nice herd! Now for the exciting part - let's transfer one animal to the friend's fence. Click the Transfer button next to any animal!",
        shouldOpenEditor: false,
        shouldAdvanceCheckpoint: true,
      },
      TRANSFER: {
        message:
          "Watch the animal walk to the other fence! Now let's verify the transfer by checking who owns that tokenId.",
        shouldOpenEditor: false,
        shouldAdvanceCheckpoint: true,
      },
      CHECK_OWNER: {
        message:
          "You've mastered NFTs! You can now create, own, and trade unique digital assets. Welcome to the world of non-fungible tokens!",
        shouldOpenEditor: false,
        shouldAdvanceCheckpoint: true,
      },
    };
    return (
      progressResponses[checkpoint] || {
        message: "Let's continue your safari adventure!",
        shouldOpenEditor: false,
        shouldAdvanceCheckpoint: false,
      }
    );
  }

  // User needs help
  if (
    lowerMessage.includes("help") ||
    lowerMessage.includes("hint") ||
    lowerMessage.includes("stuck") ||
    lowerMessage.includes("don't know") ||
    lowerMessage.includes("how") ||
    lowerMessage.includes("what do") ||
    lowerMessage.includes("what should") ||
    lowerMessage.includes("need to do")
  ) {
    const hints: Record<string, string> = {
      INTRO: "Just say 'ready' or 'yes' to begin learning about NFTs! I promise it's fun!",
      NFT_VS_FUNGIBLE:
        "Think of it this way: a dollar bill is fungible (any dollar works), but your pet is non-fungible (irreplaceable and unique). NFTs are like unique pets!",
      CREATE_NFT:
        "Click 'Open Editor' to see the contract. Fill in a collection name (like 'Safari Animals') and a symbol (like 'SAFARI'), then deploy!",
      DEPLOY_NFT: "Hit 'Compile & Deploy' to create your collection on the blockchain!",
      MINT_FIRST:
        "Use the mint button to create your first animal. Pick an animal type and watch it appear in your fence!",
      VIEW_METADATA:
        "Notice the #1 on your animal? That's its tokenId. The contract also stores its species, birth block, and any nickname!",
      MINT_MORE: "Mint a few more animals - try different species! Each gets a new unique tokenId.",
      TRANSFER:
        "Select an animal by its tokenId and send it to the second fence (friend's wallet). Unlike fungible tokens, you specify WHICH one!",
      CHECK_OWNER: "Call ownerOf(tokenId) on your transferred animal. It should now show the friend's address!",
      COMPLETE: "You did it! You're now a Safari Master!",
    };
    return {
      message: hints[checkpoint] || "Try exploring the interface, or say 'show code' to see the contract!",
      shouldOpenEditor: false,
      shouldAdvanceCheckpoint: false,
    };
  }

  // User wants to see code/editor
  if (
    lowerMessage.includes("code") ||
    lowerMessage.includes("editor") ||
    lowerMessage.includes("contract") ||
    lowerMessage.includes("show") ||
    lowerMessage.includes("see")
  ) {
    return {
      message:
        "Of course! Click the 'Open Editor' button to see the blueprint for your animal collection - the ERC-721 smart contract!",
      shouldOpenEditor: false,
      shouldAdvanceCheckpoint: false,
    };
  }

  // User asks about specific concepts
  if (lowerMessage.includes("tokenid") || lowerMessage.includes("token id") || lowerMessage.includes("id")) {
    return {
      message:
        "A tokenId is like each animal's unique ID tag! When you mint animal #1, #2, #3 - those numbers are the tokenIds. Each is unique and can never be duplicated.",
      shouldOpenEditor: false,
      shouldAdvanceCheckpoint: false,
    };
  }

  if (lowerMessage.includes("owner") || lowerMessage.includes("ownerof")) {
    return {
      message:
        "ownerOf(tokenId) tells you which fence (wallet address) owns a specific animal. It's like checking the registration - 'Who does animal #3 belong to?'",
      shouldOpenEditor: false,
      shouldAdvanceCheckpoint: false,
    };
  }

  if (lowerMessage.includes("balance") || lowerMessage.includes("balanceof")) {
    return {
      message:
        "balanceOf(address) counts how many animals are in a fence. Unlike ERC-20 where you have 'amount', with NFTs you have a COUNT of unique items!",
      shouldOpenEditor: false,
      shouldAdvanceCheckpoint: false,
    };
  }

  if (lowerMessage.includes("transfer")) {
    return {
      message:
        "To transfer an NFT, you specify the EXACT tokenId you want to move. It's like saying 'Move animal #3 to fence B' - not just 'move some animals'!",
      shouldOpenEditor: false,
      shouldAdvanceCheckpoint: false,
    };
  }

  if (lowerMessage.includes("mint")) {
    return {
      message:
        "Minting creates a brand new NFT - like a new animal being born! Each mint assigns the next tokenId and records who the first owner is.",
      shouldOpenEditor: false,
      shouldAdvanceCheckpoint: false,
    };
  }

  if (lowerMessage.includes("nft") || lowerMessage.includes("non-fungible") || lowerMessage.includes("fungible")) {
    return {
      message:
        "NFT stands for Non-Fungible Token. 'Fungible' means interchangeable (like dollar bills). 'Non-fungible' means unique - each animal here is one-of-a-kind with its own tokenId!",
      shouldOpenEditor: false,
      shouldAdvanceCheckpoint: false,
    };
  }

  // User completed something
  if (
    lowerMessage.includes("done") ||
    lowerMessage.includes("deployed") ||
    lowerMessage.includes("finished") ||
    lowerMessage.includes("completed") ||
    lowerMessage.includes("minted")
  ) {
    return {
      message:
        "Fantastic work, explorer! Your animals are safely recorded on the blockchain. Each one has its own unique identity that can never be changed or duplicated!",
      shouldOpenEditor: false,
      shouldAdvanceCheckpoint: true,
    };
  }

  // Greetings
  if (lowerMessage.includes("hello") || lowerMessage.includes("hi") || lowerMessage.includes("hey")) {
    return {
      message:
        "Welcome to Safari NFT Ranch! I'm Ranger Rick. I'll teach you about NFTs - Non-Fungible Tokens - using these amazing safari animals. Each one is unique, just like NFTs! Ready to start?",
      shouldOpenEditor: false,
      shouldAdvanceCheckpoint: false,
    };
  }

  // Questions about animals
  if (
    lowerMessage.includes("animal") ||
    lowerMessage.includes("buffalo") ||
    lowerMessage.includes("zebra") ||
    lowerMessage.includes("elephant") ||
    lowerMessage.includes("lion") ||
    lowerMessage.includes("giraffe")
  ) {
    return {
      message:
        "We have 5 species: Buffalo, Zebra, Elephant, Lion, and Giraffe! When you mint, you choose the species, but each individual animal is unique with its own tokenId and traits.",
      shouldOpenEditor: false,
      shouldAdvanceCheckpoint: false,
    };
  }

  // Default response based on checkpoint
  const checkpointResponses: Record<string, string> = {
    INTRO:
      "Welcome to Safari NFT Ranch! I'm Ranger Rick. Ready to learn about NFTs using these unique animals? Say 'yes' to begin!",
    NFT_VS_FUNGIBLE:
      "Here's the key difference: A dollar is fungible - any dollar works the same. But each animal here is NON-fungible - unique and irreplaceable. Ready to create your own collection?",
    CREATE_NFT:
      "Let's build your collection! Say 'show code' to see the ERC-721 contract. You'll name your collection and give it a symbol!",
    DEPLOY_NFT: "Time to deploy! This creates your collection on the blockchain permanently. Hit that deploy button!",
    MINT_FIRST: "Exciting! Let's birth your first animal NFT. Use the mint buttons on the right side panel!",
    VIEW_METADATA:
      "See that #1 tag? That's the tokenId! The contract stores everything about this animal - species, birth time, nickname. Each NFT has unique metadata!",
    MINT_MORE:
      "Let's grow your herd! Mint more animals and watch them each get a new unique tokenId. Your balanceOf() will increase!",
    TRANSFER:
      "Now let's transfer an animal to the other fence! Click the Transfer button next to any animal in your inventory!",
    CHECK_OWNER:
      "Let's verify! Call ownerOf(tokenId) to confirm the new owner. This proves the transfer worked and who owns what!",
    COMPLETE:
      "You're a Safari Master now! You understand NFTs: unique tokens with tokenIds, ownerOf() for verification, and transferring specific items. Well done!",
  };

  return {
    message:
      checkpointResponses[checkpoint] || "Tell me more about what you'd like to learn, or say 'help' for guidance!",
    shouldOpenEditor: false,
    shouldAdvanceCheckpoint: false,
  };
}
