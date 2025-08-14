import { useNavigate } from 'react-router-dom';

const QuizContainer = () => {
  const navigate = useNavigate();

  // Automatically redirect to chat interface
  navigate('/');

  return null;
};

export default QuizContainer;