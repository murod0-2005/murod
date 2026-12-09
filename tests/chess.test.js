import test from 'node:test'
import assert from 'node:assert/strict'
import { Chess } from 'chess.js'
test('initial position is valid',()=>{const game=new Chess();assert.equal(game.moves().length,20)})
test('e4 is legal',()=>{const game=new Chess();assert.equal(game.move('e4').san,'e4')})
test('fools mate ends game',()=>{const g=new Chess();g.move('f3');g.move('e5');g.move('g4');g.move('Qh4#');assert.equal(g.isCheckmate(),true)})
