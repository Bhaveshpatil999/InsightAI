import axios from 'axios'

const api = axios.create({ baseURL: '/api', timeout: 120000 })

export const uploadFile = (file, mode, language, sessionId, onProgress) => {
  const form = new FormData()
  form.append('file', file)
  form.append('mode', mode)
  form.append('language', language)
  form.append('session_id', sessionId)
  return api.post('/upload', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress: e => onProgress && onProgress(Math.round(e.loaded * 100 / e.total))
  })
}

export const processYouTube = (url, mode, language) =>
  api.post('/youtube', { url, mode, language })

export const askQuestion = (question, sessionId, chatHistory) =>
  api.post('/ask', { question, session_id: sessionId, chat_history: chatHistory })

export const getQuiz = (sessionId, num = 5) =>
  api.get(`/quiz/${sessionId}?num_questions=${num}`)

export const getFlashcards = (sessionId, num = 8) =>
  api.get(`/flashcards/${sessionId}?num_cards=${num}`)

export const getMindmap = (sessionId) =>
  api.get(`/mindmap/${sessionId}`)

export const translateText = (text, targetLanguage) =>
  api.post('/translate', { text, target_language: targetLanguage })

export const exportSummary = async (summary, title, format) => {
  const res = await api.post('/export', { summary, title, format }, { responseType: 'blob' })
  const url = URL.createObjectURL(res.data)
  const a = document.createElement('a')
  a.href = url
  a.download = `summary.${format}`
  a.click()
  URL.revokeObjectURL(url)
}
