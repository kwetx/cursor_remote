import test from 'node:test'
import assert from 'node:assert/strict'
import { topics, nextQuestion, buildPrompt, updateHistory } from '../src/conversation.js'

test('each topic leads to an editable prompt, preserving the order of questions and answers', () => {
  topics.forEach(({ questions, goal }, topic) => {
    const session = { topic, turns: [] }
    for (const [i, question] of questions.entries()) {
      assert.equal(nextQuestion(session), question)
      session.turns.push({ question, text: `要点${i}` })
    }
    assert.match(nextQuestion(session), /结束记录/)
    const prompt = buildPrompt(session)
    assert.ok(prompt.includes(goal))
    assert.match(prompt, /要点0[\s\S]+要点1[\s\S]+要点2/)
  })
})

test('pasted replies stay distinct from user input', () => {
  const session = { topic: 0, turns: [{ reply: '先做第一件事。' }] }
  assert.match(nextQuestion(session), /继续问/)
  assert.match(buildPrompt(session), /WorkBuddy 上次回复：先做第一件事。/)
})

test('resuming a conversation updates it in place and storage is capped', () => {
  let history = []
  for (let id = 0; id <= 30; id++) history = updateHistory(history, { id })
  assert.equal(history.length, 30)
  assert.equal(history.at(-1).id, 1)
  history = updateHistory(history, { id: 1, text: '继续' })
  assert.equal(history[0].text, '继续')
  assert.equal(history.length, 30)
  assert.equal(history.at(-1).id, 2)
})
