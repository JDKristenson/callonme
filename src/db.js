const { randomBytes } = require('crypto');

const events = new Map();

const createEvent = () => {
  const eventId = randomBytes(4).toString('hex');
  events.set(eventId, {
    questions: [],
  });
  return eventId;
};

const getEvent = (eventId) => {
  return events.get(eventId);
};

const addQuestion = (eventId, question) => {
  const event = getEvent(eventId);
  if (!event) {
    return null;
  }
  const questionId = randomBytes(2).toString('hex');
  const newQuestion = { id: questionId, ...question, timestamp: new Date() };
  event.questions.push(newQuestion);
  return newQuestion;
};

const getQuestion = (eventId, questionId) => {
    const event = getEvent(eventId);
    if (!event) {
        return null;
    }
    return event.questions.find(q => q.id === questionId);
}

const pinQuestion = (eventId, questionId) => {
    const question = getQuestion(eventId, questionId);
    if (!question) {
        return null;
    }
    question.pinned = !question.pinned;
    return question;
}

const deleteQuestion = (eventId, questionId) => {
    const event = getEvent(eventId);
    if (!event) {
        return null;
    }
    event.questions = event.questions.filter(q => q.id !== questionId);
    return true;
}

const mergeQuestions = (eventId, questionIds) => {
    const event = getEvent(eventId);
    if (!event) {
        return null;
    }
    const questionsToMerge = event.questions.filter(q => questionIds.includes(q.id));
    if (questionsToMerge.length < 2) {
        return null;
    }
    const mergedText = questionsToMerge.map(q => q.question).join('\n---\n');
    const newQuestion = addQuestion(eventId, { question: mergedText, urgent: false, raiseHand: false });
    event.questions = event.questions.filter(q => !questionIds.includes(q.id));
    return newQuestion;
}

module.exports = {
  createEvent,
  getEvent,
  addQuestion,
  pinQuestion,
  deleteQuestion,
  mergeQuestions,
};
