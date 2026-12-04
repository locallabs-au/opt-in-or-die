export const CELL = 4;
const INNER_MAZE = [
  '#############',
  '#.....#.....#',
  '#.##..#.##..#',
  '#...#...#...#',
  '##..###..#..#',
  '#...#.......#',
  '#.##..##..#.#',
  '#.....#...#.#',
  '#.##..#..##.#',
  '#...#.......#',
  '#.#...###.#.#',
  '#...........#',
  '#############'
];
const openDoors = INNER_MAZE.map((row,z)=>{const cells=row.split('');if(z===3)cells[0]='.';if(z===9)cells[cells.length-1]='.';return cells;});
// Small randomized breaches make the same authored backbone feel different each run.
const breaches=[];
for(let z=1;z<openDoors.length-1;z++)for(let x=1;x<openDoors[z].length-1;x++)if(openDoors[z][x]==='#'){
  const horizontal=openDoors[z][x-1]==='.'&&openDoors[z][x+1]==='.';
  const vertical=openDoors[z-1][x]==='.'&&openDoors[z+1][x]==='.';
  if((horizontal||vertical)&&Math.random()<.34)breaches.push([x,z]);
}
for(const [x,z] of breaches.sort(()=>Math.random()-.5).slice(0,9))openDoors[z][x]='.';
const CORE_MAZE = [
  '#'.repeat(17),
  '#...............#',
  ...openDoors.map(row=>'#.'+row.join('')+'.#'),
  '#...............#',
  '#'.repeat(17)
];
const SIZE=CORE_MAZE.length+4,maze=Array.from({length:SIZE},()=>Array(SIZE).fill('#'));
for(let z=0;z<CORE_MAZE.length;z++)for(let x=0;x<CORE_MAZE[z].length;x++)maze[z+2][x+2]=CORE_MAZE[z][x];
// A service loop extends the route; four gates connect it to the original maze.
for(let i=1;i<SIZE-1;i++){maze[1][i]='.';maze[SIZE-2][i]='.';maze[i][1]='.';maze[i][SIZE-2]='.';}
for(const [x,z] of [[8,0],[8,16],[0,8],[16,8]])maze[z+2][x+2]='.';
const extraGates=[];for(const n of [3,6,10,13])extraGates.push([n,0],[n,16],[0,n],[16,n]);
for(const [x,z] of extraGates.sort(()=>Math.random()-.5).slice(0,4))maze[z+2][x+2]='.';
export const MAZE=maze.map(row=>row.join(''));
export const WORLD = MAZE.length * CELL;
const OFFSET=2,shiftCell=cell=>cell.map(v=>v+OFFSET),shiftItems=items=>items.map(item=>({...item,cell:shiftCell(item.cell)}));
export const PLAYER_START = shiftCell([3,3]);
export const EXIT = shiftCell([13,13]);
export const COMMUTE_STOPS = [
  {id:'clockout',cell:[3,3],label:'OFFICE / CLOCK OUT'},
  {id:'transit',cell:[3,7],label:'TRANSIT / TICKET GATE'},
  {id:'paypath',cell:[13,11],label:'PAYPATH™ / PAYROLL'},
  {id:'home',cell:[13,13],label:'HOME GATE'}
].map(stop=>({...stop,cell:shiftCell(stop.cell)}));
export const SHOP_ITEMS = [
  {id:'milk',name:'MILK',cell:[9,9]},
  {id:'noodles',name:'INSTANT NOODLES',cell:[13,9]}
].map(item=>({...item,cell:shiftCell(item.cell)}));
export const DISCOVERIES = shiftItems([
  {id:'chatroom',cell:[5,5],label:'ABANDONED CHATROOM',text:'ROOM 88 // no one is typing now.\n[badger_55]: does anyone else hear the ads when the screen is off?\n[system]: This conversation is no longer available.'},
  {id:'mall',cell:[7,11],label:'BROKEN VIRTUAL MALL',text:'The atrium is open. Every directory points to the same shuttered store. A fountain plays the sound of water; the basin is dry.'},
  {id:'last-runner',cell:[11,13],label:'CACHED USER MESSAGE',text:'LOCAL CACHE // “I can see the home gate. My pay is pending. It says 1,000. If you find this, please tell someone the mall is bigger on the inside.”'},
  {id:'attraction',cell:[15,7],label:'SPONSORED WAITING ROOM',text:'One chair sits behind a velvet rope. The plaque reads: “WAITING AREA — PRESENTED BY VANTA.” The chair faces a wall.'}
]);
export function cellOpen(maze,x,z){return Boolean(maze[z]?.[x]&&maze[z][x]!== '#');}
export function worldAt(x,z,cell=CELL){return [Math.floor(x/cell),Math.floor(z/cell)];}
