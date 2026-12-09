import { chooseComputerMove } from './chess-engine.js'

self.addEventListener('message', ({ data }) => {
  const move = chooseComputerMove(data.fen, data.difficulty)

  self.postMessage({
    requestId: data.requestId,
    move
  })
})
