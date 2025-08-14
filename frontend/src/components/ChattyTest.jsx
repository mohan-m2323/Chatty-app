import { useState } from "react";

const generateQuestions = () => {
  const mathQuestions = [
    {
      question: "What is 15 × 7?",
      options: ["95", "105", "115", "125"],
      answer: "105"
    },
    {
      question: "What is the square root of 144?",
      options: ["10", "11", "12", "13"],
      answer: "12"
    },
    {
      question: "What is 3/4 as a percentage?",
      options: ["65%", "70%", "75%", "80%"],
      answer: "75%"
    }
  ];

  const generalKnowledgeQuestions = [
    {
      question: "Which planet is known as the Red Planet?",
      options: ["Venus", "Mars", "Jupiter", "Saturn"],
      answer: "Mars"
    },
    {
      question: "What is the largest ocean on Earth?",
      options: ["Atlantic", "Indian", "Arctic", "Pacific"],
      answer: "Pacific"
    },
    {
      question: "Who painted the Mona Lisa?",
      options: ["Van Gogh", "Da Vinci", "Picasso", "Rembrandt"],
      answer: "Da Vinci"
    }
  ];

  const allQuestions = [...mathQuestions, ...generalKnowledgeQuestions];
  const questions = [];
  const usedIndices = new Set();

  while (questions.length < 15 && usedIndices.size < allQuestions.length) {
    const randomIndex = Math.floor(Math.random() * allQuestions.length);
    if (!usedIndices.has(randomIndex)) {
      usedIndices.add(randomIndex);
      questions.push(allQuestions[randomIndex]);
    }
  }

  return questions;
};

const ChattyTest = ({ isOpen, onClose }) => {
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [score, setScore] = useState(0);
  const [isQuizCompleted, setIsQuizCompleted] = useState(false);
  const [questions, setQuestions] = useState(generateQuestions());

  const handleAnswer = (selectedAnswer) => {
    if (selectedAnswer === questions[currentQuestion].answer) {
      setScore(score + 1);
    }

    if (currentQuestion < questions.length - 1) {
      setCurrentQuestion(currentQuestion + 1);
    } else {
      setIsQuizCompleted(true);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <div className="bg-base-200 rounded-lg p-6 max-w-md w-full">
        <h2 className="text-2xl font-bold mb-4">
          {isQuizCompleted ? "Quiz Completed!" : `Question ${currentQuestion + 1}/15`}
        </h2>
        {!isQuizCompleted ? (
          <>
            <p className="mb-4">{questions[currentQuestion].question}</p>
            <div className="space-y-2">
              {questions[currentQuestion].options.map((option, index) => (
                <button
                  key={index}
                  onClick={() => handleAnswer(option)}
                  className="btn btn-outline w-full"
                >
                  {option}
                </button>
              ))}
            </div>
          </>
        ) : (
          <>
            <p className="text-xl mb-4">Your Score: {score}/15</p>
            <button
              onClick={() => {
                setIsQuizCompleted(false);
                setCurrentQuestion(0);
                setScore(0);
                setQuestions(generateQuestions());
              }}
              className="btn btn-primary w-full"
            >
              Play Again
            </button>
          </>
        )}
        <button
          onClick={onClose}
          className="btn btn-ghost w-full mt-4"
        >
          Close
        </button>
      </div>
    </div>
  );
};

export default ChattyTest;