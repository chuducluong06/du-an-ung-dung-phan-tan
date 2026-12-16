export const categories = [
  'Tất cả',
  'Món Nướng & Gác Bếp',
  'Cơm Lam & Xôi',
  'Lẩu & Canh Rừng',
  'Món Nhắm & Chẩm Chéo',
  'Đồ Uống Núi Rừng'
];

export const menuItems = [
  {
    id: 12,
    name: 'Thịt Lợn Gác Bếp Hà Nhì Thu Lũm',
    description:
      'Món quý của người Hà Nhì Thu Lũm (200g): thịt lợn bản tẩm mắc khén, hạt dổi, gừng tỏi gác bếp củi rừng thơm lừng.',
    price: 155000,
    category: 'Món Nướng & Gác Bếp',
    image: '/images/lon-gac-bep.jpg',
    isPopular: true,
    isHaNhi: true,
    prepTime: '10-12 phút'
  },
  {
    id: 13,
    name: 'Gà Đen Bó Xôi Chiên Phồng',
    description:
      'Gà đen thả đồi Thu Lũm nguyên con tẩm gia vị rừng bọc trong lớp xôi nếp nương chiên phồng vàng giòn rụm.',
    price: 320000,
    category: 'Món Nướng & Gác Bếp',
    image: '/images/ga-bo-xoi.jpg',
    isPopular: true,
    isHaNhi: true,
    prepTime: '20-25 phút'
  },
  {
    id: 1,
    name: 'Thịt Trâu Gác Bếp Thu Lũm',
    description:
      'Thịt bắp trâu vùng cao Thu Lũm (200g) tẩm ướp mắc khén, hạt dổi, ớt rừng hun khói củi nhãn xé tay chấm chẩm chéo.',
    price: 185000,
    category: 'Món Nướng & Gác Bếp',
    image: '/images/trau-gac-bep.jpg',
    isPopular: true,
    isHaNhi: true,
    prepTime: '10-12 phút'
  },
  {
    id: 15,
    name: 'Lẩu Gà Đen Hầm Sâm Đương Quy',
    description:
      'Nồi lẩu gà đen hầm sâm đương quy, táo đỏ, kỷ tử cùng rau cải mèo vùng cao Thu Lũm – Sìn Hồ ngọt thanh bổ dưỡng.',
    price: 350000,
    category: 'Lẩu & Canh Rừng',
    image: '/images/lau-ga-den.jpg',
    isPopular: true,
    isHaNhi: true,
    prepTime: '20-25 phút'
  },
  {
    id: 2,
    name: 'Gà Đồi Nướng Mắc Khén',
    description:
      'Gà đồi Thu Lũm da vàng giòn rụm, thịt chắc ngọt ướp hạt mắc khén và sả rừng nướng than hoa.',
    price: 165000,
    category: 'Món Nướng & Gác Bếp',
    image: '/images/ga-doi-nuong.jpg',
    isPopular: true,
    prepTime: '15-20 phút'
  },
  {
    id: 3,
    name: 'Cá Suối Nướng Pa Pỉnh Tộp Phong Thổ',
    description:
      'Cá suối Nậm Na gập đôi nhồi rau thơm, gừng, sả, mắc khén nướng kẹp tre trên than hồng chuẩn vị người Thái Lai Châu.',
    price: 150000,
    category: 'Món Nướng & Gác Bếp',
    image: '/images/pa-pinh-top.jpg',
    isPopular: true,
    prepTime: '15-20 phút'
  },
  {
    id: 4,
    name: 'Lợn Cắp Nách Nướng Lá Mắc Mật',
    description:
      'Đặc sản lợn cắp nách Tam Đường tẩm riềng mẻ nướng xém cạnh giòn bì, ăn kèm lá mắc mật tươi và muối chẩm chéo.',
    price: 145000,
    category: 'Món Nướng & Gác Bếp',
    image: '/images/lon-ban-nuong.jpg',
    isPopular: false,
    prepTime: '12-15 phút'
  },
  {
    id: 14,
    name: 'Cá Hồi Tam Đường Nướng Giấy Bạc',
    description:
      'Cá hồi nước lạnh vùng cao Tam Đường nướng giấy bạc cùng thì là, sả ớt thơm béo đậm vị, chấm muối tiêu chanh ớt xanh.',
    price: 195000,
    category: 'Món Nướng & Gác Bếp',
    image: '/images/ca-hoi-nuong.jpg',
    isPopular: false,
    prepTime: '15-18 phút'
  },
  {
    id: 5,
    name: 'Cơm Lam Ống Nứa',
    description:
      'Gạo nếp nương người Hà Nhì Thu Lũm (3 ống) nướng trong ống nứa non dẻo thơm mùi trúc, chấm muối vừng lạc rang giòn.',
    price: 40000,
    category: 'Cơm Lam & Xôi',
    image: '/images/com-lam.jpg',
    isPopular: true,
    isHaNhi: true,
    prepTime: '8-10 phút'
  },
  {
    id: 6,
    name: 'Xôi Tím & Ngũ Sắc ',
    description:
      'Xôi nếp nương lễ hội Khù Sự Chà của người Hà Nhì nhuộm lá rừng tự nhiên, dẻo mềm thơm ngậy hương núi rừng Lai Châu.',
    price: 50000,
    category: 'Cơm Lam & Xôi',
    image: '/images/xoi-ngu-sac.jpg',
    isPopular: true,
    isHaNhi: true,
    prepTime: '8-10 phút'
  },
  {
    id: 7,
    name: 'Thắng Cố Cao Nguyên Sìn Hồ',
    description:
      'Nồi thắng cố phiên chợ Sìn Hồ hầm thảo quả, quế hồi, hạt dổi và sả rừng đậm đà, ăn nóng cùng rau cải mèo giòn ngọt.',
    price: 220000,
    category: 'Lẩu & Canh Rừng',
    image: '/images/thang-co.jpg',
    isPopular: false,
    prepTime: '15-18 phút'
  },
  {
    id: 8,
    name: 'Canh Cải Mèo Nấu Gừng',
    description:
      'Rau cải mèo nương cao Thu Lũm tươi giòn đặc trưng, nấu cùng gừng ta đập dập và thịt băm ngọt thanh, ấm bụng ngày lạnh.',
    price: 25000,
    category: 'Lẩu & Canh Rừng',
    image: '/images/canh-cai-meo.jpg',
    isPopular: false,
    isHaNhi: true,
    prepTime: '8-12 phút'
  },
  {
    id: 9,
    name: 'Nộm Hoa Ban & Rau Dớn Lai Châu',
    description:
      'Cánh hoa ban và rau dớn rừng Lai Châu thanh mát trộn tôm suối rang giòn, lạc rang và nước sốt chẩm chéo chua cay.',
    price: 65000,
    category: 'Món Nhắm & Chẩm Chéo',
    image: '/images/nom-hoa-ban.jpg',
    isPopular: false,
    prepTime: '8-10 phút'
  },
  {
    id: 10,
    name: 'Trà Shan Tuyết Cổ Thụ Tả Lèng',
    description:
      'Trà Shan Tuyết cổ thụ Tả Lèng – Tam Đường (Lai Châu) ủ lạnh kết hợp mật ong hoa rừng ngọt thanh, giải nhiệt tức thì.',
    price: 20000,
    category: 'Đồ Uống Núi Rừng',
    image: '/images/tra-shan-tuyet.jpg',
    isPopular: true,
    prepTime: '3-5 phút'
  },
  {
    id: 11,
    name: 'Nước Mơ Rừng Sìn Hồ Đá',
    description:
      'Mơ rừng cao nguyên Sìn Hồ ngâm đường phèn thủ công, vị chua ngọt dịu mát cực hợp dùng cùng các món nướng Tây Bắc.',
    price: 15000,
    category: 'Đồ Uống Núi Rừng',
    image: '/images/nuoc-mo-rung.jpg',
    isPopular: false,
    prepTime: '3-5 phút'
  },
  {
    id: 16,
    name: 'Rượu Pu Si Lung Men Lá',
    description:
      'Đặc sản rượu men lá truyền thống người Hà Nhì Thu Lũm (bình 1000ml) ủ từ nước suối đỉnh Pu Si Lung, êm dịu thơm nồng.',
    price: 60000,
    category: 'Đồ Uống Núi Rừng',
    image: '/images/ruou-tao-meo.jpg',
    isPopular: true,
    isHaNhi: true,
    prepTime: '2-3 phút'
  }
];

// Hàm format tiền tệ VNĐ chuẩn
export function formatCurrency(amount) {
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND'
  }).format(amount);
}
