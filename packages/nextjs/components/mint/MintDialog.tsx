"use client";

import { useEffect, useState } from "react";

interface MintDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onMint: (animalType: number, nickname: string) => Promise<void>;
  isMinting: boolean;
  contractAddress: string | null;
  isFirstMint?: boolean;
}

const ANIMALS = [
  { type: 0, emoji: "🦬", name: "Buffalo", description: "A valuable ranch asset - tokenize it to prove ownership" },
  { type: 1, emoji: "🦓", name: "Zebra", description: "Unique stripes make it perfect for digital certification" },
  { type: 2, emoji: "🐘", name: "Elephant", description: "High-value asset with immutable ownership records" },
  { type: 3, emoji: "🦁", name: "Lion", description: "The king of the safari - rare and tradeable" },
  { type: 4, emoji: "🦒", name: "Giraffe", description: "Distinctive features stored permanently on-chain" },
];

// Quiz questions about the mint function
const QUIZ_QUESTIONS = [
  {
    id: 1,
    question: "What does the mint() function do when called?",
    options: [
      { id: "a", text: "Deletes an existing token from the blockchain" },
      { id: "b", text: "Creates a new token and assigns it to an owner" },
      { id: "c", text: "Transfers a token between two addresses" },
      { id: "d", text: "Burns tokens to reduce supply" },
    ],
    correctAnswer: "b",
    explanation:
      "The mint() function creates a brand new token with a unique tokenId and assigns ownership to the specified address.",
  },
  {
    id: 2,
    question: "What is the 'to' parameter in mint(to, animalType, nickname)?",
    options: [
      { id: "a", text: "The price to pay for minting" },
      { id: "b", text: "The destination blockchain network" },
      { id: "c", text: "The address that will own the new token" },
      { id: "d", text: "The token ID to mint" },
    ],
    correctAnswer: "c",
    explanation: "The 'to' parameter is the wallet address that will become the owner of the newly minted token.",
  },
  {
    id: 3,
    question: "What happens to the tokenId after minting?",
    options: [
      { id: "a", text: "It can be reused for another animal" },
      { id: "b", text: "It is permanently linked to this specific token" },
      { id: "c", text: "It expires after 24 hours" },
      { id: "d", text: "It changes every time the token is transferred" },
    ],
    correctAnswer: "b",
    explanation:
      "Each tokenId is unique and permanently identifies that specific token on the blockchain. It never changes or gets reused.",
  },
];

export function MintDialog({
  isOpen,
  onClose,
  onMint,
  isMinting,
  contractAddress,
  isFirstMint = false,
}: MintDialogProps) {
  const [selectedAnimal, setSelectedAnimal] = useState<number | null>(null);
  const [nickname, setNickname] = useState("");
  const [step, setStep] = useState<"education" | "quiz" | "select" | "customize" | "confirm">(
    isFirstMint ? "education" : "select",
  );

  // Quiz state
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [showExplanation, setShowExplanation] = useState(false);
  const [quizScore, setQuizScore] = useState(0);
  const [answeredQuestions, setAnsweredQuestions] = useState<Set<number>>(new Set());

  // Reset to education step when dialog opens for first-time minters
  useEffect(() => {
    if (isOpen && isFirstMint) {
      setStep("education");
      setCurrentQuestionIndex(0);
      setSelectedAnswer(null);
      setShowExplanation(false);
      setQuizScore(0);
      setAnsweredQuestions(new Set());
    } else if (isOpen && !isFirstMint) {
      setStep("select");
    }
  }, [isOpen, isFirstMint]);

  const handleSelectAnimal = (animalType: number) => {
    setSelectedAnimal(animalType);
    setNickname(ANIMALS[animalType].name);
    setStep("customize");
  };

  const handleConfirm = () => {
    setStep("confirm");
  };

  const handleMint = async () => {
    if (selectedAnimal === null) return;
    await onMint(selectedAnimal, nickname);
    // Reset state
    setSelectedAnimal(null);
    setNickname("");
    setStep("select");
    onClose();
  };

  const handleBack = () => {
    if (step === "confirm") setStep("customize");
    else if (step === "customize") setStep("select");
    else if (step === "quiz") setStep("education");
    else onClose();
  };

  // Education step handlers
  const handleStartQuiz = () => {
    setStep("quiz");
    setCurrentQuestionIndex(0);
    setSelectedAnswer(null);
    setShowExplanation(false);
  };

  const handleAnswerSelect = (answerId: string) => {
    if (showExplanation) return; // Don't allow changing answer after submission
    setSelectedAnswer(answerId);
  };

  const handleSubmitAnswer = () => {
    if (!selectedAnswer) return;

    const currentQuestion = QUIZ_QUESTIONS[currentQuestionIndex];
    const isCorrect = selectedAnswer === currentQuestion.correctAnswer;

    if (isCorrect && !answeredQuestions.has(currentQuestionIndex)) {
      setQuizScore(prev => prev + 1);
      setAnsweredQuestions(prev => new Set([...prev, currentQuestionIndex]));
    }

    setShowExplanation(true);
  };

  const handleNextQuestion = () => {
    if (currentQuestionIndex < QUIZ_QUESTIONS.length - 1) {
      setCurrentQuestionIndex(prev => prev + 1);
      setSelectedAnswer(null);
      setShowExplanation(false);
    } else {
      // Quiz completed, move to selection
      setStep("select");
    }
  };

  const currentQuestion = QUIZ_QUESTIONS[currentQuestionIndex];

  const selectedAnimalData = selectedAnimal !== null ? ANIMALS[selectedAnimal] : null;

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 bg-black/70 flex items-center justify-center z-50"
      onClick={e => e.target === e.currentTarget && onClose()}
    >
      <div
        className="bg-slate-900 rounded-xl border-2 border-red-500/50 p-6 max-w-lg w-full mx-4 shadow-2xl max-h-[90vh] flex flex-col"
        onKeyDown={e => e.stopPropagation()}
        onKeyUp={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center gap-3 mb-6 shrink-0">
          <div className="text-4xl">{step === "education" || step === "quiz" ? "🎓" : "🏠"}</div>
          <div>
            <h2 className="text-xl font-bold text-red-400">
              {step === "education" || step === "quiz" ? "Learning: The Mint Function" : "Tokenization Station"}
            </h2>
            <p className="text-sm text-gray-400">
              {step === "education" || step === "quiz"
                ? "Understand how minting works before your first token"
                : "Convert animals into digital tokens"}
            </p>
          </div>
        </div>

        {/* Step: Education - Explain mint function */}
        {step === "education" && (
          <div className="overflow-y-auto flex-1 min-h-0 pr-2 scrollbar-thin scrollbar-thumb-slate-600 scrollbar-track-transparent">
            <div className="bg-gradient-to-r from-emerald-900/50 to-teal-900/50 rounded-lg p-4 mb-4 border border-emerald-500/30">
              <h3 className="text-lg font-bold text-emerald-300 mb-3 flex items-center gap-2">
                <span>📝</span> What is the mint() function?
              </h3>
              <p className="text-sm text-gray-300 leading-relaxed mb-4">
                The <code className="bg-slate-700 px-2 py-0.5 rounded text-emerald-400">mint()</code> function is the
                gateway to creating new tokens on the blockchain. Let&apos;s break down exactly what happens when you
                call it:
              </p>
            </div>

            {/* Code explanation */}
            <div className="bg-slate-800 rounded-lg p-4 mb-4 font-mono text-sm">
              <div className="text-gray-400 mb-2">
                {/* The mint function signature: */}
                {"// The mint function signature:"}
              </div>
              <div className="text-green-400">
                function <span className="text-yellow-400">mint</span>(
              </div>
              <div className="pl-4 text-gray-300">
                <span className="text-blue-400">address</span> <span className="text-orange-400">to</span>,
                <span className="text-gray-500 ml-2">
                  {/* Who will own this token */}
                  {"// Who will own this token"}
                </span>
              </div>
              <div className="pl-4 text-gray-300">
                <span className="text-blue-400">AnimalType</span> <span className="text-orange-400">animalType</span>,
                <span className="text-gray-500 ml-2">
                  {/* What kind of animal */}
                  {"// What kind of animal"}
                </span>
              </div>
              <div className="pl-4 text-gray-300">
                <span className="text-blue-400">string</span> <span className="text-orange-400">nickname</span>
                <span className="text-gray-500 ml-2">
                  {/* Custom name for the token */}
                  {"// Custom name for the token"}
                </span>
              </div>
              <div className="text-green-400">{")"}</div>
            </div>

            {/* Step by step explanation */}
            <div className="space-y-3 mb-6">
              <h4 className="text-sm font-semibold text-gray-300">When mint() is called:</h4>

              <div className="flex gap-3 items-start bg-slate-800/50 p-3 rounded-lg">
                <div className="w-6 h-6 rounded-full bg-emerald-600 flex items-center justify-center text-xs font-bold text-white shrink-0">
                  1
                </div>
                <div>
                  <p className="text-sm text-white">
                    A new unique <code className="bg-slate-700 px-1 rounded text-amber-400">tokenId</code> is generated
                  </p>
                  <p className="text-xs text-gray-500">Each token gets a permanent, sequential ID (1, 2, 3...)</p>
                </div>
              </div>

              <div className="flex gap-3 items-start bg-slate-800/50 p-3 rounded-lg">
                <div className="w-6 h-6 rounded-full bg-emerald-600 flex items-center justify-center text-xs font-bold text-white shrink-0">
                  2
                </div>
                <div>
                  <p className="text-sm text-white">
                    The token is created via{" "}
                    <code className="bg-slate-700 px-1 rounded text-blue-400">_safeMint(to, tokenId)</code>
                  </p>
                  <p className="text-xs text-gray-500">
                    This registers the owner in the blockchain&apos;s ownership mapping
                  </p>
                </div>
              </div>

              <div className="flex gap-3 items-start bg-slate-800/50 p-3 rounded-lg">
                <div className="w-6 h-6 rounded-full bg-emerald-600 flex items-center justify-center text-xs font-bold text-white shrink-0">
                  3
                </div>
                <div>
                  <p className="text-sm text-white">
                    Animal data is stored:{" "}
                    <code className="bg-slate-700 px-1 rounded text-purple-400">
                      animals[tokenId] = Animal{"{...}"}
                    </code>
                  </p>
                  <p className="text-xs text-gray-500">
                    The type, creation block, and nickname are permanently recorded
                  </p>
                </div>
              </div>

              <div className="flex gap-3 items-start bg-slate-800/50 p-3 rounded-lg">
                <div className="w-6 h-6 rounded-full bg-emerald-600 flex items-center justify-center text-xs font-bold text-white shrink-0">
                  4
                </div>
                <div>
                  <p className="text-sm text-white">
                    An event is emitted:{" "}
                    <code className="bg-slate-700 px-1 rounded text-pink-400">AnimalMinted(owner, tokenId, type)</code>
                  </p>
                  <p className="text-xs text-gray-500">This allows external apps to track new tokens being created</p>
                </div>
              </div>
            </div>

            <div className="bg-amber-900/30 border border-amber-500/30 rounded-lg p-3 mb-4">
              <p className="text-xs text-amber-200 flex items-center gap-2">
                <span className="text-lg">💡</span>
                <span>
                  <strong>Key insight:</strong> Once minted, the token exists forever on the blockchain. Only the owner
                  can transfer it, and the history is always traceable!
                </span>
              </p>
            </div>

            <div className="flex gap-3">
              <button
                onClick={onClose}
                className="flex-1 py-2 bg-slate-700 hover:bg-slate-600 text-gray-300 rounded-lg transition-colors"
              >
                Close
              </button>
              <button
                onClick={handleStartQuiz}
                className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg font-medium transition-colors"
              >
                Take the Quiz →
              </button>
            </div>
          </div>
        )}

        {/* Step: Quiz - Multiple choice questions */}
        {step === "quiz" && currentQuestion && (
          <div className="overflow-y-auto flex-1 min-h-0 pr-2 scrollbar-thin scrollbar-thumb-slate-600 scrollbar-track-transparent">
            {/* Progress indicator */}
            <div className="flex items-center gap-2 mb-4">
              <span className="text-xs text-gray-500">
                Question {currentQuestionIndex + 1} of {QUIZ_QUESTIONS.length}
              </span>
              <div className="flex-1 h-1 bg-slate-700 rounded-full overflow-hidden">
                <div
                  className="h-full bg-emerald-500 transition-all duration-300"
                  style={{ width: `${((currentQuestionIndex + 1) / QUIZ_QUESTIONS.length) * 100}%` }}
                />
              </div>
              <span className="text-xs text-emerald-400">
                {quizScore}/{QUIZ_QUESTIONS.length} correct
              </span>
            </div>

            {/* Question */}
            <div className="bg-slate-800 rounded-lg p-4 mb-4">
              <h3 className="text-lg font-semibold text-white mb-1">{currentQuestion.question}</h3>
            </div>

            {/* Answer options */}
            <div className="space-y-2 mb-4">
              {currentQuestion.options.map(option => {
                const isSelected = selectedAnswer === option.id;
                const isCorrect = option.id === currentQuestion.correctAnswer;
                const showResult = showExplanation;

                let optionStyle = "bg-slate-800 border-slate-600 hover:border-emerald-500";
                if (showResult && isCorrect) {
                  optionStyle = "bg-green-900/50 border-green-500";
                } else if (showResult && isSelected && !isCorrect) {
                  optionStyle = "bg-red-900/50 border-red-500";
                } else if (isSelected) {
                  optionStyle = "bg-emerald-900/50 border-emerald-500";
                }

                return (
                  <button
                    key={option.id}
                    onClick={() => handleAnswerSelect(option.id)}
                    disabled={showExplanation}
                    className={`w-full flex items-center gap-3 p-3 rounded-lg border-2 transition-all text-left ${optionStyle} ${showExplanation ? "cursor-default" : "cursor-pointer"}`}
                  >
                    <div
                      className={`w-6 h-6 rounded-full border-2 flex items-center justify-center text-xs font-bold ${
                        isSelected ? "border-emerald-400 text-emerald-400" : "border-gray-500 text-gray-500"
                      }`}
                    >
                      {option.id.toUpperCase()}
                    </div>
                    <span className={`flex-1 text-sm ${isSelected ? "text-white" : "text-gray-300"}`}>
                      {option.text}
                    </span>
                    {showResult && isCorrect && <span className="text-green-400">✓</span>}
                    {showResult && isSelected && !isCorrect && <span className="text-red-400">✗</span>}
                  </button>
                );
              })}
            </div>

            {/* Explanation (shown after answering) */}
            {showExplanation && (
              <div
                className={`rounded-lg p-4 mb-4 ${
                  selectedAnswer === currentQuestion.correctAnswer
                    ? "bg-green-900/30 border border-green-500/30"
                    : "bg-amber-900/30 border border-amber-500/30"
                }`}
              >
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-lg">{selectedAnswer === currentQuestion.correctAnswer ? "🎉" : "💡"}</span>
                  <span
                    className={`font-semibold ${
                      selectedAnswer === currentQuestion.correctAnswer ? "text-green-300" : "text-amber-300"
                    }`}
                  >
                    {selectedAnswer === currentQuestion.correctAnswer ? "Correct!" : "Not quite right"}
                  </span>
                </div>
                <p className="text-sm text-gray-300">{currentQuestion.explanation}</p>
              </div>
            )}

            {/* Action buttons */}
            <div className="flex gap-3">
              <button
                onClick={handleBack}
                className="flex-1 py-2 bg-slate-700 hover:bg-slate-600 text-gray-300 rounded-lg transition-colors"
              >
                ← Back
              </button>
              {!showExplanation ? (
                <button
                  onClick={handleSubmitAnswer}
                  disabled={!selectedAnswer}
                  className={`flex-1 py-2 font-medium rounded-lg transition-colors ${
                    selectedAnswer
                      ? "bg-emerald-600 hover:bg-emerald-500 text-white"
                      : "bg-slate-700 text-gray-500 cursor-not-allowed"
                  }`}
                >
                  Check Answer
                </button>
              ) : (
                <button
                  onClick={handleNextQuestion}
                  className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg font-medium transition-colors"
                >
                  {currentQuestionIndex < QUIZ_QUESTIONS.length - 1 ? "Next Question →" : "Start Minting! 🎉"}
                </button>
              )}
            </div>
          </div>
        )}

        {/* Step 1: Select Animal */}
        {step === "select" && (
          <div className="overflow-y-auto flex-1 min-h-0 pr-2 scrollbar-thin scrollbar-thumb-slate-600 scrollbar-track-transparent">
            <div className="bg-slate-800 rounded-lg p-4 mb-4">
              <h3 className="text-sm font-semibold text-gray-300 mb-2">🎓 What is Tokenization?</h3>
              <p className="text-xs text-gray-400 leading-relaxed">
                <strong>Tokenization</strong> converts real-world assets into digital tokens on the blockchain. When you
                tokenize an animal:
              </p>
              <ul className="text-xs text-gray-400 mt-2 space-y-1">
                <li>
                  • The animal gets a unique <code className="bg-slate-700 px-1 rounded">tokenId</code> (digital
                  certificate)
                </li>
                <li>
                  • You become the verified <code className="bg-slate-700 px-1 rounded">ownerOf(tokenId)</code>
                </li>
                <li>• Ownership is recorded permanently on-chain</li>
                <li>• The token can be traded or transferred to others</li>
              </ul>
            </div>

            <h3 className="text-sm font-semibold text-emerald-300 mb-3">Select an animal to tokenize:</h3>

            <div className="grid grid-cols-1 gap-2 mb-4">
              {ANIMALS.map(animal => (
                <button
                  key={animal.type}
                  onClick={() => handleSelectAnimal(animal.type)}
                  className="flex items-center gap-4 p-3 bg-slate-800 hover:bg-slate-700 rounded-lg border border-slate-600 hover:border-red-500 transition-colors text-left"
                >
                  <span className="text-4xl">{animal.emoji}</span>
                  <div className="flex-1">
                    <div className="font-medium text-white">{animal.name}</div>
                    <div className="text-xs text-gray-400">{animal.description}</div>
                  </div>
                  <div className="text-emerald-400 text-xs">FREE</div>
                </button>
              ))}
            </div>

            <button
              onClick={onClose}
              className="w-full py-2 bg-slate-700 hover:bg-slate-600 text-gray-300 rounded-lg transition-colors"
            >
              Close
            </button>
          </div>
        )}

        {/* Step 2: Customize */}
        {step === "customize" && selectedAnimalData && (
          <div className="overflow-y-auto flex-1 min-h-0 pr-2 scrollbar-thin scrollbar-thumb-slate-600 scrollbar-track-transparent">
            <div className="bg-emerald-900/30 border border-emerald-500/30 rounded-lg p-4 mb-4">
              <div className="flex items-center gap-4">
                <span className="text-5xl">{selectedAnimalData.emoji}</span>
                <div>
                  <div className="text-lg font-bold text-white">{selectedAnimalData.name}</div>
                  <div className="text-xs text-gray-400">Ready to be tokenized!</div>
                </div>
              </div>
            </div>

            <div className="mb-4">
              <label className="block text-sm font-semibold text-gray-300 mb-2">
                Name this asset (stored on-chain):
              </label>
              <input
                type="text"
                value={nickname}
                onChange={e => setNickname(e.target.value)}
                className="w-full px-4 py-2 bg-slate-800 border border-slate-600 rounded-lg text-white focus:border-emerald-500 focus:outline-none"
                placeholder="Enter a name..."
                maxLength={32}
              />
              <p className="text-xs text-gray-500 mt-1">This becomes part of the token&apos;s permanent metadata</p>
            </div>

            <div className="bg-slate-800 rounded-lg p-3 mb-4">
              <h4 className="text-xs font-semibold text-gray-400 mb-2">Token Registry:</h4>
              <div className="text-xs font-mono text-gray-300">
                <div>
                  Registry: <span className="text-emerald-400">{contractAddress?.slice(0, 12)}...</span>
                </div>
                <div>
                  Action: <span className="text-blue-400">mint(to, animalType, nickname)</span>
                </div>
                <div>
                  Fee: <span className="text-green-400">0 ETH (free for learning!)</span>
                </div>
              </div>
            </div>

            <div className="flex gap-3">
              <button
                onClick={handleBack}
                className="flex-1 py-2 bg-slate-700 hover:bg-slate-600 text-gray-300 rounded-lg transition-colors"
              >
                ← Back
              </button>
              <button
                onClick={handleConfirm}
                disabled={!nickname.trim()}
                className={`flex-1 py-2 font-medium rounded-lg transition-colors ${
                  nickname.trim()
                    ? "bg-emerald-600 hover:bg-emerald-500 text-white"
                    : "bg-slate-700 text-gray-500 cursor-not-allowed"
                }`}
              >
                Continue →
              </button>
            </div>
          </div>
        )}

        {/* Step 3: Confirm */}
        {step === "confirm" && selectedAnimalData && (
          <div className="overflow-y-auto flex-1 min-h-0 pr-2 scrollbar-thin scrollbar-thumb-slate-600 scrollbar-track-transparent">
            <div className="bg-blue-900/30 border border-blue-500/30 rounded-lg p-4 mb-4">
              <h3 className="text-sm font-bold text-blue-400 mb-2">🔍 Tokenization Transaction</h3>
              <div className="font-mono text-xs bg-slate-900 p-3 rounded text-green-400">
                <div>mint(</div>
                <div className="pl-4 text-gray-400">
                  owner: <span className="text-amber-400">your_address</span>,
                </div>
                <div className="pl-4 text-gray-400">
                  assetType: <span className="text-blue-400">{selectedAnimal}</span> {/* comment: */}
                  {`// ${selectedAnimalData.name}`}
                </div>
                <div className="pl-4 text-gray-400">
                  name: <span className="text-emerald-400">&quot;{nickname}&quot;</span>
                </div>
                <div>)</div>
              </div>
            </div>

            <div className="bg-emerald-900/30 border border-emerald-500/30 rounded-lg p-4 mb-4">
              <h3 className="text-sm font-semibold text-emerald-300 mb-2">When you tokenize:</h3>
              <ul className="text-xs text-emerald-200 space-y-1">
                <li>1. A blockchain transaction is created</li>
                <li>2. Your animal receives a unique tokenId (digital certificate)</li>
                <li>3. You are registered as the verified owner</li>
                <li>4. The token can now be traded or transferred</li>
              </ul>
            </div>

            <div className="bg-amber-900/30 border border-amber-500/30 rounded-lg p-3 mb-4">
              <p className="text-xs text-amber-200 flex items-center gap-2">
                <span className="text-2xl">{selectedAnimalData.emoji}</span>
                <span>
                  <strong>Tokenizing:</strong> {nickname}
                  <br />
                  <span className="text-gray-400">Asset Type: {selectedAnimalData.name}</span>
                </span>
              </p>
            </div>

            <div className="flex gap-3">
              <button
                onClick={handleBack}
                className="flex-1 py-2 bg-slate-700 hover:bg-slate-600 text-gray-300 rounded-lg transition-colors"
              >
                ← Back
              </button>
              <button
                onClick={handleMint}
                disabled={isMinting}
                className={`flex-1 py-2 font-medium rounded-lg transition-colors ${
                  isMinting ? "bg-gray-600 text-gray-400 cursor-wait" : "bg-red-600 hover:bg-red-500 text-white"
                }`}
              >
                {isMinting ? "Tokenizing..." : "Tokenize Animal"}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
