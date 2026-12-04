import { menuItems } from './menuData';

const now = Date.now();

function buildOrderItem(menuItemId, quantity) {
  const found = menuItems.find((m) => m.id === menuItemId);
  if (!found) {
    throw new Error(`Không tìm thấy món id=${menuItemId} trong menuData.js`);
  }
  return {
    menu_item_id: found.id,
    id: found.id,
    name: found.name,
    price: found.price,
    quantity,
    category: found.category,
    image: found.image
  };
}

function buildSampleOrder({
  id,
  customer,
  itemSpecs,
  note,
  diningType = 'dine_in',
  tableNumber = '',
  paymentMethod = 'cash',
  status,
  createdMinutesAgo,
  updatedMinutesAgo
}) {
  const items = itemSpecs.map(([menuItemId, qty]) =>
    buildOrderItem(menuItemId, qty)
  );
  const total = items.reduce((sum, i) => sum + i.price * i.quantity, 0);

  return {
    id,
    customer,
    items,
    total,
    note,
    diningType,
    tableNumber,
    paymentMethod,
    status,
    createdAt: new Date(now - createdMinutesAgo * 60 * 1000).toISOString(),
    updatedAt: new Date(now - updatedMinutesAgo * 60 * 1000).toISOString()
  };
}

export const sampleOrders = [
  buildSampleOrder({
    id: 'ORD-0001',
    customer: {
      name: 'Nguyễn Văn An',
      phone: '0901234567'
    },
    itemSpecs: [
      [1, 1], // Thịt Trâu Gác Bếp Thu Lũm (185.000đ)
      [5, 2]  // Cơm Lam Ống Nứa Thu Lũm (40.000đ × 2)
    ],
    note: 'Cho thêm 1 bát chẩm chéo ít cay',
    diningType: 'dine_in',
    tableNumber: 'Bàn 02',
    paymentMethod: 'cash',
    status: 'Pending',
    createdMinutesAgo: 3,
    updatedMinutesAgo: 3
  }),
  buildSampleOrder({
    id: 'ORD-0002',
    customer: {
      name: 'Trần Thị Bình',
      phone: '0912345678'
    },
    itemSpecs: [
      [3, 1], // Cá Suối Nướng Pa Pỉnh Tộp Phong Thổ (150.000đ)
      [6, 1]  // Xôi Tím & Ngũ Sắc Hà Nhì (50.000đ)
    ],
    note: 'Nướng cá kỹ giòn da',
    diningType: 'dine_in',
    tableNumber: 'Bàn 05',
    paymentMethod: 'qr',
    status: 'Preparing',
    createdMinutesAgo: 10,
    updatedMinutesAgo: 6
  }),
  buildSampleOrder({
    id: 'ORD-0003',
    customer: {
      name: 'Lê Minh Khôi',
      phone: '0987654321'
    },
    itemSpecs: [
      [12, 1], // Thịt Lợn Gác Bếp Hà Nhì Thu Lũm (155.000đ)
      [10, 2]  // Trà Shan Tuyết Cổ Thụ Tả Lèng (30.000đ × 2)
    ],
    note: 'Ít đá cho trà',
    diningType: 'dine_in',
    tableNumber: 'Bàn 01',
    paymentMethod: 'qr',
    status: 'Ready',
    createdMinutesAgo: 22,
    updatedMinutesAgo: 5
  }),
  buildSampleOrder({
    id: 'ORD-0004',
    customer: {
      name: 'Phạm Thu Hà',
      phone: '0933445566'
    },
    itemSpecs: [
      [11, 2] // Nước Mơ Rừng Sìn Hồ Đá (25.000đ × 2)
    ],
    note: 'Khách báo hủy do đổi lịch',
    diningType: 'takeaway',
    tableNumber: '',
    paymentMethod: 'cash',
    status: 'Cancelled',
    createdMinutesAgo: 35,
    updatedMinutesAgo: 30
  })
];
