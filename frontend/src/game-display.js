const TURN_TEXT = { w: 'White to move', b: 'Black to move' }

export function getEvaluationScore(game) {
  if (game.isCheckmate()) return game.turn() === 'w' ? -5 : 5
  return game.history().length % 2 ? 0.2 : -0.1
}

export function getGameStatus(game, aiThinking = false) {
  if (game.isCheckmate()) return `${game.turn() === 'w' ? 'Black' : 'White'} wins by checkmate`
  if (game.isDraw()) return game.isStalemate() ? 'Draw by stalemate' : 'Draw'
  if (aiThinking) return 'Computer is thinking…'
  if (game.isCheck()) return `Check — ${TURN_TEXT[game.turn()]}`
  return TURN_TEXT[game.turn()]
}
