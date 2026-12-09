import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import rateLimit from 'express-rate-limit'
import { createServer } from 'node:http'
import { Server } from 'socket.io'
import { Chess } from 'chess.js'

const app=express(); const httpServer=createServer(app)
app.use(helmet({crossOriginResourcePolicy:false}))
app.use(cors({origin:process.env.FRONTEND_URL||'http://localhost:5173'}))
app.use(express.json({limit:'100kb'}))
app.use(rateLimit({windowMs:60_000,max:120}))
app.get('/api/health',(_,res)=>res.json({status:'ok',service:'CHESS PRO MAX'}))
app.get('/api/puzzles',(_,res)=>res.json([{id:'p1',fen:'7k/5Q2/6K1/8/8/8/8/8/8 w - - 0 1',solution:['f7f8'],theme:['checkmate'],explanation:'The queen controls the escape square and the king supports the mating net.'}]))

const io=new Server(httpServer,{cors:{origin:process.env.FRONTEND_URL||'http://localhost:5173',methods:['GET','POST']}})
const rooms=new Map(); const queue=[]
io.on('connection',socket=>{
  socket.on('room:create',()=>{const room=`CPM-${Math.random().toString(36).slice(2,8).toUpperCase()}`; rooms.set(room,{game:new Chess(),players:[socket.id],owner:socket.id});socket.join(room);socket.emit('room:created',{room})})
  socket.on('room:join',room=>{const state=rooms.get(room);if(!state||state.players.length>=2)return socket.emit('room:error','Room unavailable');state.players.push(socket.id);socket.join(room);io.to(room).emit('room:ready',{room,fen:state.game.fen(),players:state.players.length})})
  socket.on('matchmaking:join',({timeControl='600'})=>{const waiting=queue.find(q=>q.timeControl===timeControl); if(waiting){queue.splice(queue.indexOf(waiting),1);const room=`LIVE-${Date.now()}`;rooms.set(room,{game:new Chess(),players:[waiting.socket.id,socket.id],timeControl});waiting.socket.join(room);socket.join(room);io.to(room).emit('room:ready',{room,fen:'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',players:2})}else queue.push({socket,timeControl})})
  socket.on('game:move',(payload)=>{const state=rooms.get(payload.room);if(!state||!state.players.includes(socket.id))return socket.emit('game:error','Unauthorized');if(state.game.turn()!==payload.color)return socket.emit('game:error','Not your turn');try{const move=state.game.move({from:payload.from,to:payload.to,promotion:payload.promotion||'q'});if(!move)return;io.to(payload.room).emit('game:moved',{fen:state.game.fen(),san:move.san,from:move.from,to:move.to,gameOver:state.game.isGameOver(),result:state.game.isCheckmate()?`${move.color==='w'?'White':'Black'} wins by checkmate`:state.game.isDraw()? 'Draw':''})}catch{socket.emit('game:error','Illegal move')}})
  socket.on('disconnect',()=>{for(let i=queue.length-1;i>=0;i--)if(queue[i].socket.id===socket.id)queue.splice(i,1);for(const [room,state]of rooms)if(state.players.includes(socket.id)){io.to(room).emit('game:disconnect','Opponent disconnected');state.players=state.players.filter(id=>id!==socket.id)}})
})

const port=process.env.PORT||3001
httpServer.listen(port,()=>console.log(`CHESS PRO MAX server listening on http://localhost:${port}`))
