"use client";

import { useCallback, useState } from "react";
import Editor from "@monaco-editor/react";

interface CodeTemplate {
  id: string;
  name: string;
  description: string;
  code: string;
  blanks: BlankField[];
}

interface BlankField {
  id: string;
  placeholder: string;
  label: string;
  hint: string;
  validation?: (value: string) => boolean;
}

interface CodeEditorProps {
  template: CodeTemplate;
  onCompile: (code: string, values: Record<string, string>) => void;
  onClose: () => void;
  isCompiling?: boolean;
  compilationError?: string | null;
  compilationSuccess?: boolean;
}

export function CodeEditor({
  template,
  onCompile,
  onClose,
  isCompiling = false,
  compilationError = null,
  compilationSuccess = false,
}: CodeEditorProps) {
  const [values, setValues] = useState<Record<string, string>>({});
  const [code, setCode] = useState(template.code);

  const updateValue = useCallback(
    (blankId: string, value: string) => {
      setValues(prev => ({ ...prev, [blankId]: value }));

      // Update the code with the new value (replace ALL occurrences)
      let newCode = template.code;
      const newValues = { ...values, [blankId]: value };
      template.blanks.forEach(blank => {
        const val = newValues[blank.id] || blank.placeholder;
        // Use replaceAll to replace all occurrences of the placeholder
        newCode = newCode.split(blank.placeholder).join(val);
      });
      setCode(newCode);
    },
    [template, values],
  );

  const handleCompile = () => {
    // Generate final code with all values (replace ALL occurrences)
    let finalCode = template.code;
    template.blanks.forEach(blank => {
      const val = values[blank.id] || blank.placeholder;
      // Use split/join to replace all occurrences
      finalCode = finalCode.split(blank.placeholder).join(val);
    });
    onCompile(finalCode, values);
  };

  const allFieldsFilled = template.blanks.every(blank => values[blank.id] && values[blank.id].trim() !== "");

  return (
    <div
      className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4"
      onKeyDown={e => e.stopPropagation()}
      onKeyUp={e => e.stopPropagation()}
      onKeyPress={e => e.stopPropagation()}
    >
      <div className="bg-slate-900 rounded-xl shadow-2xl w-full max-w-5xl h-[85vh] border border-emerald-500/30 overflow-hidden flex flex-col">
        {/* Header */}
        <div className="bg-gradient-to-r from-emerald-900/50 to-teal-900/50 px-6 py-4 border-b border-emerald-500/30 flex items-center justify-between shrink-0">
          <div>
            <h2 className="text-lg font-bold text-emerald-200 flex items-center gap-2">
              <span>📝</span>
              {template.name}
            </h2>
            <p className="text-sm text-emerald-400">{template.description}</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-white transition-colors p-2">
            ✕
          </button>
        </div>

        <div className="flex-1 flex overflow-hidden">
          {/* Left: Form Fields */}
          <div className="w-80 border-r border-slate-700 p-4 overflow-y-auto shrink-0 bg-slate-950/50">
            <h3 className="text-sm font-semibold text-emerald-300 mb-4 flex items-center gap-2">
              <span>✏️</span>
              Fill in the blanks
            </h3>
            <div className="space-y-4">
              {template.blanks.map(blank => (
                <div key={blank.id}>
                  <label className="block text-sm font-medium text-gray-300 mb-1">{blank.label}</label>
                  <input
                    type="text"
                    value={values[blank.id] || ""}
                    onChange={e => updateValue(blank.id, e.target.value)}
                    onKeyDown={e => e.stopPropagation()}
                    onKeyUp={e => e.stopPropagation()}
                    onKeyPress={e => e.stopPropagation()}
                    placeholder={blank.placeholder.replace(/___/g, "")}
                    className="w-full bg-slate-800 border border-slate-600 rounded-lg px-3 py-2 text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 text-sm"
                  />
                  <p className="text-xs text-gray-500 mt-1">{blank.hint}</p>
                </div>
              ))}
            </div>

            {/* Status */}
            <div className="mt-6 space-y-3">
              {compilationError && (
                <div className="bg-red-900/30 border border-red-500/50 rounded-lg p-3">
                  <p className="text-red-400 text-sm font-medium">❌ Compilation Error</p>
                  <p className="text-red-300 text-xs mt-1 font-mono">{compilationError}</p>
                </div>
              )}
              {compilationSuccess && (
                <div className="bg-emerald-900/30 border border-emerald-500/50 rounded-lg p-3">
                  <p className="text-emerald-400 text-sm font-medium">✅ Compilation Successful!</p>
                  <p className="text-emerald-300 text-xs mt-1">Contract is ready to deploy.</p>
                </div>
              )}
            </div>

            {/* Compile Button */}
            <button
              onClick={handleCompile}
              disabled={!allFieldsFilled || isCompiling}
              className="mt-6 w-full py-3 bg-emerald-600 hover:bg-emerald-500 disabled:bg-gray-700 disabled:cursor-not-allowed text-white rounded-lg font-semibold transition-colors flex items-center justify-center gap-2"
            >
              {isCompiling ? (
                <>
                  <span className="animate-spin">⚙️</span>
                  Compiling...
                </>
              ) : (
                <>
                  <span>🚀</span>
                  Compile & Deploy
                </>
              )}
            </button>
          </div>

          {/* Right: Code Editor */}
          <div className="flex-1 overflow-hidden">
            <Editor
              height="100%"
              language="sol"
              theme="vs-dark"
              value={code}
              onChange={value => setCode(value || "")}
              options={{
                readOnly: true,
                minimap: { enabled: false },
                fontSize: 14,
                lineNumbers: "on",
                scrollBeyondLastLine: false,
                wordWrap: "on",
                padding: { top: 16 },
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

// Safari Token Registry Template for ERC-721 contract
export const SAFARI_NFT_TEMPLATE: CodeTemplate = {
  id: "safari-nft",
  name: "Create Your Token Registry",
  description: "Define your ERC-721 registry to tokenize safari animals",
  code: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import "@openzeppelin/contracts/token/ERC721/extensions/ERC721Enumerable.sol";

/**
 * @title ___COLLECTION_NAME___
 * @dev A token registry for tokenizing safari animals!
 * Each animal becomes a unique token with its own tokenId.
 * Ownership is tracked and verifiable on-chain.
 */
contract SafariNFT is ERC721Enumerable {
    // Animal types: Buffalo=0, Zebra=1, Elephant=2, Lion=3, Giraffe=4
    enum AnimalType { Buffalo, Zebra, Elephant, Lion, Giraffe }

    // Store asset data for each token
    struct Animal {
        AnimalType animalType;
        uint256 tokenizedBlock;  // When the asset was tokenized
        string nickname;
    }

    // Token ID counter - each tokenized asset gets a unique ID
    uint256 private _nextTokenId = 1;

    // Mapping: tokenId => Animal data (asset registry)
    mapping(uint256 => Animal) public animals;

    // Events for tracking tokenization and ownership changes
    event AnimalTokenized(address indexed owner, uint256 tokenId, AnimalType animalType);

    constructor() ERC721("___COLLECTION_NAME___", "___COLLECTION_SYMBOL___") {}

    /**
     * @dev Tokenize a new animal - creates a blockchain record of ownership
     * @param to Who will own this tokenized asset
     * @param animalType What kind of animal (0-4)
     * @param nickname A custom name for the asset
     */
    function mint(address to, AnimalType animalType, string memory nickname) 
        public 
        returns (uint256) 
    {
        uint256 tokenId = _nextTokenId;
        _nextTokenId++;

        // Create the token - this registers ownership on-chain!
        _safeMint(to, tokenId);

        // Store the asset's unique data in the registry
        animals[tokenId] = Animal({
            animalType: animalType,
            tokenizedBlock: block.number,
            nickname: nickname
        });

        emit AnimalTokenized(to, tokenId, animalType);
        return tokenId;
    }

    /**
     * @dev Get asset data by tokenId
     * Anyone can query the registry to verify asset details!
     */
    function getAnimal(uint256 tokenId) public view returns (Animal memory) {
        require(_ownerOf(tokenId) != address(0), "Token does not exist");
        return animals[tokenId];
    }

    /**
     * @dev Check how many tokens an address owns
     * Shows the portfolio of tokenized assets
     */
    function getAnimalCount(address owner) public view returns (uint256) {
        return balanceOf(owner);
    }
}`,
  blanks: [
    {
      id: "collectionName",
      placeholder: "___COLLECTION_NAME___",
      label: "Collection Name",
      hint: "The full name of your NFT collection (e.g., 'Safari Animals')",
    },
    {
      id: "collectionSymbol",
      placeholder: "___COLLECTION_SYMBOL___",
      label: "Collection Symbol",
      hint: "A short symbol for your collection (e.g., 'SAFARI')",
    },
  ],
};
