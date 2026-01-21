// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import "@openzeppelin/contracts/token/ERC721/extensions/ERC721Enumerable.sol";
import "@openzeppelin/contracts/utils/Strings.sol";
import "@openzeppelin/contracts/utils/Base64.sol";

/**
 * @title SafariNFT!!!
 * @dev An ERC-721 NFT contract for the SpeedRun Ethereum Tokenization Challenge
 * Each token represents a unique safari animal with on-chain SVG artwork
 */
contract SafariNFT is ERC721Enumerable {
    using Strings for uint256;

    // Animal types available in the safari
    enum AnimalType { Buffalo, Zebra, Elephant, Lion, Giraffe }

    // Struct to store animal attributes
    struct Animal {
        AnimalType animalType;
        uint256 birthBlock;
        string nickname;
    }

    // Token ID counter
    uint256 private _nextTokenId;

    // Mapping from token ID to Animal data
    mapping(uint256 => Animal) public animals;

    // Contract owner (for minting permissions in guided mode)
    address public owner;

    // Events
    event AnimalMinted(address indexed to, uint256 indexed tokenId, AnimalType animalType, string nickname);
    event AnimalTransferred(address indexed from, address indexed to, uint256 indexed tokenId);

    // Animal colors for SVG generation
    string[5] private _animalColors = [
        "#8B4513", // Buffalo - brown
        "#FFFFFF", // Zebra - white (with black stripes)
        "#808080", // Elephant - gray
        "#DAA520", // Lion - golden
        "#FFD700"  // Giraffe - yellow
    ];

    string[5] private _animalNames = [
        "Buffalo",
        "Zebra", 
        "Elephant",
        "Lion",
        "Giraffe"
    ];

    constructor(string memory name, string memory symbol) ERC721(name, symbol) {
        owner = msg.sender;
        _nextTokenId = 1;
    }

    /**
     * @dev Mint a new safari animal NFT
     * @param to The address that will own the minted NFT
     * @param animalType The type of animal to mint (0-4)
     * @param nickname A custom name for the animal
     * @return tokenId The ID of the newly minted token
     */
    function mint(address to, AnimalType animalType, string memory nickname) public returns (uint256) {
        uint256 tokenId = _nextTokenId;
        _nextTokenId++;

        _safeMint(to, tokenId);

        animals[tokenId] = Animal({
            animalType: animalType,
            birthBlock: block.number,
            nickname: bytes(nickname).length > 0 ? nickname : _animalNames[uint256(animalType)]
        });

        emit AnimalMinted(to, tokenId, animalType, nickname);

        return tokenId;
    }

    /**
     * @dev Mint a random animal (uses block data for pseudo-randomness)
     * @param to The address that will own the minted NFT
     * @return tokenId The ID of the newly minted token
     */
    function mintRandom(address to) public returns (uint256) {
        uint256 randomType = uint256(keccak256(abi.encodePacked(
            block.timestamp,
            block.prevrandao,
            msg.sender,
            _nextTokenId
        ))) % 5;

        return mint(to, AnimalType(randomType), "");
    }

    /**
     * @dev Get the animal data for a token
     * @param tokenId The token ID to query
     * @return The Animal struct containing type, birth block, and nickname
     */
    function getAnimal(uint256 tokenId) public view returns (Animal memory) {
        require(_ownerOf(tokenId) != address(0), "Token does not exist");
        return animals[tokenId];
    }

    /**
     * @dev Get the animal type name as a string
     * @param tokenId The token ID to query
     * @return The animal type name
     */
    function getAnimalTypeName(uint256 tokenId) public view returns (string memory) {
        require(_ownerOf(tokenId) != address(0), "Token does not exist");
        return _animalNames[uint256(animals[tokenId].animalType)];
    }

    /**
     * @dev Override transferFrom to emit custom event
     */
    function transferFrom(address from, address to, uint256 tokenId) public virtual override(ERC721, IERC721) {
        super.transferFrom(from, to, tokenId);
        emit AnimalTransferred(from, to, tokenId);
    }

    /**
     * @dev Override safeTransferFrom to emit custom event
     */
    function safeTransferFrom(address from, address to, uint256 tokenId, bytes memory data) public virtual override(ERC721, IERC721) {
        super.safeTransferFrom(from, to, tokenId, data);
        emit AnimalTransferred(from, to, tokenId);
    }

    /**
     * @dev Returns the on-chain SVG artwork and metadata for a token
     * @param tokenId The token ID to get URI for
     * @return A data URI containing the token metadata as JSON with embedded SVG
     */
    function tokenURI(uint256 tokenId) public view virtual override returns (string memory) {
        require(_ownerOf(tokenId) != address(0), "Token does not exist");

        Animal memory animal = animals[tokenId];
        string memory svg = _generateSVG(animal.animalType, tokenId);
        
        string memory json = string(abi.encodePacked(
            '{"name": "', animal.nickname, ' #', tokenId.toString(), '",',
            '"description": "A unique ', _animalNames[uint256(animal.animalType)], ' from the Safari NFT collection.",',
            '"attributes": [',
                '{"trait_type": "Species", "value": "', _animalNames[uint256(animal.animalType)], '"},',
                '{"trait_type": "Birth Block", "value": "', animal.birthBlock.toString(), '"},',
                '{"trait_type": "Token ID", "value": "', tokenId.toString(), '"}',
            '],',
            '"image": "data:image/svg+xml;base64,', Base64.encode(bytes(svg)), '"}'
        ));

        return string(abi.encodePacked(
            "data:application/json;base64,",
            Base64.encode(bytes(json))
        ));
    }

    /**
     * @dev Generate SVG artwork for an animal
     * @param animalType The type of animal
     * @param tokenId The token ID (used for unique variations)
     * @return The SVG as a string
     */
    function _generateSVG(AnimalType animalType, uint256 tokenId) internal view returns (string memory) {
        string memory color = _animalColors[uint256(animalType)];
        string memory animalPath = _getAnimalPath(animalType);
        
        // Add slight variation based on tokenId
        uint256 rotation = tokenId % 10;
        
        return string(abi.encodePacked(
            '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">',
            '<rect width="100" height="100" fill="#87CEEB"/>',
            '<rect y="60" width="100" height="40" fill="#90EE90"/>',
            '<g transform="translate(50,50) rotate(', rotation.toString(), ') translate(-50,-50)">',
            animalPath,
            '</g>',
            '<text x="50" y="95" text-anchor="middle" font-size="8" fill="#333">',
            _animalNames[uint256(animalType)], ' #', tokenId.toString(),
            '</text>',
            '</svg>'
        ));
    }

    /**
     * @dev Get the SVG path for each animal type
     */
    function _getAnimalPath(AnimalType animalType) internal view returns (string memory) {
        if (animalType == AnimalType.Buffalo) {
            return string(abi.encodePacked(
                '<ellipse cx="50" cy="45" rx="20" ry="15" fill="', _animalColors[0], '"/>',
                '<circle cx="42" cy="40" r="3" fill="#333"/>',
                '<path d="M30 35 Q25 30 30 25" stroke="#333" fill="none" stroke-width="3"/>',
                '<path d="M70 35 Q75 30 70 25" stroke="#333" fill="none" stroke-width="3"/>',
                '<rect x="40" y="55" width="5" height="10" fill="', _animalColors[0], '"/>',
                '<rect x="55" y="55" width="5" height="10" fill="', _animalColors[0], '"/>'
            ));
        } else if (animalType == AnimalType.Zebra) {
            return string(abi.encodePacked(
                '<ellipse cx="50" cy="45" rx="18" ry="12" fill="white"/>',
                '<path d="M35 40 L40 50 M45 38 L48 52 M55 38 L52 52 M60 40 L65 50" stroke="#000" stroke-width="2"/>',
                '<circle cx="40" cy="42" r="2" fill="#333"/>',
                '<polygon points="65,42 75,38 75,46" fill="white"/>',
                '<rect x="38" y="55" width="4" height="10" fill="white"/>',
                '<rect x="58" y="55" width="4" height="10" fill="white"/>'
            ));
        } else if (animalType == AnimalType.Elephant) {
            return string(abi.encodePacked(
                '<ellipse cx="50" cy="45" rx="22" ry="18" fill="', _animalColors[2], '"/>',
                '<ellipse cx="30" cy="40" rx="8" ry="12" fill="', _animalColors[2], '"/>',
                '<path d="M65 45 Q80 50 75 65" stroke="', _animalColors[2], '" fill="none" stroke-width="8"/>',
                '<circle cx="38" cy="40" r="3" fill="#333"/>',
                '<rect x="38" y="58" width="6" height="12" fill="', _animalColors[2], '"/>',
                '<rect x="52" y="58" width="6" height="12" fill="', _animalColors[2], '"/>'
            ));
        } else if (animalType == AnimalType.Lion) {
            return string(abi.encodePacked(
                '<circle cx="50" cy="42" r="18" fill="#CD853F"/>',
                '<circle cx="50" cy="45" r="12" fill="', _animalColors[3], '"/>',
                '<circle cx="45" cy="43" r="2" fill="#333"/>',
                '<circle cx="55" cy="43" r="2" fill="#333"/>',
                '<ellipse cx="50" cy="50" rx="4" ry="2" fill="#333"/>',
                '<rect x="42" y="58" width="5" height="10" fill="', _animalColors[3], '"/>',
                '<rect x="53" y="58" width="5" height="10" fill="', _animalColors[3], '"/>'
            ));
        } else {
            // Giraffe
            return string(abi.encodePacked(
                '<rect x="45" y="25" width="10" height="25" fill="', _animalColors[4], '"/>',
                '<ellipse cx="50" cy="22" rx="8" ry="6" fill="', _animalColors[4], '"/>',
                '<circle cx="46" cy="20" r="2" fill="#333"/>',
                '<ellipse cx="50" cy="55" rx="15" ry="10" fill="', _animalColors[4], '"/>',
                '<circle cx="42" cy="35" r="3" fill="#8B4513"/>',
                '<circle cx="52" cy="40" r="2" fill="#8B4513"/>',
                '<circle cx="48" cy="52" r="3" fill="#8B4513"/>',
                '<rect x="40" y="62" width="4" height="12" fill="', _animalColors[4], '"/>',
                '<rect x="56" y="62" width="4" height="12" fill="', _animalColors[4], '"/>'
            ));
        }
    }

    /**
     * @dev Check if the contract supports an interface
     */
    function supportsInterface(bytes4 interfaceId) public view virtual override(ERC721Enumerable) returns (bool) {
        return super.supportsInterface(interfaceId);
    }
}
