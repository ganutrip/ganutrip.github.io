/* ============================================================
   MINI GAMES — Trip Tracker
   Kategori Word Search dipilih secara rawak setiap kali mula.
   ============================================================ */

const GAME_KEY = "triptracker_game_open";

function toggleGameSection(){
  const c = document.getElementById("gameContent");
  const t = document.getElementById("gameToggle");
  const l = document.getElementById("gameToggleLabel");
  if(!c || !t) return;
  const isOpen = c.classList.contains("open");
  if(isOpen){
    c.classList.remove("open"); t.classList.remove("open");
    l.textContent = "Buka"; localStorage.setItem(GAME_KEY,"0");
  }else{
    c.classList.add("open"); t.classList.add("open");
    l.textContent = "Tutup"; localStorage.setItem(GAME_KEY,"1");
    if(sudokuPuzzle.length===0) mulaSudoku();
    if(memoryCards.length===0) mulaMemory();
    if(wordGrid.length===0) mulaWord();
  }
}

function applyGameState(){
  if(localStorage.getItem(GAME_KEY)==="1"){
    const c = document.getElementById("gameContent");
    const t = document.getElementById("gameToggle");
    const l = document.getElementById("gameToggleLabel");
    if(c) c.classList.add("open");
    if(t) t.classList.add("open");
    if(l) l.textContent = "Tutup";
  }
}

/* ===== SUDOKU ===== */
let sudokuPuzzle=[], sudokuSolution=[], sudokuSelected=null, sudokuTimer=null, sudokuStart=0;
let sudokuBest = JSON.parse(localStorage.getItem("sudoku_best")||"{}");

function mulaSudoku(){
  const lvl = document.getElementById("sudokuLevel").value;
  const {puzzle, solution} = generateSudoku(lvl);
  sudokuPuzzle = puzzle.map(r=>[...r]);
  sudokuSolution = solution;
  sudokuSelected = null;
  renderSudoku();
  clearInterval(sudokuTimer);
  sudokuStart = Date.now();
  sudokuTimer = setInterval(()=>{
    document.getElementById("sudokuTime").textContent = formatTime(Math.floor((Date.now()-sudokuStart)/1000));
  },1000);
  const best = sudokuBest[lvl];
  document.getElementById("sudokuBest").textContent = best ? formatTime(best) : "-";
}

function generateSudoku(lvl){
  const full = Array.from({length:9},()=>Array(9).fill(0));
  function solve(){
    for(let r=0;r<9;r++)for(let c=0;c<9;c++){
      if(full[r][c]===0){
        const nums=[1,2,3,4,5,6,7,8,9].sort(()=>Math.random()-0.5);
        for(const n of nums){if(valid(full,r,c,n)){full[r][c]=n;if(solve())return true;full[r][c]=0;}}
        return false;
      }
    }
    return true;
  }
  function valid(g,r,c,n){
    for(let i=0;i<9;i++){if(g[r][i]===n||g[i][c]===n)return false;}
    const br=Math.floor(r/3)*3, bc=Math.floor(c/3)*3;
    for(let i=0;i<3;i++)for(let j=0;j<3;j++){if(g[br+i][bc+j]===n)return false;}
    return true;
  }
  solve();
  const solution = full.map(r=>[...r]);
  const puzzle = full.map(r=>[...r]);
  const holes = {easy:40,medium:50,hard:58}[lvl]||40;
  let removed=0;
  while(removed<holes){
    const r=Math.floor(Math.random()*9), c=Math.floor(Math.random()*9);
    if(puzzle[r][c]!==0){puzzle[r][c]=0;removed++;}
  }
  return {puzzle,solution};
}

function renderSudoku(){
  const board = document.getElementById("sudokuBoard");
  if(!board) return;
  board.innerHTML = "";
  for(let r=0;r<9;r++)for(let c=0;c<9;c++){
    const cell = document.createElement("div");
    cell.className = "sudoku-cell" + (sudokuPuzzle[r][c]!==0?" fixed":"");
    cell.textContent = sudokuPuzzle[r][c]||"";
    if(sudokuSelected && sudokuSelected.r===r && sudokuSelected.c===c) cell.classList.add("selected");
    cell.onclick = ()=>{
      if(sudokuPuzzle[r][c]!==0) return;
      sudokuSelected = {r,c};
      renderSudoku();
    };
    board.appendChild(cell);
  }
  const numpad = document.getElementById("sudokuNumpad");
  if(!numpad) return;
  numpad.innerHTML = "";
  for(let n=1;n<=9;n++){
    const b = document.createElement("button");
    b.className = "sudoku-num";
    b.textContent = n;
    b.onclick = ()=>isiSudoku(n);
    numpad.appendChild(b);
  }
}

function isiSudoku(n){
  if(!sudokuSelected) return;
  const {r,c} = sudokuSelected;
  if(sudokuPuzzle[r][c]!==0) return;
  sudokuPuzzle[r][c] = n;
  renderSudoku();
  if(n!==sudokuSolution[r][c]){
    const cells = document.querySelectorAll(".sudoku-cell");
    cells[r*9+c].classList.add("error");
    setTimeout(()=>{cells[r*9+c].classList.remove("error");},500);
  }else checkSudokuSelesai();
}

function padamPilihan(){
  if(!sudokuSelected) return;
  const {r,c} = sudokuSelected;
  if(sudokuPuzzle[r][c]!==0){sudokuPuzzle[r][c]=0;renderSudoku();}
}

function checkSudokuSelesai(){
  for(let r=0;r<9;r++)for(let c=0;c<9;c++){if(sudokuPuzzle[r][c]!==sudokuSolution[r][c])return;}
  clearInterval(sudokuTimer);
  const s = Math.floor((Date.now()-sudokuStart)/1000);
  const lvl = document.getElementById("sudokuLevel").value;
  if(!sudokuBest[lvl] || s<sudokuBest[lvl]){
    sudokuBest[lvl] = s;
    localStorage.setItem("sudoku_best", JSON.stringify(sudokuBest));
    document.getElementById("sudokuBest").textContent = formatTime(s);
  }
  if(typeof toast === "function") toast("🎉 Sudoku done! Time: "+formatTime(s));
}

/* ===== MEMORY ===== */
const memoryEmojis = ["🐠","🐟","🐡","🦈","🐬","🐢","🦐","🐙","🦀","🐳","🦑","🐋","🌊","🏖️","🌴"];
let memoryCards=[], memoryFlipped=[], memoryMatched=0, memoryMoves=0, memoryTimer=null, memoryStart=0, memoryLock=false;
let memoryBest=null, memoryBestKey="memory_best_5", memoryPairs=10;

function mulaMemory(){
  const lvl = +(document.getElementById("memoryLevel").value||5);
  memoryPairs = {4:8,5:10,6:15}[lvl]||10;
  const picked = memoryEmojis.slice(0,memoryPairs);
  memoryCards = [...picked,...picked].sort(()=>Math.random()-0.5).map(e=>({emoji:e,flipped:false,matched:false}));
  memoryFlipped=[]; memoryMatched=0; memoryMoves=0; memoryLock=false;
  document.getElementById("memoryMoves").textContent = "0";
  const cols = lvl===6?5:4;
  document.getElementById("memoryBoard").style.gridTemplateColumns = `repeat(${cols},1fr)`;
  renderMemory();
  clearInterval(memoryTimer);
  memoryStart = Date.now();
  memoryTimer = setInterval(()=>{
    document.getElementById("memoryTime").textContent = formatTime(Math.floor((Date.now()-memoryStart)/1000));
  },1000);
  memoryBestKey = "memory_best_"+lvl;
  memoryBest = JSON.parse(localStorage.getItem(memoryBestKey)||"null");
  document.getElementById("memoryBest").textContent = memoryBest ? (formatTime(memoryBest.time)+" / "+memoryBest.moves) : "-";
}

function renderMemory(){
  const board = document.getElementById("memoryBoard");
  if(!board) return;
  board.innerHTML = "";
  memoryCards.forEach((c,i)=>{
    const card = document.createElement("div");
    card.className = "memory-card" + (c.flipped?" flipped":"") + (c.matched?" matched":"");
    card.textContent = (c.flipped||c.matched) ? c.emoji : "";
    card.onclick = ()=>flipMemory(i);
    board.appendChild(card);
  });
}

function flipMemory(i){
  if(memoryLock) return;
  const c = memoryCards[i];
  if(c.flipped||c.matched) return;
  c.flipped = true;
  memoryFlipped.push(i);
  memoryMoves++;
  document.getElementById("memoryMoves").textContent = memoryMoves;
  renderMemory();
  if(memoryFlipped.length===2){
    memoryLock = true;
    const [a,b] = memoryFlipped;
    if(memoryCards[a].emoji===memoryCards[b].emoji){
      memoryCards[a].matched = true;
      memoryCards[b].matched = true;
      memoryMatched++;
      memoryFlipped = [];
      memoryLock = false;
      renderMemory();
      if(memoryMatched===memoryPairs){
        clearInterval(memoryTimer);
        const t = Math.floor((Date.now()-memoryStart)/1000);
        if(!memoryBest || t<memoryBest.time){
          memoryBest = {time:t,moves:memoryMoves};
          localStorage.setItem(memoryBestKey, JSON.stringify(memoryBest));
          document.getElementById("memoryBest").textContent = formatTime(t)+" / "+memoryMoves;
        }
        if(typeof toast === "function") toast("🎉 Memory done! "+formatTime(t)+" · "+memoryMoves);
      }
    }else{
      setTimeout(()=>{
        memoryCards[a].flipped = false;
        memoryCards[b].flipped = false;
        memoryFlipped = [];
        memoryLock = false;
        renderMemory();
      },800);
    }
  }
}

/* ===== WORD SEARCH — KATEGORI RAWAK ===== */
const WORD_CATEGORIES = {
  "Sea & Beach": ["IKAN","SHARK","KARANG","PASIR","LAUT","PULAU","SNORKEL","OMBAK","KAPAL","DUYUNG","KETAM","UDANG","SOTONG","PENYU","REDANG","TIOMAN","PERAHU","SELAM","TERUMBU","PANTAL"],
  "Animals": ["KUCING","ANJING","HARIMAU","GAJAH","ZIRAF","SINGA","MONYET","BURUNG","ULAR","KATAK","KELINCI","LEMBU","KAMBING","AYAM","ITIK","RUSA","BERUANG","BADAK","KANGAROO","BUAYA"],
  "Sports": ["BOLA","BADMINTON","TENIS","RAGBI","HOKI","RENANG","LARI","LONCAT","BOXING","GOLF","BASKET","VOLLEY","KRIKET","SILAT","MEMANAH","BERBASIKAL","SKI","SURFING","MEMANJAT","GIMNASTIK"],
  "Cars": ["PROTON","PERODUA","TOYOTA","HONDA","NISSAN","MAZDA","BMW","AUDI","MERCEDES","FERRARI","LAMBORGHINI","TESLA","FORD","HYUNDAI","KIA","SUZUKI","MITSUBISHI","VOLVO","PORSCHE","JAGUAR"],
  "Places": ["MALAYSIA","REDANG","TIOMAN","LANGKAWI","PENANG","MELAKA","JOHOR","SABAH","SARAWAK","IPOH","KUANTAN","GENTING","CAMERON","PERHENTIAN","SIPADAN","MABUL","KAPAS","BORNEO","KUALA","TERENGGANU"]
};

let wordGrid=[], wordList=[], wordFound=[], wordSelected=[], wordTimer=null, wordStart=0;
let currentWordCategory = "Sea & Beach";

function mulaWord(){
  const size = +(document.getElementById("wordLevel").value||10);
  const keys = Object.keys(WORD_CATEGORIES);
  currentWordCategory = keys[Math.floor(Math.random()*keys.length)];
  const bank = WORD_CATEGORIES[currentWordCategory];
  const wordCount = {8:5,10:7,12:9}[size]||6;
  const words = [...bank].sort(()=>Math.random()-0.5).slice(0,wordCount);
  wordGrid = Array.from({length:size},()=>Array(size).fill(""));
  wordFound = []; wordSelected = [];
  const placedWords = [];
  const dirs = [[0,1],[1,0],[1,1],[0,-1],[-1,0],[-1,-1],[1,-1],[-1,1]];
  words.forEach(w=>{
    let placed=false, tries=0;
    while(!placed && tries<100){
      const dir = dirs[Math.floor(Math.random()*dirs.length)];
      const r = Math.floor(Math.random()*size), c = Math.floor(Math.random()*size);
      const endR = r+dir[0]*(w.length-1), endC = c+dir[1]*(w.length-1);
      if(endR<0||endR>=size||endC<0||endC>=size){tries++;continue;}
      let ok = true;
      for(let i=0;i<w.length;i++){
        const rr = r+dir[0]*i, cc = c+dir[1]*i;
        if(wordGrid[rr][cc] && wordGrid[rr][cc]!==w[i]){ok=false;break;}
      }
      if(ok){
        for(let i=0;i<w.length;i++) wordGrid[r+dir[0]*i][c+dir[1]*i] = w[i];
        placedWords.push({word:w,r,c,dr:dir[0],dc:dir[1]});
        placed = true;
      }
      tries++;
    }
  });
  const alpha = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  for(let r=0;r<size;r++)for(let c=0;c<size;c++){
    if(!wordGrid[r][c]) wordGrid[r][c] = alpha[Math.floor(Math.random()*26)];
  }
  wordList = placedWords;
  document.getElementById("wordTotal").textContent = words.length;
  document.getElementById("wordFound").textContent = "0";
  const catEl = document.getElementById("wordCategoryLabel");
  if(catEl) catEl.textContent = currentWordCategory;
  const listEl = document.getElementById("wordList");
  listEl.innerHTML = "";
  words.forEach(w=>{listEl.innerHTML += `<span class="word-item" data-word="${w}">${w}</span>`;});
  renderWord(size);
  clearInterval(wordTimer);
  wordStart = Date.now();
  wordTimer = setInterval(()=>{
    document.getElementById("wordTime").textContent = formatTime(Math.floor((Date.now()-wordStart)/1000));
  },1000);
}

function renderWord(size){
  const grid = document.getElementById("wordGrid");
  if(!grid) return;
  grid.style.gridTemplateColumns = `repeat(${size},1fr)`;
  grid.innerHTML = "";
  for(let r=0;r<size;r++)for(let c=0;c<size;c++){
    const cell = document.createElement("div");
    cell.className = "word-cell";
    cell.textContent = wordGrid[r][c];
    const isFound = wordFound.some(w=>{
      for(let i=0;i<w.word.length;i++){if(w.r+w.dr*i===r && w.c+w.dc*i===c) return true;}
      return false;
    });
    if(isFound) cell.classList.add("found");
    if(wordSelected.some(s=>s.r===r&&s.c===c)) cell.classList.add("selected");
    cell.onclick = ()=>pilihWord(r,c);
    grid.appendChild(cell);
  }
}

function pilihWord(r,c){
  if(wordSelected.length===0) wordSelected=[{r,c}];
  else if(wordSelected.length===1){
    const start = wordSelected[0];
    const dr = r-start.r, dc = c-start.c;
    const len = Math.max(Math.abs(dr),Math.abs(dc))+1;
    const sR = Math.sign(dr), sC = Math.sign(dc);
    const cells = [];
    for(let i=0;i<len;i++) cells.push({r:start.r+sR*i,c:start.c+sC*i});
    const text = cells.map(x=>wordGrid[x.r]?.[x.c]||"").join("");
    const rev = [...text].reverse().join("");
    const match = wordList.find(w=>!wordFound.includes(w)&&(w.word===text||w.word===rev));
    if(match){
      wordFound.push(match);
      document.getElementById("wordFound").textContent = wordFound.length;
      document.querySelectorAll(".word-item").forEach(el=>{
        if(el.dataset.word===match.word) el.classList.add("found");
      });
      if(wordFound.length===wordList.length){
        clearInterval(wordTimer);
        if(typeof toast === "function") toast("🎉 Word Search done! "+formatTime(Math.floor((Date.now()-wordStart)/1000)));
      }
    }
    wordSelected = [];
  }
  renderWord(wordGrid.length);
}

/* ===== TAB GAME ===== */
function tukarGame(g){
  document.querySelectorAll(".game-tab").forEach(t=>t.classList.toggle("active",t.dataset.game===g));
  const map = {sudoku:"gameSudoku", memory:"gameMemory", word:"gameWord"};
  Object.keys(map).forEach(k=>{
    const el = document.getElementById(map[k]);
    if(el) el.style.display = (k===g) ? "block" : "none";
  });
  if(g==="sudoku" && sudokuPuzzle.length===0) mulaSudoku();
  if(g==="memory" && memoryCards.length===0) mulaMemory();
  if(g==="word" && wordGrid.length===0) mulaWord();
}

/* ===== INIT ===== */
function initGames(){
  applyGameState();
  mulaSudoku();
  mulaMemory();
  mulaWord();
}

function formatTime(s){
  const m=Math.floor(s/60),sec=s%60;
  return String(m).padStart(2,"0")+":"+String(sec).padStart(2,"0");
}
