export const topics = [
  {
    name: '早间规划', hint: '理清今天的优先级',
    questions: ['今天最想完成哪几件事？', '哪一件最重要？有没有时间限制？', '到工位后，第一步打算做什么？'],
    goal: '请按优先级排出今天的行动清单，先说最重要的一步。'
  },
  {
    name: '灵感随记', hint: '留住路上的好点子',
    questions: ['刚刚想到了什么好点子？', '这个想法能帮谁解决什么问题？', '你想怎么试一试？'],
    goal: '请把我的想法整理成一张灵感卡，并建议最小的验证步骤。'
  },
  {
    name: '下班复盘', hint: '回顾今天的收获',
    questions: ['今天哪件事让你最有成就感？', '还有什么事没做完，或是遇到了困难？', '明天想先处理什么？'],
    goal: '请用收获、卡点和明日第一步帮我复盘今天。'
  },
  {
    name: '出发前准备', hint: '想好要带的东西',
    questions: ['今天要去哪里、做什么？', '有哪些必带物品或材料？', '还有什么临时安排？'],
    goal: '请列一份出发前检查清单，标明我可能遗漏的东西。'
  },
  {
    name: '会议预演', hint: '提前过一遍发言',
    questions: ['今天要向谁讲什么？', '你希望对方记住哪一点？', '你最担心被问到什么？'],
    goal: '请给我一段简短的会议开场白，并和我预演可能的提问。'
  },
  {
    name: '放松一下', hint: '让思绪慢慢沉淀',
    questions: ['今天的心情怎么样？', '是什么让你有这种感受？', '回家后想为自己做件什么小事？'],
    goal: '请温和地回应我的感受，陪我聊一聊，不要说教。'
  },
  {
    name: '随心聊聊', hint: '说说你现在的想法',
    questions: ['在路上，想聊点什么？', '这件事里，最让你在意的是什么？', '希望 WorkBuddy 怎么帮你？'],
    goal: '请根据我说的内容，回应我的想法和问题。'
  }
]

export const commutePrompt = '我正在通勤，请用适合听的口语中文回答。先说结论，每次不超过三句话，不用表格或长列表。一次只问我一个问题，等我回答再继续。涉及发消息、改文件等操作，先征得我确认。'

export function nextQuestion(session) {
  const { topic, turns } = session
  if (turns.at(-1)?.reply) return '想继续问 WorkBuddy 什么？'
  return topics[topic].questions[turns.length] || '内容已记下。可以补充细节，或说“结束记录”来整理。'
}

export function buildPrompt(session) {
  const dialogue = session.turns.map(turn =>
    turn.reply ? `WorkBuddy 上次回复：${turn.reply}` : `引导：${turn.question}\n我：${turn.text}`
  ).join('\n')
  return `${commutePrompt}\n\n${topics[session.topic].goal}\n\n${dialogue}`
}

export function updateHistory(history, session) {
  return [session, ...history.filter(item => item.id !== session.id)].slice(0, 30)
}
