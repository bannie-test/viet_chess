// Checkmate puzzles: mate in `moves` for the side to play. The first move of `line` is the only one that
// works. The positions come from games the engine played against itself; test/learn.test.mjs checks
// every solution by trying all moves.

export const PUZZLES = [
  { moves: 1, fen: '8/8/5k2/5p2/4q3/8/6r1/5K2 b - - 7 55', line: ['e4e2'] },
  { moves: 1, fen: '8/3R4/2K5/k7/3B1P2/2P5/8/8 w - - 25 69', line: ['d7a7'] },
  { moves: 1, fen: '6k1/8/6PP/4R3/4NK2/8/8/8 w - - 3 62', line: ['e5e8'] },
  { moves: 1, fen: '5Q2/1k6/6Q1/7R/2K3P1/8/8/8 w - - 3 62', line: ['h5h7'] },
  { moves: 1, fen: '2k5/8/2K5/1P6/Q2N4/4PB2/8/8 w - - 5 74', line: ['a4a8'] },
  { moves: 1, fen: '1r6/3k4/5P1K/8/1p2nPq1/8/8/8 b - - 0 49', line: ['b8h8'] },
  { moves: 1, fen: '5R2/r2k4/8/3NP3/1Q1RP3/P4P2/8/7K w - - 3 49', line: ['b4d6'] },
  { moves: 1, fen: '6Q1/1R6/3p3k/3B2np/3P4/2P1p1P1/4r3/7K w - - 1 44', line: ['g8g7'] },
  { moves: 1, fen: '8/8/5kp1/p4p1p/P3pP1P/4P1PK/6N1/r7 b - - 1 68', line: ['a1h1'] },
  { moves: 1, fen: '8/1rp3R1/bp1k4/p2p3p/P2nqP1P/1PB5/8/2K5 b - - 3 43', line: ['e4c2'] },
  { moves: 1, fen: '3r4/2N2k2/1p2p1p1/2p1P2p/p1P2P1P/P4RP1/2r5/5K2 b - - 21 51', line: ['d8d1'] },
  { moves: 1, fen: '6k1/p1qb3p/n1p1p3/P5P1/3Q2PP/R1p5/2P5/1r3BKR b - - 2 31', line: ['c7g3'] },
  { moves: 2, fen: '6r1/8/5k2/5p2/4q3/8/8/5K2 b - - 3 53', line: ['e4c2', 'f1e1', 'g8g1'] },
  { moves: 2, fen: '7k/8/7P/4R1P1/4N3/6K1/8/8 w - - 3 59', line: ['g5g6', 'h8g8', 'e5e8'] },
  { moves: 2, fen: '8/6k1/8/8/6PK/1Q6/7P/4R3 w - - 1 45', line: ['e1e7', 'g7f8', 'b3f7'] },
  { moves: 2, fen: '2k5/8/1K6/1P6/Q7/4PB2/2N5/8 w - - 1 72', line: ['a4d4', 'c8b8', 'd4d8'] },
  { moves: 2, fen: '7k/3R4/7p/8/4r3/R6P/3K3P/8 w - - 1 46', line: ['a3a8', 'e4e8', 'a8e8'] },
  { moves: 2, fen: '8/6k1/4K3/p1q5/P3p3/8/4r3/1q6 b - - 9 66', line: ['b1b8', 'e6d7', 'b8c8'] },
  { moves: 2, fen: '8/1kB5/4R3/p7/P7/8/2Q3P1/6K1 w - - 5 73', line: ['c2c6', 'b7c8', 'e6e8'] },
  { moves: 2, fen: '1r6/3k2p1/7P/5P2/1p2nPK1/1q6/8/8 b - - 0 46', line: ['b3g3', 'g4h5', 'e4f6'] },
  { moves: 2, fen: '8/4R1R1/5Q2/8/8/3P2KP/pp1r4/k7 w - - 2 69', line: ['e7e1', 'd2d1', 'e1d1'] },
  { moves: 2, fen: '8/4k3/6r1/4b2p/p1q1P2P/7B/3K1p2/8 b - - 1 44', line: ['e5f4', 'd2d1', 'g6d6'] },
  { moves: 2, fen: '4r3/p5k1/1p3b2/5B2/6Kp/7P/6P1/5q2 b - - 5 44', line: ['f1g2', 'g4h5', 'g2g5'] },
  { moves: 2, fen: '2k5/r7/8/3NP3/1Q1RPR2/P4P2/8/7K w - - 1 48', line: ['f4f8', 'c8d7', 'b4d6'] },
  { moves: 2, fen: '8/1R4Pk/3p4/3B2np/3P4/2P1p1P1/4r3/7K w - - 1 43', line: ['g7g8q', 'h7h6', 'g8g7'] },
  { moves: 2, fen: '8/2kP4/5Q2/1p3Bp1/1p4P1/p5RP/P2N4/1K6 w - - 1 51', line: ['d7d8q', 'c7b7', 'f6b6'] },
  { moves: 2, fen: '1k6/6q1/4Q3/pP2Np1p/Pb2b2P/6P1/1P6/6K1 b - - 8 46', line: ['g7g3', 'g1f1', 'g3g2'] },
  { moves: 2, fen: '4r1k1/8/1p4p1/pP6/P1p4P/2P1p3/3P3q/2B1QK2 b - - 1 53', line: ['e8f8', 'e1f2', 'h2f2'] },
];
