'use strict';

const knowledgeForm = document.getElementById('zip-knowledge-form');
const knowledgeAnswer = document.getElementById('zip-knowledge-answer');
const knowledgeSources = document.getElementById('zip-knowledge-sources');

knowledgeForm.addEventListener('submit', async event => {
  event.preventDefault();
  const button = knowledgeForm.querySelector('button');
  const question = knowledgeForm.elements['question'].value.trim();
  if (!question) return;
  const localAnswer = window.frameElement?.id === 'mobile-screen'
    ? window.parent.answerFromOfficeProfile?.(question) : '';
  if (localAnswer) {
    knowledgeSources.replaceChildren();
    answerMarkdown.show(knowledgeAnswer, localAnswer);
    return;
  }
  button.disabled = true;
  knowledgeAnswer.textContent = 'Szukam w kartach usług…';
  knowledgeSources.replaceChildren();
  try {
    const response = await (window.prototypeChat ?? fetch)('/wiedza-chat', {
      method: 'POST',
      headers: {'Content-Type':'application/json'},
      body: JSON.stringify({question})
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message);
    }
    const result = await response.json();
    answerMarkdown.show(knowledgeAnswer, result.answer);
    for (const source of result.archiveSources ?? []) {
      const link = document.createElement('a');
      link.href = source.url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.textContent = source.title;
      knowledgeSources.append(link);
    }
  } catch (error) {
    knowledgeAnswer.textContent = error.message || 'Baza wiedzy jest chwilowo niedostępna.';
  } finally {
    button.disabled = false;
  }
});
