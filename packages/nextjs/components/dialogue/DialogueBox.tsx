"use client";

import { useEffect, useRef, useState } from "react";

export interface Message {
  role: "npc" | "player";
  content: string;
  timestamp: Date;
}

// Quiz questions about ERC-721 and smart contract deployment
const DEPLOY_QUIZ_QUESTIONS = [
  {
    id: 1,
    question: "What does the ERC-721 standard define?",
    options: [
      { id: "a", text: "Fungible tokens (like currencies)" },
      { id: "b", text: "Non-fungible tokens (unique items)" },
      { id: "c", text: "Blockchain consensus rules" },
      { id: "d", text: "Wallet address formats" },
    ],
    correctAnswer: "b",
    explanation: "ERC-721 is the standard for Non-Fungible Tokens (NFTs). Each token is unique!",
  },
  {
    id: 2,
    question: "What happens when you deploy a smart contract?",
    options: [
      { id: "a", text: "It runs only on your computer" },
      { id: "b", text: "It is permanently stored on the blockchain" },
      { id: "c", text: "It can be easily deleted later" },
      { id: "d", text: "It needs central authority approval" },
    ],
    correctAnswer: "b",
    explanation: "Smart contracts are permanently stored on the blockchain - they can't be deleted!",
  },
  {
    id: 3,
    question: "What is the 'constructor' in a smart contract?",
    options: [
      { id: "a", text: "Runs every time someone calls the contract" },
      { id: "b", text: "Runs once when the contract is deployed" },
      { id: "c", text: "A variable that stores the owner" },
      { id: "d", text: "A tool for building the UI" },
    ],
    correctAnswer: "b",
    explanation: "The constructor runs exactly once when deployed - it sets up initial values!",
  },
];

interface DialogueBoxProps {
  npcName: string;
  npcTitle?: string;
  npcEmoji?: string;
  messages: Message[];
  onSendMessage: (message: string) => void;
  onClose: () => void;
  isLoading?: boolean;
  onOpenEditor?: () => void;
  showEditorButton?: boolean;
}

export function DialogueBox({
  npcName,
  npcTitle = "Safari Ranger",
  npcEmoji = "🧑‍🌾",
  messages,
  onSendMessage,
  onClose,
  isLoading = false,
  onOpenEditor,
  showEditorButton = false,
}: DialogueBoxProps) {
  const [input, setInput] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Quiz state
  const [showEducation, setShowEducation] = useState(false);
  const [quizActive, setQuizActive] = useState(false);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [showExplanation, setShowExplanation] = useState(false);
  const [quizCompleted, setQuizCompleted] = useState(false);
  const [quizScore, setQuizScore] = useState(0);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, showEducation, quizActive, currentQuestionIndex, showExplanation]);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (input.trim() && !isLoading) {
      onSendMessage(input.trim());
      setInput("");
    }
  };

  // Quiz handlers
  const handleStartEducation = () => {
    setShowEducation(true);
  };

  const handleStartQuiz = () => {
    setShowEducation(false);
    setQuizActive(true);
    setCurrentQuestionIndex(0);
    setSelectedAnswer(null);
    setShowExplanation(false);
    setQuizScore(0);
  };

  const handleAnswerSelect = (answerId: string) => {
    if (showExplanation) return;
    setSelectedAnswer(answerId);
  };

  const handleSubmitAnswer = () => {
    if (!selectedAnswer) return;
    const currentQuestion = DEPLOY_QUIZ_QUESTIONS[currentQuestionIndex];
    const isCorrect = selectedAnswer === currentQuestion.correctAnswer;
    if (isCorrect) {
      setQuizScore(prev => prev + 1);
    }
    setShowExplanation(true);
  };

  const handleNextQuestion = () => {
    if (currentQuestionIndex < DEPLOY_QUIZ_QUESTIONS.length - 1) {
      setCurrentQuestionIndex(prev => prev + 1);
      setSelectedAnswer(null);
      setShowExplanation(false);
    } else {
      // Quiz completed
      setQuizActive(false);
      setQuizCompleted(true);
    }
  };

  const currentQuestion = DEPLOY_QUIZ_QUESTIONS[currentQuestionIndex];

  return (
    <div
      className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
      onKeyDown={e => e.stopPropagation()}
      onKeyUp={e => e.stopPropagation()}
    >
      <div className="bg-gradient-to-b from-slate-900 to-slate-950 rounded-xl shadow-2xl w-full max-w-2xl border border-emerald-500/30 overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-emerald-900/50 to-teal-900/50 px-6 py-4 border-b border-emerald-500/30 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-emerald-600 flex items-center justify-center text-xl">
              {npcEmoji}
            </div>
            <div>
              <h2 className="text-lg font-bold text-emerald-200">{npcName}</h2>
              <p className="text-xs text-emerald-400">{npcTitle}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {showEditorButton && quizCompleted && (
              <button
                onClick={onOpenEditor}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-sm font-medium transition-colors flex items-center gap-2"
              >
                <span>📝</span>
                Open Editor
              </button>
            )}
            <button onClick={onClose} className="text-gray-400 hover:text-white transition-colors p-2">
              ✕
            </button>
          </div>
        </div>

        {/* Messages */}
        <div className="h-80 overflow-y-auto p-4 space-y-4 scrollbar-thin scrollbar-thumb-purple-600 scrollbar-track-transparent">
          {messages.length === 0 && (
            <div className="text-center text-gray-500 py-8">
              <p className="text-4xl mb-2">✨</p>
              <p>Start a conversation with the merchant...</p>
            </div>
          )}
          {messages.map((message, index) => (
            <div key={index} className={`flex ${message.role === "player" ? "justify-end" : "justify-start"}`}>
              <div
                className={`max-w-[80%] rounded-2xl px-4 py-3 ${
                  message.role === "player"
                    ? "bg-blue-600 text-white rounded-br-md"
                    : "bg-purple-900/50 text-purple-100 rounded-bl-md border border-purple-500/30"
                }`}
              >
                <p className="text-sm leading-relaxed whitespace-pre-wrap">{message.content}</p>
              </div>
            </div>
          ))}
          {isLoading && (
            <div className="flex justify-start">
              <div className="bg-purple-900/50 text-purple-100 rounded-2xl rounded-bl-md px-4 py-3 border border-purple-500/30">
                <div className="flex items-center gap-1">
                  <div
                    className="w-2 h-2 bg-purple-400 rounded-full animate-bounce"
                    style={{ animationDelay: "0ms" }}
                  />
                  <div
                    className="w-2 h-2 bg-purple-400 rounded-full animate-bounce"
                    style={{ animationDelay: "150ms" }}
                  />
                  <div
                    className="w-2 h-2 bg-purple-400 rounded-full animate-bounce"
                    style={{ animationDelay: "300ms" }}
                  />
                </div>
              </div>
            </div>
          )}

          {/* Education UI - Ranger Rick teaches before the quiz */}
          {showEducation && !quizActive && !quizCompleted && (
            <div className="space-y-3">
              {/* Message 1 */}
              <div className="flex justify-start">
                <div className="max-w-[85%] rounded-2xl rounded-bl-md px-4 py-3 bg-purple-900/50 text-purple-100 border border-purple-500/30">
                  <p className="text-sm leading-relaxed">
                    Alright partner, before we build your animal registry, let me tell you about a few important things!
                    🤠
                  </p>
                </div>
              </div>

              {/* Message 2 - ERC-721 */}
              <div className="flex justify-start">
                <div className="max-w-[85%] rounded-2xl rounded-bl-md px-4 py-3 bg-purple-900/50 text-purple-100 border border-purple-500/30">
                  <p className="text-sm leading-relaxed">
                    First up: <span className="text-emerald-400 font-semibold">ERC-721</span>. That&apos;s the fancy
                    name for the standard that defines{" "}
                    <span className="text-amber-400 font-semibold">Non-Fungible Tokens</span> - unique items where each
                    one is different!
                  </p>
                  <p className="text-sm leading-relaxed mt-2">
                    Think of it like our safari animals - every lion, elephant, and giraffe is one-of-a-kind.
                    That&apos;s what makes them non-fungible! 🦁
                  </p>
                </div>
              </div>

              {/* Message 3 - Deployment */}
              <div className="flex justify-start">
                <div className="max-w-[85%] rounded-2xl rounded-bl-md px-4 py-3 bg-purple-900/50 text-purple-100 border border-purple-500/30">
                  <p className="text-sm leading-relaxed">
                    Now, when you <span className="text-blue-400 font-semibold">deploy</span> a smart contract, it gets{" "}
                    <span className="text-amber-400 font-semibold">permanently stored on the blockchain</span>.
                  </p>
                  <p className="text-sm leading-relaxed mt-2">
                    It&apos;s like building a fence on the ranch - once it&apos;s up, it&apos;s there for good! No
                    taking it down. 🏗️
                  </p>
                </div>
              </div>

              {/* Message 4 - Constructor */}
              <div className="flex justify-start">
                <div className="max-w-[85%] rounded-2xl rounded-bl-md px-4 py-3 bg-purple-900/50 text-purple-100 border border-purple-500/30">
                  <p className="text-sm leading-relaxed">
                    Last thing - the{" "}
                    <code className="bg-slate-700 px-1.5 py-0.5 rounded text-purple-400">constructor</code>. This
                    special function{" "}
                    <span className="text-amber-400 font-semibold">runs exactly once when you deploy</span> the
                    contract.
                  </p>
                  <p className="text-sm leading-relaxed mt-2">
                    It&apos;s like the grand opening of your ranch - you set the name, hang the sign, and that&apos;s
                    it! Only happens once. 🎉
                  </p>
                </div>
              </div>

              {/* Message 5 - Ready check */}
              <div className="flex justify-start">
                <div className="max-w-[85%] rounded-2xl rounded-bl-md px-4 py-3 bg-purple-900/50 text-purple-100 border border-purple-500/30">
                  <p className="text-sm leading-relaxed">
                    Got all that? Let me give you a quick quiz to make sure you&apos;re ready to build! Don&apos;t
                    worry, I just taught you everything you need. 😉
                  </p>
                </div>
              </div>

              <button
                onClick={handleStartQuiz}
                className="w-full py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg font-medium transition-colors"
              >
                I&apos;m Ready! Let&apos;s Go! 🎯
              </button>
            </div>
          )}

          {/* Quiz UI - shows in the chat area */}
          {quizActive && currentQuestion && (
            <div className="bg-gradient-to-r from-emerald-900/30 to-teal-900/30 rounded-xl p-4 border border-emerald-500/30">
              {/* Progress */}
              <div className="flex items-center gap-2 mb-3">
                <span className="text-xs text-gray-400">
                  Question {currentQuestionIndex + 1}/{DEPLOY_QUIZ_QUESTIONS.length}
                </span>
                <div className="flex-1 h-1 bg-slate-700 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-emerald-500 transition-all duration-300"
                    style={{ width: `${((currentQuestionIndex + 1) / DEPLOY_QUIZ_QUESTIONS.length) * 100}%` }}
                  />
                </div>
                <span className="text-xs text-emerald-400">{quizScore} correct</span>
              </div>

              {/* Question */}
              <p className="text-white font-medium mb-3">{currentQuestion.question}</p>

              {/* Options */}
              <div className="space-y-2 mb-3">
                {currentQuestion.options.map(option => {
                  const isSelected = selectedAnswer === option.id;
                  const isCorrect = option.id === currentQuestion.correctAnswer;
                  const showResult = showExplanation;

                  let optionStyle = "bg-slate-800/50 border-slate-600 hover:border-emerald-500";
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
                      className={`w-full flex items-center gap-2 p-2 rounded-lg border transition-all text-left text-sm ${optionStyle} ${showExplanation ? "cursor-default" : "cursor-pointer"}`}
                    >
                      <div
                        className={`w-5 h-5 rounded-full border flex items-center justify-center text-xs font-bold ${
                          isSelected ? "border-emerald-400 text-emerald-400" : "border-gray-500 text-gray-500"
                        }`}
                      >
                        {option.id.toUpperCase()}
                      </div>
                      <span className={`flex-1 ${isSelected ? "text-white" : "text-gray-300"}`}>{option.text}</span>
                      {showResult && isCorrect && <span className="text-green-400">✓</span>}
                      {showResult && isSelected && !isCorrect && <span className="text-red-400">✗</span>}
                    </button>
                  );
                })}
              </div>

              {/* Explanation */}
              {showExplanation && (
                <div
                  className={`rounded-lg p-3 mb-3 text-sm ${
                    selectedAnswer === currentQuestion.correctAnswer
                      ? "bg-green-900/30 border border-green-500/30 text-green-200"
                      : "bg-amber-900/30 border border-amber-500/30 text-amber-200"
                  }`}
                >
                  {selectedAnswer === currentQuestion.correctAnswer ? "🎉 " : "💡 "}
                  {currentQuestion.explanation}
                </div>
              )}

              {/* Action button */}
              {!showExplanation ? (
                <button
                  onClick={handleSubmitAnswer}
                  disabled={!selectedAnswer}
                  className={`w-full py-2 rounded-lg font-medium text-sm transition-colors ${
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
                  className="w-full py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg font-medium text-sm transition-colors"
                >
                  {currentQuestionIndex < DEPLOY_QUIZ_QUESTIONS.length - 1 ? "Next Question →" : "Complete Quiz! 🎉"}
                </button>
              )}
            </div>
          )}

          {/* Quiz completion message */}
          {quizCompleted && !quizActive && (
            <div className="bg-gradient-to-r from-emerald-900/30 to-teal-900/30 rounded-xl p-4 border border-emerald-500/30">
              <p className="text-emerald-300 text-sm">
                🎓 <strong>Quiz Complete!</strong> You scored {quizScore}/{DEPLOY_QUIZ_QUESTIONS.length}. You can now
                click &quot;Open Editor&quot; to create your token registry!
              </p>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input / Start Learning / Quiz Button */}
        <div className="p-4 border-t border-purple-500/30 bg-slate-900/50">
          {showEditorButton && !showEducation && !quizActive && !quizCompleted ? (
            // Show "Learn First" button when editor is needed but learning not started
            <div className="text-center">
              <p className="text-sm text-gray-400 mb-3">
                Before you can open the editor, let Ranger Rick teach you the basics!
              </p>
              <button
                onClick={handleStartEducation}
                className="px-6 py-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg font-medium transition-colors"
              >
                🧑‍🌾 Learn with Ranger Rick
              </button>
            </div>
          ) : showEducation && !quizActive ? (
            // Hide input while education is showing
            <p className="text-xs text-gray-500 text-center">Read the lesson above, then take the quiz!</p>
          ) : quizActive ? (
            // Hide input while quiz is active
            <p className="text-xs text-gray-500 text-center">Complete the quiz to continue</p>
          ) : (
            // Normal chat input
            <form onSubmit={handleSubmit}>
              <div className="flex gap-3">
                <input
                  ref={inputRef}
                  type="text"
                  value={input}
                  onChange={e => setInput(e.target.value)}
                  onKeyDown={e => e.stopPropagation()}
                  onKeyUp={e => e.stopPropagation()}
                  onKeyPress={e => e.stopPropagation()}
                  placeholder="Type your message..."
                  disabled={isLoading}
                  className="flex-1 bg-slate-800 border border-slate-700 rounded-lg px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 disabled:opacity-50"
                />
                <button
                  type="submit"
                  disabled={!input.trim() || isLoading}
                  className="px-6 py-3 bg-purple-600 hover:bg-purple-500 disabled:bg-gray-700 disabled:cursor-not-allowed text-white rounded-lg font-medium transition-colors"
                >
                  Send
                </button>
              </div>
              <p className="text-xs text-gray-500 mt-2 text-center">Press Enter to send • ESC to close</p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
