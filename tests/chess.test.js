import test from 'node:test'
import assert from 'node:assert/strict'
import { Chess } from 'chess.js'
import { chooseComputerMove } from '../frontend/src/chess-engine.js'
import { getEvaluationScore, getGameStatus } from '../frontend/src/game-display.js'
test('initial position is valid',()=>{const game=new Chess();assert.equal(game.moves().length,20)})
test('e4 is legal',()=>{const game=new Chess();assert.equal(game.move('e4').san,'e4')})
test('fools mate ends game',()=>{const g=new Chess();g.move('f3');g.move('e5');g.move('g4');g.move('Qh4#');assert.equal(g.isCheckmate(),true)})
test('computer finds mate in one',()=>{
  const game=new Chess('7k/6pp/5KQ1/8/8/8/8/8 w - - 0 1')
  const move=chooseComputerMove(game.fen(),'Advanced')
  assert.ok(move)
  game.move(move)
  assert.equal(game.isCheckmate(),true)
})
test('computer move is legal and does not mutate the input position',()=>{
  const game=new Chess()
  game.move('e4')
  const startingFen=game.fen()
  const move=chooseComputerMove(startingFen,'Intermediate')
  assert.ok(move)
  const validationGame=new Chess(startingFen)
  assert.ok(validationGame.move(move))
  assert.equal(game.fen(),startingFen)
})
test('computer has no move after checkmate',()=>{
  const game=new Chess()
  game.move('f3')
  game.move('e5')
  game.move('g4')
  game.move('Qh4#')
  assert.equal(chooseComputerMove(game.fen()),null)
})
test('checkmate display reports the winner and signed evaluation',()=>{
  const game=new Chess('rnbqkbnr/pp1p1Q1p/8/2p1p1pp/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 0 1')
  assert.equal(getGameStatus(game),'White wins by checkmate')
  assert.equal(getEvaluationScore(game),5)
})
