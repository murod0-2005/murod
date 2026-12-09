import { Chess } from 'chess.js'

const PIECE_VALUES = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 20_000 }
const MATE_SCORE = 100_000
const DIFFICULTY = {
  Beginner: { depth: 1, timeMs: 150 },
  Easy: { depth: 2, timeMs: 400 },
  Intermediate: { depth: 3, timeMs: 800 },
  Advanced: { depth: 4, timeMs: 1400 },
  Expert: { depth: 5, timeMs: 2000 }
}

function evaluate(game, ply) {
  if (game.isCheckmate()) return game.turn() === 'w' ? -MATE_SCORE + ply : MATE_SCORE - ply
  if (game.isDraw()) return 0

  let score = 0
  const board = game.board()
  let whiteBishops = 0
  let blackBishops = 0

  for (let rank = 0; rank < 8; rank += 1) {
    for (let file = 0; file < 8; file += 1) {
      const piece = board[rank][file]
      if (!piece) continue

      const sign = piece.color === 'w' ? 1 : -1
      const center = 3.5 - (Math.abs(3.5 - file) + Math.abs(3.5 - rank)) / 2
      let positional = 0

      if (piece.type === 'p') positional = (piece.color === 'w' ? 6 - rank : rank - 1) * 7 + center * 4
      if (piece.type === 'n' || piece.type === 'b') positional = center * 10
      if (piece.type === 'q') positional = center * 3

      score += sign * (PIECE_VALUES[piece.type] + positional)
      if (piece.type === 'b') {
        if (piece.color === 'w') whiteBishops += 1
        else blackBishops += 1
      }
    }
  }

  if (whiteBishops > 1) score += 25
  if (blackBishops > 1) score -= 25
  return score
}

function moveOrderScore(move) {
  let score = 0
  if (move.captured) score += 10 * PIECE_VALUES[move.captured] - PIECE_VALUES[move.piece]
  if (move.promotion) score += PIECE_VALUES[move.promotion] + 800
  if (move.san.includes('+')) score += 50
  if (move.san.includes('#')) score += MATE_SCORE
  return score
}

function quiescence(game, alpha, beta, ply, state, depth) {
  state.nodes += 1
  if (state.enforceDeadline && (state.nodes & 127) === 0 && Date.now() >= state.deadline) return null

  if (game.isCheckmate()) return evaluate(game, ply)
  if (game.isDraw()) return 0

  const maximizing = game.turn() === 'w'
  const inCheck = game.isCheck()
  const standPat = evaluate(game, ply)
  if (depth >= 5) return standPat

  let best = standPat
  if (!inCheck) {
    if (maximizing) {
      if (standPat >= beta) return standPat
      alpha = Math.max(alpha, standPat)
    } else {
      if (standPat <= alpha) return standPat
      beta = Math.min(beta, standPat)
    }
  }

  const moves = game.moves({ verbose: true })
    .filter(move => inCheck || move.captured || move.promotion)
    .sort((a, b) => moveOrderScore(b) - moveOrderScore(a))

  for (const move of moves) {
    game.move({ from: move.from, to: move.to, promotion: move.promotion })
    const score = quiescence(game, alpha, beta, ply + 1, state, depth + 1)
    game.undo()
    if (score === null) return null

    if (maximizing) {
      best = Math.max(best, score)
      alpha = Math.max(alpha, best)
    } else {
      best = Math.min(best, score)
      beta = Math.min(beta, best)
    }
    if (beta <= alpha) break
  }

  return best
}

function search(game, depth, alpha, beta, ply, state) {
  state.nodes += 1
  if (state.enforceDeadline && (state.nodes & 127) === 0 && Date.now() >= state.deadline) return null
  if (depth === 0) return quiescence(game, alpha, beta, ply, state, 0)

  const maximizing = game.turn() === 'w'
  const moves = game.moves({ verbose: true }).sort((a, b) => moveOrderScore(b) - moveOrderScore(a))
  if (moves.length === 0) return evaluate(game, ply)
  let best = maximizing ? -Infinity : Infinity

  for (const move of moves) {
    game.move({ from: move.from, to: move.to, promotion: move.promotion })
    const score = search(game, depth - 1, alpha, beta, ply + 1, state)
    game.undo()
    if (score === null) return null

    if (maximizing) {
      best = Math.max(best, score)
      alpha = Math.max(alpha, best)
    } else {
      best = Math.min(best, score)
      beta = Math.min(beta, best)
    }
    if (beta <= alpha) break
  }

  return best
}

export function chooseComputerMove(fen, difficulty = 'Intermediate') {
  const game = new Chess(fen)
  const moves = game.moves({ verbose: true })
  if (moves.length === 0) return null

  const { depth, timeMs } = DIFFICULTY[difficulty] || DIFFICULTY.Intermediate
  const maximizing = game.turn() === 'w'
  let bestMoves = []
  const state = { nodes: 0, deadline: Date.now() + timeMs, enforceDeadline: false }

  moves.sort((a, b) => moveOrderScore(b) - moveOrderScore(a))
  for (let currentDepth = 1; currentDepth <= depth; currentDepth += 1) {
    state.enforceDeadline = currentDepth > 1
    let bestScore = maximizing ? -Infinity : Infinity
    let iterationBestMoves = []
    let completed = true

    for (const move of moves) {
      if (state.enforceDeadline && Date.now() >= state.deadline) {
        completed = false
        break
      }

      game.move({ from: move.from, to: move.to, promotion: move.promotion })
      const score = search(game, currentDepth - 1, -Infinity, Infinity, 1, state)
      game.undo()
      if (score === null) {
        completed = false
        break
      }

      const isBetter = maximizing ? score > bestScore : score < bestScore
      if (isBetter) {
        bestScore = score
        iterationBestMoves = [move]
      } else if (score === bestScore) {
        iterationBestMoves.push(move)
      }
    }

    if (!completed) break
    bestMoves = iterationBestMoves
  }

  const move = bestMoves[Math.floor(Math.random() * bestMoves.length)]
  if (!move) return null
  return { from: move.from, to: move.to, promotion: move.promotion || 'q' }
}
