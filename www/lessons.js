// The lessons, as data. Each step sets up a position and waits for the player:
//
//   goals     squares to visit, in any order; an enemy piece on one is captured
//   want      what the move has to do: 'mate', 'check', 'castle', 'enPassant', 'promote', 'any'
//   drag      wait until the board has been turned
//   (none)    just something to read, with a button to go on
//   lead      a move the other side makes first
//   solution  moves that solve the step; the tests play them, and the hint shows the first
//   strict    a move that misses the goals is wrong, instead of a detour
//   show      give the hint straight away
//   wrong     what to say after a move that does not do it

const ALONE = 'w - - 0 1';

export const INTRO = {
  id: 'gioi-thieu',
  title: 'Làm quen',
  steps: [
    {
      text: 'Chạm quân Tốt ở ô viền đỏ, rồi chạm ô đỏ phía trước để đi.',
      fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
      goals: ['e4'], solution: ['e2e4'], show: true, strict: true,
    },
    {
      text: 'Kéo trên bàn cờ để xoay và nghiêng góc nhìn.',
      fen: 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1', drag: true,
    },
    {
      text: 'Khi chơi, các nút cạnh bàn cờ giúp bạn lùi nước, xin gợi ý, đổi góc nhìn, xin hòa hoặc đầu hàng. Nút ở góc trên bên phải mở phần cài đặt.',
      fen: 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2',
    },
  ],
};

export const PIECE_LESSONS = [
  {
    id: 'xe', piece: 'r', title: 'Xe', about: 'Đi thẳng theo hàng ngang và cột dọc',
    steps: [
      { text: 'Xe đi thẳng, bao nhiêu ô cũng được. Đưa Xe qua hết các ô viền đỏ.', fen: `8/8/8/8/8/8/8/R7 ${ALONE}`, goals: ['a6', 'f6'], solution: ['a1a6', 'a6f6'] },
      { text: 'Xe ăn quân đứng trên đường đi của mình. Ăn hết quân Chàm.', fen: `8/8/1p4p1/8/8/8/8/1R6 ${ALONE}`, goals: ['b6', 'g6'], solution: ['b1b6', 'b6g6'] },
      { text: 'Xe không nhảy qua quân khác. Hãy đi vòng để tới ô viền đỏ.', fen: `8/8/8/8/P7/8/8/R7 ${ALONE}`, goals: ['a7'], solution: ['a1b1', 'b1b7', 'b7a7'] },
    ],
  },
  {
    id: 'tuong', piece: 'b', title: 'Tượng', about: 'Đi chéo, luôn ở một màu ô',
    steps: [
      { text: 'Tượng đi chéo, bao nhiêu ô cũng được. Đưa Tượng qua hết các ô viền đỏ.', fen: `8/8/8/8/8/8/8/2B5 ${ALONE}`, goals: ['f4', 'd6'], solution: ['c1f4', 'f4d6'] },
      { text: 'Tượng ở ô sẫm thì mãi ở ô sẫm. Ăn hết quân Chàm.', fen: `8/8/7p/8/5p2/8/8/2B5 ${ALONE}`, goals: ['f4', 'h6'], solution: ['c1f4', 'f4h6'] },
    ],
  },
  {
    id: 'hau', piece: 'q', title: 'Hậu', about: 'Mạnh nhất: đi thẳng và đi chéo',
    steps: [
      { text: 'Hậu đi được như Xe và như Tượng. Đưa Hậu qua hết các ô viền đỏ.', fen: `8/8/8/8/8/8/8/3Q4 ${ALONE}`, goals: ['d5', 'g8'], solution: ['d1d5', 'd5g8'] },
      { text: 'Ăn hết quân Chàm.', fen: `8/3p4/8/8/3Q2p1/8/1p6/8 ${ALONE}`, goals: ['d7', 'g4', 'b2'], solution: ['d4b2', 'b2g7', 'g7g4', 'g4d7'] },
    ],
  },
  {
    id: 'ma', piece: 'n', title: 'Mã', about: 'Đi hình chữ L và nhảy qua quân khác',
    steps: [
      { text: 'Mã đi hai ô thẳng rồi một ô ngang. Đưa Mã qua hết các ô viền đỏ.', fen: `8/8/8/8/8/8/8/1N6 ${ALONE}`, goals: ['c3', 'e4'], solution: ['b1c3', 'c3e4'] },
      { text: 'Chỉ Mã mới nhảy qua được quân khác. Ăn quân Chàm.', fen: `8/8/8/8/8/5p2/5PPP/6N1 ${ALONE}`, goals: ['f3'], solution: ['g1f3'] },
      { text: 'Từ một ô, Mã nhắm được nhiều nơi. Ăn hết quân Chàm.', fen: `8/8/3p4/8/4N3/2p5/8/8 ${ALONE}`, goals: ['c3', 'd6'], solution: ['e4d6', 'd6e4', 'e4c3'] },
    ],
  },
  {
    id: 'tot', piece: 'p', title: 'Tốt', about: 'Tiến thẳng, ăn chéo',
    steps: [
      { text: 'Tốt tiến một ô. Lần đi đầu tiên được tiến hai ô.', fen: `8/8/8/8/8/8/4P3/8 ${ALONE}`, goals: ['e4', 'e5'], solution: ['e2e4', 'e4e5'] },
      { text: 'Tốt ăn chéo về phía trước, không ăn thẳng. Ăn quân Chàm.', fen: `8/8/8/8/3pp3/3P4/8/8 ${ALONE}`, goals: ['e4'], solution: ['d3e4'] },
      { text: 'Tốt không lùi được, nên hãy tính trước khi đi. Ăn hết quân Chàm.', fen: `8/8/8/3p4/2p5/1P6/8/8 ${ALONE}`, goals: ['c4', 'd5'], solution: ['b3c4', 'c4d5'] },
    ],
  },
  {
    id: 'vua', piece: 'k', title: 'Vua', about: 'Đi một ô mọi hướng, phải giữ an toàn',
    steps: [
      { text: 'Vua đi một ô theo mọi hướng. Đưa Vua qua hết các ô viền đỏ.', fen: `8/8/8/8/8/8/4K3/8 ${ALONE}`, goals: ['e3', 'd4'], solution: ['e2e3', 'e3d4'] },
      { text: 'Vua không được bước vào ô đang bị quân khác nhắm. Xe Chàm giữ cả cột e. Hãy ăn quân Tốt.', fen: `4r3/8/8/8/3p4/8/3K4/8 ${ALONE}`, goals: ['d4'], solution: ['d2d3', 'd3d4'] },
    ],
  },
];

export const RULE_LESSONS = [
  {
    id: 'chieu', piece: 'k', title: 'Chiếu', about: 'Nhắm vào Vua, và cách thoát',
    steps: [
      { text: 'Nhắm quân vào Vua đối phương gọi là chiếu. Hãy đưa Xe chiếu Vua Chàm.', fen: '4k3/8/8/8/8/8/8/R5K1 w - - 0 1', want: 'check', solution: ['a1a8'], wrong: 'Nước này chưa nhắm vào Vua.' },
      { text: 'Vua Son đang bị chiếu và phải thoát ngay. Có ba cách: tránh đi, che lại, hoặc ăn quân đang chiếu. Ở đây hãy tránh đi hoặc che lại.', fen: '4r1k1/8/8/8/1B6/8/3P4/4K3 w - - 0 1', want: 'any', solution: ['e1f2'] },
      { text: 'Lần này hãy ăn luôn quân đang chiếu.', fen: '4k3/8/8/8/4r3/8/6B1/4K3 w - - 0 1', goals: ['e4'], strict: true, solution: ['g2e4'], wrong: 'Vua đã thoát, nhưng Tượng ăn được quân đang chiếu.' },
    ],
  },
  {
    id: 'chieu-het', piece: 'q', title: 'Chiếu hết', about: 'Mục tiêu của ván cờ',
    steps: [
      { text: 'Chiếu mà Vua không còn cách thoát là chiếu hết, và bạn thắng. Vua Chàm bị chính hàng Tốt của mình chặn lại. Hãy chiếu hết bằng Xe.', fen: '6k1/5ppp/8/8/8/8/8/R3K3 w - - 0 1', want: 'mate', solution: ['a1a8'], wrong: 'Vua Chàm vẫn còn đường thoát.' },
      { text: 'Vua Son giữ các ô bên cạnh, Hậu kết thúc ván. Hãy chiếu hết.', fen: '7k/8/5KQ1/8/8/8/8/8 w - - 0 1', want: 'mate', solution: ['g6g7'], wrong: 'Chưa chiếu hết. Thử đưa Hậu sát Vua Chàm, nơi có Vua Son bảo vệ.' },
      { text: 'Hai Xe cùng dồn Vua ra mép bàn. Hãy chiếu hết.', fen: '6k1/R7/8/8/8/8/8/1R4K1 w - - 0 1', want: 'mate', solution: ['b1b8'], wrong: 'Vua Chàm vẫn còn đường thoát.' },
    ],
  },
  {
    id: 'hoa', piece: 'k', title: 'Hòa cờ', about: 'Hết nước đi và các trường hợp hòa',
    steps: [
      { text: 'Vua Chàm không bị chiếu nhưng cũng không còn ô nào để đi. Đây là hết nước đi, ván cờ hòa.', fen: '7k/5Q2/5K2/8/8/8/8/8 b - - 0 1' },
      { text: 'Đang thắng thì đừng để đối phương hết nước đi. Hãy tìm nước chiếu hết.', fen: '7k/8/5K2/6Q1/8/8/8/8 w - - 0 1', want: 'mate', solution: ['g5g7'], wrong: 'Chưa chiếu hết. Hãy tìm ô để Hậu nhắm vào Vua mà không bị ăn.' },
      { text: 'Ván cờ cũng hòa khi thế cờ lặp lại ba lần, khi 50 nước liền không ăn quân và không đi Tốt, hoặc khi hai bên không đủ quân để chiếu hết.', fen: '8/8/3k4/8/8/3K4/8/8 w - - 0 1' },
    ],
  },
  {
    id: 'nhap-thanh', piece: 'r', title: 'Nhập thành', about: 'Vua và Xe cùng đi một lượt',
    steps: [
      { text: 'Vua đi hai ô về phía Xe, Xe nhảy sang bên kia Vua. Chọn Vua rồi chạm ô g1.', fen: '4k3/8/8/8/8/8/5PPP/4K2R w K - 0 1', want: 'castle', solution: ['e1g1'], wrong: 'Hãy chọn Vua và đi hai ô sang phải.' },
      { text: 'Nhập thành phía bên kia cũng được. Chọn Vua rồi chạm ô c1.', fen: '4k3/8/8/8/8/8/PPP5/R3K3 w Q - 0 1', want: 'castle', solution: ['e1c1'], wrong: 'Hãy chọn Vua và đi hai ô sang trái.' },
      { text: 'Chỉ nhập thành được khi Vua và Xe chưa từng đi, giữa hai quân trống, Vua không bị chiếu và không đi qua ô bị nhắm. Ở đây Xe Chàm giữ ô f1, nên chỉ còn một phía.', fen: '4kr2/8/8/8/8/8/PPP3PP/R3K2R w KQ - 0 1', want: 'castle', solution: ['e1c1'], wrong: 'Hãy nhập thành sang trái.' },
    ],
  },
  {
    id: 'qua-duong', piece: 'p', title: 'Bắt Tốt qua đường', about: 'Nước ăn đặc biệt của Tốt',
    steps: [
      { text: 'Tốt Chàm vừa tiến hai ô và đứng cạnh Tốt Son. Bạn được ăn như thể nó chỉ tiến một ô: chạm Tốt e5 rồi chạm ô d6.', fen: '4k3/3p4/8/4P3/8/8/8/4K3 b - - 0 1', lead: 'd7d5', want: 'enPassant', solution: ['e5d6'], wrong: 'Hãy ăn chéo vào ô phía sau quân Tốt Chàm.' },
      { text: 'Phải ăn ngay ở nước kế tiếp, để muộn là mất quyền. Thử lại ở cánh bên kia.', fen: '4k3/6p1/8/5P2/8/8/8/4K3 b - - 0 1', lead: 'g7g5', want: 'enPassant', solution: ['f5g6'], wrong: 'Hãy ăn chéo vào ô phía sau quân Tốt Chàm.' },
    ],
  },
  {
    id: 'phong-cap', piece: 'q', title: 'Phong cấp', about: 'Tốt tới hàng cuối thành quân khác',
    steps: [
      { text: 'Tốt tới hàng cuối sẽ đổi thành Hậu, Xe, Tượng hoặc Mã. Hãy phong cấp.', fen: '8/4P1k1/8/8/8/8/8/4K3 w - - 0 1', want: 'promote', solution: ['e7e8q'], wrong: 'Hãy đưa Tốt lên hàng cuối.' },
      { text: 'Thường nên chọn Hậu, nhưng không phải lúc nào cũng vậy. Hãy chọn đúng quân để chiếu hết ngay.', fen: '5bnr/4Ppkp/6pp/8/8/8/8/4K3 w - - 0 1', want: 'mate', solution: ['e7e8n'], wrong: 'Chưa chiếu hết. Thử một quân khác Hậu xem sao.' },
    ],
  },
];

export const LESSONS = [INTRO, ...PIECE_LESSONS, ...RULE_LESSONS];

// Did the move do what the step asks for? `chess` is the position after it.
export function satisfies(want, move, chess) {
  switch (want) {
    case 'mate': return chess.isCheckmate();
    case 'check': return chess.isCheck();
    case 'castle': return move.isKingsideCastle() || move.isQueensideCastle();
    case 'enPassant': return move.isEnPassant();
    case 'promote': return !!move.promotion;
    default: return true;
  }
}
