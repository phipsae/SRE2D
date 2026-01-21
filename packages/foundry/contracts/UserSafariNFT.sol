// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import "@openzeppelin/contracts/token/ERC721/extensions/ERC721Enumerable.sol";

/**
 * @title asdasd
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

    constructor() ERC721("asdasd", "asdad") {}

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
}