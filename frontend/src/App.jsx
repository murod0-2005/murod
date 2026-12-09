import { useEffect, useMemo, useRef, useState } from 'react'
import { Chess } from 'chess.js'
import { LayoutGroup, motion, AnimatePresence } from 'framer-motion'
import { getEvaluationScore, getGameStatus } from './game-display.js'
import {
  LayoutDashboard, Swords, Monitor, BrainCircuit, Target, Trophy, Compass,
  Medal, UserRound, Settings, Bell, Search, ChevronDown, RotateCcw,
  Flag, Handshake, Volume2, VolumeX, Maximize2, Share2, Download,
  ChevronLeft, ChevronRight, SkipBack, SkipForward, Zap, Crown, Shield,
  CircleHelp, Plus, Copy, Check, X, Clock3, Flame, Puzzle, Menu
} from 'lucide-react'

const DIFFICULTY_RATING = { Beginner: 800, Easy: 1150, Intermediate: 1500, Advanced: 1850, Expert: 2200 }
const NAV = [
  ['Home',LayoutDashboard],['Play Chess',Swords],['Play Online',Zap],['Play Computer',Monitor],
  ['Puzzles',Puzzle],['Daily Challenges',Target],['Analysis',BrainCircuit],['Opening Explorer',Compass],
  ['Tournaments',Trophy],['Leaderboard',Medal],['Profile',UserRound],['Settings',Settings]
]
function iconFor(name){ const item=NAV.find(n=>n[0]===name); return item?.[1] || LayoutDashboard }

export default function App(){
  const [page,setPage]=useState('Play Chess')
  const [game,setGame]=useState(()=>new Chess())
  const [selected,setSelected]=useState(null)
  const [orient,setOrient]=useState('w')
  const [mode,setMode]=useState('Computer')
  const [difficulty,setDifficulty]=useState('Intermediate')
  const [muted,setMuted]=useState(false)
  const [theme,setTheme]=useState('gold')
  const [modal,setModal]=useState(null)
  const [copied,setCopied]=useState(false)
  const [mobileNav,setMobileNav]=useState(false)
  const [time,setTime]=useState(10*60)
  const [aiThinking,setAiThinking]=useState(false)
  const [auto,setAuto]=useState(false)
  const [search,setSearch]=useState('')
  const [leaderboardPeriod,setLeaderboardPeriod]=useState('All time')
  const [joinedTournaments,setJoinedTournaments]=useState([])
  const [openingSearch,setOpeningSearch]=useState('')
  const [puzzleHint,setPuzzleHint]=useState(false)
  const engineWorker=useRef(null)
  const aiRequest=useRef(0)
  const gameRef=useRef(game)
  gameRef.current=game

  useEffect(()=>{ const saved=localStorage.getItem('cpm-theme'); if(saved)setTheme(saved)},[])
  useEffect(()=>{ localStorage.setItem('cpm-theme',theme)},[theme])
  useEffect(()=>{ if(page!=='Play Chess'||game.isGameOver()) return; const id=setInterval(()=>setTime(v=>Math.max(0,v-1)),1000); return()=>clearInterval(id)},[page,game])
  useEffect(()=>{
    const worker=new Worker(new URL('./chess-engine.worker.js',import.meta.url),{type:'module'})
    engineWorker.current=worker
    worker.onmessage=({data})=>{
      if(data.requestId!==aiRequest.current)return
      if(data.move){
        const next=new Chess()
        next.loadPgn(gameRef.current.pgn())
        next.move(data.move)
        setGame(next)
      }
      setAiThinking(false)
    }
    worker.onerror=event=>{
      console.error('Chess engine worker failed',event.message)
      setAiThinking(false)
    }
    return()=>{worker.terminate();engineWorker.current=null}
  },[])

  const board=useMemo(()=>{
    const raw=game.board()
    const rows=orient==='w'?raw:[...raw].reverse().map(row=>[...row].reverse())
    return rows.flat()
  },[game,orient])
  const cells=useMemo(()=>{
    const raw=[]
    for(let r=0;r<8;r++) for(let f=0;f<8;f++) raw.push(orient==='w'?String.fromCharCode(97+f)+(8-r):String.fromCharCode(104-f)+(r+1))
    return orient==='w'?raw:raw
  },[orient])
  const pieceIds=useMemo(()=>{
    const identities={}
    const files='abcdefgh'
    const openingBoard=new Chess().board()
    openingBoard.forEach((row,rank)=>row.forEach((piece,file)=>{
      if(piece){
        const square=`${files[file]}${8-rank}`
        identities[square]=`piece-${piece.color}-${piece.type}-${square}`
      }
    }))

    for(const move of game.history({verbose:true})){
      const identity=identities[move.from]||`piece-${move.color}-${move.piece}-${move.from}`
      if(move.flags.includes('e'))delete identities[`${move.to[0]}${move.from[1]}`]
      delete identities[move.from]
      delete identities[move.to]
      identities[move.to]=identity

      if(move.flags.includes('k')||move.flags.includes('q')){
        const rank=move.from[1]
        const rookFrom=move.flags.includes('k')?`h${rank}`:`a${rank}`
        const rookTo=move.flags.includes('k')?`f${rank}`:`d${rank}`
        identities[rookTo]=identities[rookFrom]
        delete identities[rookFrom]
      }
    }

    return identities
  },[game])

  const legalTargets=selected?game.moves({square:selected,verbose:true}).map(m=>m.to):[]
  const lastMove=game.history({verbose:true}).at(-1)

  function makeMove(square){
    if(game.isGameOver()||aiThinking) return
    if(selected){
      try{
        const next=new Chess(game.fen())
        const move=next.move({from:selected,to:square,promotion:'q'})
        if(move){
          setGame(next); setSelected(null)
          if(!next.isGameOver()&&mode==='Computer'){
            setAiThinking(true)
            const requestId=++aiRequest.current
            engineWorker.current?.postMessage({fen:next.fen(),difficulty,requestId})
          }
          return
        }
      }catch{}
    }
    const piece=game.get(square)
    if(piece&&piece.color===game.turn()) setSelected(square); else setSelected(null)
  }

  function reset(){ aiRequest.current+=1;setAiThinking(false);setGame(new Chess());setSelected(null);setTime(10*60);setModal(null) }
  function formatTime(s){return `${String(Math.floor(s/60)).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`}
  function exportPGN(){ const blob=new Blob([game.pgn()],{type:'application/x-chess-pgn'}); const a=document.createElement('a'); a.href=URL.createObjectURL(blob);a.download='chess-pro-max.pgn';a.click() }
  function copyFen(){ navigator.clipboard?.writeText(game.fen());setCopied(true);setTimeout(()=>setCopied(false),1200) }

  const moveHistory=game.history()
  const evalValue=getEvaluationScore(game)

  return <div className={`app theme-${theme}`}>
    <aside className={`sidebar ${mobileNav?'open':''}`}>
      <div className="brand" onClick={()=>setPage('Home')}><div className="brand-mark">♛</div><div><strong>CHESS</strong><span>PRO MAX</span></div></div>
      <nav>{NAV.map(([name,Icon])=>{const active=page===name; return <button key={name} className={active?'active':''} onClick={()=>{setPage(name);setMobileNav(false)}}><Icon size={18}/><span>{name}</span>{name==='Tournaments'&&<b className="nav-badge">3</b>}</button>})}</nav>
      <div className="sidebar-user" onClick={()=>setPage('Profile')}><div className="avatar">A</div><div><strong>Alex Morgan</strong><span>Rating 1842</span></div><ChevronRight size={16}/></div>
    </aside>

    <main>
      <header className="topbar">
        <button className="mobile-menu" onClick={()=>setMobileNav(v=>!v)}><Menu size={20}/></button>
        <div className="page-title"><span>GAME ROOM</span><h1>{page}</h1></div>
        <div className="top-actions"><label className="search"><Search size={16}/><input value={search} onChange={e=>setSearch(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'){const match=NAV.find(([name])=>name.toLowerCase().includes(search.toLowerCase()));if(match)setPage(match[0]);}}} placeholder="Search menu"/></label><button className="icon-btn" title="Notifications" onClick={()=>setModal('notifications')}><Bell size={18}/><i/></button><button className="profile-mini" onClick={()=>setPage('Profile')}>AM</button></div>
      </header>

      <div className="content">
        {page==='Play Chess'||page==='Play Online'||page==='Play Computer'?<GameView/>:
         page==='Analysis'?<AnalysisView/>:
         page==='Puzzles'||page==='Daily Challenges'?<PuzzlesView/>:
         page==='Opening Explorer'?<OpeningsView/>:
         page==='Tournaments'?<TournamentsView/>:
         page==='Leaderboard'?<LeaderboardView/>:
         page==='Profile'?<ProfileView/>:
         page==='Settings'?<SettingsView/>:<HomeView/>}
      </div>
    </main>

    <AnimatePresence>{modal&&<Modal onClose={()=>setModal(null)}>{modal==='difficulty'?<DifficultyModal/>:modal==='resign'?<ResignModal onConfirm={()=>{reset();setPage('Home')}} onCancel={()=>setModal(null)} />:modal==='draw'?<DrawModal onConfirm={()=>{setModal(null);setPage('Home')}} onCancel={()=>setModal(null)} />:modal==='profile'?<ProfileModal onClose={()=>setModal(null)} />:modal==='tournament'?<TournamentModal onClose={()=>setModal(null)} />:<NotificationsModal onClose={()=>setModal(null)} />}</Modal>}</AnimatePresence>
  </div>

  function GameView(){return <div className="game-layout">
    <section className="board-column">
      <div className="player-strip"><div className="avatar opponent">N</div><div><strong>{mode==='Computer'?'Chess AI':'Nova Knight'}</strong><span>{difficulty} · {mode==='Computer'?`AI ${DIFFICULTY_RATING[difficulty]}`:'1846'}</span></div><ClockCard time="09:42"/></div>
      <div className="board-wrap">
        <div className={`evaluation-bar ${theme}`}><div style={{height:`${game.turn()==='w'?52:48}%`}}/><span>{evalValue>0?'+':''}{evalValue.toFixed(1)}</span></div>
        <LayoutGroup id="chess-board-pieces">
          <div className="chess-board" onContextMenu={e=>e.preventDefault()}>
            {board.map((piece,i)=>{const square=cells[i];const r=Math.floor(i/8),f=i%8;const selectedNow=selected===square;const target=legalTargets.includes(square);const last=lastMove&&(lastMove.from===square||lastMove.to===square);return <button key={square} aria-label={square} className={`square ${(r+f)%2?'dark':'light'} ${selectedNow?'selected':''} ${last?'last':''}`} onClick={()=>makeMove(square)}>
              {piece&&<ChessPiece key={pieceIds[square]} piece={piece} layoutId={pieceIds[square]}/>}
              {target&&<span className={piece?'capture-ring':'move-dot'}/>}
              <small>{f===0?square.slice(1):''}{r===7?square[0]:''}</small>
            </button>})}
          </div>
        </LayoutGroup>
      </div>
      <div className="player-strip self"><div className="avatar">A</div><div><strong>Alex Morgan</strong><span>1842 · Rapid</span></div><ClockCard time={formatTime(time)} active/></div>
    </section>

    <aside className="game-panel">
      <div className="room-head"><div><span>RAPID · 10 MIN</span><strong>Premium Arena</strong></div><button onClick={()=>setModal('draw')}><Handshake size={18}/></button></div>
      <div className="tabs"><button className="active">Moves</button><button onClick={()=>setPage('Analysis')}>Analysis</button></div>
      <div className="move-list">{moveHistory.length?moveHistory.map((m,i)=><div key={i} className={i===moveHistory.length-1?'current':''}><b>{Math.floor(i/2)+1}{i%2===0?'.':'...'}</b><span>{m}</span></div>):<div className="empty-moves"><Swords size={28}/><p>Make the first move</p></div>}</div>
      <div className="game-status"><span className="live-dot"/> {getGameStatus(game,aiThinking)}</div>
      <div className="game-controls">
        <button title="New game" onClick={reset}><RotateCcw size={17}/></button>
        <button title="Flip board" onClick={()=>setOrient(v=>v==='w'?'b':'w')}><RotateCcw size={17}/></button>
        <button title="Copy FEN" onClick={copyFen}>{copied?<Check size={17}/>:<Copy size={17}/>}</button>
        <button title="Export PGN" onClick={exportPGN}><Download size={18}/></button>
        <button title="Resign" className="danger" onClick={()=>setModal('resign')}><Flag size={17}/></button>
      </div>
      <button className="challenge-btn" onClick={()=>setModal('difficulty')}><Plus size={16}/> Change opponent</button>
    </aside>
  </div>}

  function AnalysisView(){return <div className="feature-grid"><section className="analysis-main"><div className="analysis-bar"><b>{evalValue>0?'+':''}{evalValue.toFixed(1)}</b><div><span style={{width:`${(evalValue+5)*10}%`}}/></div></div><div className="position-card"><div className="mini-board">{[...Array(64)].map((_,i)=><i key={i} className={(Math.floor(i/8)+i%8)%2?'d':'l'}/>)}</div><div><span>POSITION EVALUATION</span><h2>{evalValue>0?'White has a slight edge':'Slight imbalance'}</h2><p>Depth 18 · 1,420k nodes · <b>Stockfish 17</b></p><div className="suggestion"><span>BEST MOVE</span><strong>c4</strong><em>+0.24</em></div></div></div><div className="eval-graph">{[12,18,16,23,20,28,26,34,31,38,35,42,40,48,44,52].map((h,i)=><i key={i} style={{height:h+'%'}}/>)}<div className="graph-line"/></div></section><aside className="analysis-side"><h3>Move analysis</h3>{['1. e4 Excellent','1... e5 Excellent','2. Nf3 Good','2... Nc6 Best','3. Bb5 Inaccuracy'].map((m,i)=><div key={m} className="move-row"><span>{i+1}</span><b>{m}</b><i className={i===4?'orange':''}/></div>)}</aside></div>}

  function PuzzlesView(){return <div className="page-feature"><div className="feature-head"><div><span>TACTICAL TRAINING</span><h2>Today’s Puzzle</h2></div><div className="streak"><Flame/> 7 day streak</div></div><div className="puzzle-layout"><div className="puzzle-board"><div className="chess-board small">{[...Array(64)].map((_,i)=><button key={i} className={`square ${(Math.floor(i/8)+i%8)%2?'dark':'light'}`}>{i===27&&<span className="piece white-piece">♘</span>}{i===36&&<span className="piece white-piece">♙</span>}{i===45&&<span className="piece black-piece">♚</span>}</button>)}</div></div><aside className="puzzle-info"><span>FIND THE BEST MOVE</span><h3>Win material</h3><p>White to move · Intermediate</p><div className="puzzle-meter"><span style={{width:'68%'}}/></div><b>68% success rate</b>{puzzleHint&&<div className="notification-item"><strong>Hint</strong><span>Look for a knight fork near the king.</span></div>}<button onClick={()=>setPuzzleHint(v=>!v)}>{puzzleHint?'Hide hint':'Get hint'}</button><button className="secondary" onClick={()=>setPage('Analysis')}>Analyze position</button></aside></div></div>}

  function OpeningsView(){const openings=['Italian Game','Ruy Lopez','Sicilian Defense','French Defense','Caro-Kann','Queen’s Gambit','King’s Indian','London System'];const filtered=openings.filter(n=>n.toLowerCase().includes(openingSearch.toLowerCase()));return <div className="page-feature"><div className="feature-head"><div><span>OPENING DATABASE</span><h2>Opening Explorer</h2></div><label className="search wide"><Search size={16}/><input value={openingSearch} onChange={e=>setOpeningSearch(e.target.value)} placeholder="Search opening or ECO code"/></label></div><div className="opening-grid">{filtered.map(n=>{const i=openings.indexOf(n);return <button key={n} onClick={()=>{setPage('Analysis');setSearch(n)}}><div className="eco">ECO {['C50','C60','B20','C00','B10','D30','E60','D02'][i]}</div><strong>{n}</strong><span>Opening variation available</span></button>})}{filtered.length===0&&<div className="notification-item"><strong>No opening found</strong><span>Try another opening name or ECO code.</span></div>}</div></div>}

  function TournamentsView(){const tournaments=[['Royal Blitz','SWISS · 64 players','Blitz 3+2'],['Golden Knights','ARENA · 128 players','Rapid 10+0'],['Sunday Masters','ROUND ROBIN · 12 players','Classic 30+0']];return <div className="page-feature"><div className="feature-head"><div><span>COMPETITIVE EVENTS</span><h2>Live tournaments</h2></div><button className="gold-btn" onClick={()=>setModal('tournament')}><Plus size={16}/> Create tournament</button></div><div className="tournament-list">{tournaments.map(t=><div key={t[0]}><div className="trophy"><Trophy/></div><div><span>{t[1]}</span><h3>{t[0]}</h3><p>{t[2]}</p></div><button onClick={()=>setJoinedTournaments(v=>v.includes(t[0])?v.filter(n=>n!==t[0]):[...v,t[0]])}>{joinedTournaments.includes(t[0])?'JOINED':'JOIN'}</button></div>)}</div></div>}

  function LeaderboardView(){const users=[['1','Magnus Arena','2847','NOR'],['2','Violet Queen','2812','FRA'],['3','Grandmaster K','2794','UZB'],['4','Midnight Fox','2766','ESP'],['5','Alex Morgan','1842','GBR']];return <div className="page-feature"><div className="feature-head"><div><span>GLOBAL RANKINGS</span><h2>Leaderboard</h2></div><div className="segmented">{['All time','Monthly','Weekly'].map(period=><button key={period} className={leaderboardPeriod===period?'active':''} onClick={()=>setLeaderboardPeriod(period)}>{period}</button>)}</div></div><div className="leader-table"><div className="table-head"><span>Rank</span><span>Player</span><span>Country</span><span>{leaderboardPeriod==='All time'?'Rating':leaderboardPeriod+' rating'}</span></div>{users.map(u=><div key={u[1]} className="table-row"><b>{u[0]}</b><span><i>{u[1][0]}</i>{u[1]}</span><span>{u[3]}</span><strong>{u[2]}</strong></div>)}</div></div>}

  function ProfileView(){return <div className="profile-layout"><section className="profile-hero"><div className="profile-avatar">AM<span>PRO</span></div><div><span>PLAYER PROFILE</span><h2>Alex Morgan</h2><p>United Kingdom · Member since 2024</p></div><button onClick={()=>setModal('profile')}><Settings size={16}/> Edit profile</button></section><div className="profile-stats"><div><span>RATING</span><strong>1842</strong><em>+28 this month</em></div><div><span>GAMES</span><strong>342</strong><em>71% activity</em></div><div><span>WIN RATE</span><strong>63%</strong><em>215 victories</em></div><div><span>PUZZLE RATING</span><strong>1928</strong><em>Top 12%</em></div></div><section className="achievements"><h3>Achievements</h3><div>{[['♛','First Victory','Unlocked'],['⚔','10 Wins','Unlocked'],['♞','Puzzle Master','82%'],['🏆','Tournament Champion','Locked']].map(a=><div key={a[0]}><i>{a[0]}</i><strong>{a[1]}</strong><span>{a[2]}</span></div>)}</div></section></div>}

  function SettingsView(){return <div className="settings-layout"><section><h2>Appearance</h2><div className="setting-row"><div><strong>Board theme</strong><span>Choose a visual style</span></div><div className="theme-options">{['gold','midnight','emerald','ocean'].map(t=><button key={t} className={theme===t?'active '+t:t} onClick={()=>setTheme(t)}><i/></button>)}</div></div><div className="setting-row"><div><strong>Board mode</strong><span>Perspective appearance</span></div><button className="toggle active" onClick={()=>setOrient(v=>v==='w'?'b':'w')}><i/></button></div></section><section><h2>Sound & effects</h2><div className="setting-row"><div><strong>Game sounds</strong><span>Moves, captures and notifications</span></div><button className="toggle active" onClick={()=>setMuted(v=>!v)}><i/></button></div><div className="setting-row"><div><strong>Master volume</strong><span>{muted?'Muted':'75%'}</span></div><input type="range" defaultValue="75"/></div></section></div>}

  function HomeView(){return <div className="home-layout"><section className="hero-card"><div><span>PREMIUM CHESS EXPERIENCE</span><h2>Your next great move<br/>starts here.</h2><p>Play, train and compete in one elegant arena.</p><button className="gold-btn" onClick={()=>setPage('Play Chess')}>Play now <ChevronRight size={17}/></button></div><div className="hero-board">{[...Array(64)].map((_,i)=><i key={i} className={(Math.floor(i/8)+i%8)%2?'d':'l'}/>)}<b>♛</b></div></section><div className="quick-grid">{[['Rapid 10','3 open rooms','Play',Swords],['Daily puzzle','Solve in 01:24','Start',Puzzle],['Leaderboard','Top 100 players','View',Medal],['Analysis','Review a position','Open',BrainCircuit]].map(([t,s,b,Icon])=><button key={t} onClick={()=>setPage(t==='Rapid 10'?'Play Chess':t==='Daily puzzle'?'Puzzles':t==='Leaderboard'?'Leaderboard':'Analysis')}><Icon/><div><strong>{t}</strong><span>{s}</span></div><ChevronRight/></button>)}</div></div>}

  function DifficultyModal(){return <><div className="modal-head"><div><span>NEW OPPONENT</span><h2>Choose difficulty</h2></div><button onClick={()=>setModal(null)}><X/></button></div><div className="difficulty-list">{[['Beginner','600–1000'],['Easy','1000–1300'],['Intermediate','1300–1700'],['Advanced','1700–2000'],['Expert','2000+']].map(d=><button key={d[0]} className={difficulty===d[0]?'active':''} onClick={()=>setDifficulty(d[0])}><div className="diff-icon"><i/><i/><i/><i/><i/><i/></div><div><strong>{d[0]}</strong><span>{d[1]}</span></div>{difficulty===d[0]&&<Check size={18}/>}</button>)}</div><button className="modal-primary" onClick={()=>{reset();setMode('Computer');setModal(null)}}>Start game</button></>}
}

function ChessPiece({piece,layoutId}){
  const white=piece.color==='w'
  const fill=white?'#f4e7c7':'#292d32'
  const edge=white?'#73592f':'#c6a85f'
  const accent=white?'#d8bd7d':'#444a50'
  return <motion.span
    className={`piece ${white?'white-piece':'black-piece'}`}
    layoutId={layoutId}
    initial={false}
    transition={{type:'spring',stiffness:480,damping:34}}
  >
    <svg className="piece-graphic" viewBox="0 0 64 64" aria-hidden="true">
      <g fill={fill} stroke={edge} strokeWidth="2.3" strokeLinejoin="round" strokeLinecap="round">
        {piece.type==='p'&&<>
          <circle cx="32" cy="15" r="7"/>
          <path d="M25 25c-1 7-5 12-10 17v5h34v-5c-5-5-9-10-10-17z"/>
          <path d="M15 47h34l5 8H10z"/>
          <path d="M21 43h22" fill="none" stroke={accent}/>
        </>}
        {piece.type==='r'&&<>
          <path d="M15 9h9v8h6V9h8v8h6V9h7v16H15z"/>
          <path d="M20 25h24l-3 20H23z"/>
          <path d="M17 45h30l5 10H12z"/>
          <path d="M22 30h20M21 49h22" fill="none" stroke={accent}/>
        </>}
        {piece.type==='n'&&<>
          <path d="M14 54h39l-3-7h-5l-1-10c-1-8-5-14-12-20l2-8c-9 1-17 5-22 12-4 6-4 13 0 19l5 6z"/>
          <path d="M18 45c7-4 14-5 24-4M22 29c4-3 8-5 13-6" fill="none" stroke={accent}/>
          <circle cx="29" cy="23" r="2" fill={edge} stroke="none"/>
        </>}
        {piece.type==='b'&&<>
          <path d="M32 8 42 21c3 4 2 9-2 12l-2 3c1 4 5 7 9 10v3H17v-3c4-3 8-6 9-10l-2-3c-4-3-5-8-2-12z"/>
          <path d="m27 19 10 13M15 49h34l5 7H10z"/>
          <path d="M22 43h20" fill="none" stroke={accent}/>
        </>}
        {piece.type==='q'&&<>
          <circle cx="13" cy="14" r="4"/><circle cx="26" cy="9" r="4"/>
          <circle cx="38" cy="9" r="4"/><circle cx="51" cy="14" r="4"/>
          <path d="m13 19 6 25h26l6-25-13 12-6-18-6 18z"/>
          <path d="M18 44h28l6 11H12z"/>
          <path d="M21 49h22" fill="none" stroke={accent}/>
        </>}
        {piece.type==='k'&&<>
          <path d="M28 7h8v8h8v7h-8v6c1 5 4 9 9 13H19c5-4 8-8 9-13v-6h-8v-7h8z"/>
          <path d="M18 41h28l6 6H12zM15 48h34l5 7H10z"/>
          <path d="M23 45h18" fill="none" stroke={accent}/>
        </>}
      </g>
    </svg>
  </motion.span>
}

function ClockCard({time,active=false}){return <div className={active?'clock active':'clock'}><Clock3 size={14}/>{time}</div>}
function Modal({children,onClose}){return <motion.div className="modal-backdrop" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} onMouseDown={e=>e.target===e.currentTarget&&onClose()}><motion.div className="modal" initial={{scale:.94,y:15}} animate={{scale:1,y:0}} exit={{scale:.96,y:10}}>{children}</motion.div></motion.div>}
function ResignModal({onConfirm,onCancel}){return <div className="resign-modal"><div className="modal-head"><div><span>CONFIRM ACTION</span><h2>Resign from game?</h2></div></div><p>This will end the current game.</p><div className="modal-actions"><button className="modal-primary" onClick={onConfirm}>Yes, resign</button><button onClick={onCancel}>Go back</button></div></div>}
function DrawModal({onConfirm,onCancel}){return <div className="draw-modal"><div className="modal-head"><div><span>CONFIRM ACTION</span><h2>Offer draw?</h2></div></div><p>Request a draw from the opponent.</p><div className="modal-actions"><button className="modal-primary" onClick={onConfirm}>Send offer</button><button onClick={onCancel}>Go back</button></div></div>}
function NotificationsModal({onClose}){return <div><div className="modal-head"><div><span>ACTIVITY</span><h2>Notifications</h2></div><button onClick={onClose}><X/></button></div><div className="notification-list"><div className="notification-item"><strong>Daily puzzle available</strong><span>One tactical position is ready to solve.</span></div><div className="notification-item"><strong>Profile progress</strong><span>Your rapid rating increased by 28 points.</span></div></div></div>}
function ProfileModal({onClose}){const [name,setName]=useState(localStorage.getItem('cpm-name')||'Alex Morgan');return <div><div className="modal-head"><div><span>PROFILE</span><h2>Edit profile</h2></div><button onClick={onClose}><X/></button></div><label className="search" style={{width:'100%',marginBottom:12}}><UserRound size={16}/><input value={name} onChange={e=>setName(e.target.value)} placeholder="Display name"/></label><button className="modal-primary" style={{width:'100%'}} onClick={()=>{localStorage.setItem('cpm-name',name);onClose()}}>Save profile</button></div>}
function TournamentModal({onClose}){const [title,setTitle]=useState('My Blitz Arena');return <div><div className="modal-head"><div><span>NEW EVENT</span><h2>Create tournament</h2></div><button onClick={onClose}><X/></button></div><label className="search" style={{width:'100%',marginBottom:12}}><Trophy size={16}/><input value={title} onChange={e=>setTitle(e.target.value)} placeholder="Tournament name"/></label><button className="modal-primary" style={{width:'100%'}} onClick={onClose}>Create event</button></div>}
