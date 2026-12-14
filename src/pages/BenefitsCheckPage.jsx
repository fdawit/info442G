// The benefits eleigbaility check page

import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { QUESTIONS } from '../data/questions';
import { getPath, hasAnswer } from '../utils/questionnaire';
import { hasIncomeFigures, getIncomeOptions } from '../utils/incomeRanges';
import { saveAnswers, clearSavedAnswers, getRememberedZip } from '../utils/storage';
import { isFiveDigits } from '../services/foodResources';
import ChoiceQuestion from '../components/ChoiceQuestion';
import LocationQuestion from '../components/LocationQuestion';
import './BenefitsCheckPage.css';

const WHERE_QUESTION = 5;

export default function BenefitsCheckPage() {
  const navigate = useNavigate();
  const [answers, setAnswers] = useState({});
  const [current, setCurrent] = useState(1);
  const [zipMessage, setZipMessage] = useState('');
  const [choiceMessage, setChoiceMessage] = useState('');

  useEffect(() => {
    clearSavedAnswers();
  }, []);

  const incomeAvailable = hasIncomeFigures();
  const path = getPath(incomeAvailable);
  const position = path.indexOf(current);
  const isLast = position === path.length - 1;
  const question = QUESTIONS[current];
  const answered = hasAnswer(answers[current]);

  function saveAnswer(number, value) {
    const newAnswers = { ...answers, [number]: value };
    if (number === 1) {
      delete newAnswers[2];
    }
    setAnswers(newAnswers);
    setChoiceMessage('');
  }

  function goTo(number) {
    const rememberedZip = getRememberedZip();
    if (number === WHERE_QUESTION && answers[WHERE_QUESTION] === undefined && rememberedZip) {
      setAnswers({ ...answers, [WHERE_QUESTION]: { zip: rememberedZip } });
    }
    setZipMessage('');
    setChoiceMessage('');
    setCurrent(number);
  }

  function finish(finalAnswers) {
    saveAnswers({ answers: finalAnswers, incomeAvailable: incomeAvailable });
    navigate('/benefits-results');
  }

  function handleNext() {
    if (!answered) {
      setChoiceMessage('Please choose and answer to continue.');
      return;
    }
    goTo(path[position + 1]);
  }

  function handlePrevious() {
    goTo(path[position - 1]);
  }

  function handleSubmit() {
    if (!answered) {
      setZipMessage('Enter a ZIP code, use your location, or choose Skip.');
      return;
    }
    const where = answers[WHERE_QUESTION];
    if (where && where.zip !== undefined && !isFiveDigits(where.zip.trim())) {
      setZipMessage('Please enter 5-digit zip code.');
      return;
    }
    finish(answers);
  }

  function handleSkip() {
    finish({ ...answers, [WHERE_QUESTION]: 'skip' });
  }

  let options = [];
  if (question.kind === 'income') {
    options = getIncomeOptions(answers[1]);
  } else if (question.answers) {
    options = question.answers.map((answer) => ({ value: answer, label: answer }));
  }

  return (
    <main className="benefits-check-page">
      <h1>See which benefits you can get</h1>
      <p className="food-today-link">Need food today? <Link to="/">Find food banks and meal sites near you</Link></p>
      <p>Question {position + 1} of {path.length}</p>
      <progress value={position + 1} max={path.length} aria-label="Progress" />
      <div className="question-panel">
        {question.kind === 'location' ? (
          <LocationQuestion
            question={question}
            value={answers[WHERE_QUESTION]}
            message={zipMessage}
            onChange={(value) => saveAnswer(WHERE_QUESTION, value)}
            onMessage={setZipMessage}
            onSkip={handleSkip}
          />
        ) : (
          <ChoiceQuestion
            question={question}
            options={options}
            value={answers[current]}
            onChange={(value) => saveAnswer(current, value)}
          />
        )}
      </div>
      
      {choiceMessage && <p className="zip-search-error" role="alert">{choiceMessage}</p>}
      <div className="question-buttons">
        <button type="button" onClick={handlePrevious} disabled={position === 0}>Previous</button>
        {isLast ? (
          <button type="button" onClick={handleSubmit}>See my results</button>
        ) : (
          <button type="button" onClick={handleNext}>Next</button>
        )}
      </div>
    </main>
  );
}
