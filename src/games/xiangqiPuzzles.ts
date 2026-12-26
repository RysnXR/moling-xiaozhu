/**
 * 象棋殘局題：都是象棋入門書裡的經典殺法（馬後炮、悶宮、重炮、臥槽馬、鐵門栓、三子歸邊）。
 * 每一題都用 xiangqi.ts 的搜尋驗證過：紅先，剛好 N 步殺，而且第一步只有一種解法。
 */
export interface XiangqiPuzzle {
  id: string;
  name: string;
  /** 紅方幾步內要殺 */
  moves: number;
  fen: string;
  /** 殺法的意思（解開後顯示） */
  lesson: string;
  /** 題目提示語（開局顯示，不洩答案） */
  prompt: string;
}

export const XIANGQI_PUZZLES: XiangqiPuzzle[] = [
  {
    id: 'mahoupao',
    name: '馬後炮',
    moves: 1,
    fen: '4k4/9/4N4/9/9/1C7/9/9/9/3K5',
    prompt: '紅先，一步殺。傌已經站在將前，炮該去哪？',
    lesson: '傌在前面封住將的兩側，炮躲在傌後面隔著傌打將，將無處可逃。',
  },
  {
    id: 'mengong',
    name: '悶宮',
    moves: 2,
    fen: '3aka3/9/9/9/7R1/9/2C6/9/9/3K5',
    prompt: '紅先，兩步殺。黑將被自己的兩個士圍著。',
    lesson: '先用俥逼士上來擋，將被自己的士堵死，炮沉底隔士一將就悶殺。',
  },
  {
    id: 'chongpao',
    name: '重炮',
    moves: 2,
    fen: '3aka3/9/4b4/9/9/7C1/9/1C7/9/3K5',
    prompt: '紅先，兩步殺。兩門炮可以互相當炮架。',
    lesson: '一門炮先佔中路將軍，黑方怎麼擋，另一門炮都能跟上：疊到中路就是重炮，沉底就是悶殺。',
  },
  {
    id: 'wocaoma',
    name: '臥槽馬',
    moves: 2,
    fen: '3ak4/9/9/5N3/9/R8/4p4/9/9/4K4',
    prompt: '紅先，兩步殺。傌能跳進將旁邊的「槽」嗎？',
    lesson: '傌跳進士角前方的臥槽位置將軍，將不管往哪躲，俥橫過來就是殺。'
  },
  {
    id: 'tiemenshuan',
    name: '鐵門栓',
    moves: 2,
    fen: '4kab2/4a4/9/9/R8/9/4p3R/9/9/3K5',
    prompt: '紅先，兩步殺。中路像一扇門，誰去把它栓上？',
    lesson: '一俥衝到中路把將門栓死，另一俥在旁邊等著，黑方擋哪邊，紅方就從另一邊殺進去。',
  },
  {
    id: 'sanziguibian',
    name: '三子歸邊',
    moves: 3,
    fen: '3ak3r/4a4/9/5N3/1R7/6C2/9/2p6/9/3K5',
    prompt: '紅先，三步殺。傌、炮、俥三子要集中到同一邊。',
    lesson: '傌臥槽將軍把將趕到一邊，俥橫移到同一路追殺，炮在後面看住退路，三子集中一側合力成殺。',
  },
];
