import { apiRequest, USE_MOCK, simulateDelay } from './api';
import { menuItems, categories } from '../data/menuData';

export async function getMenu() {
  if (USE_MOCK) {
    await simulateDelay(120);
    return {
      items: menuItems,
      categories
    };
  }

  const data = await apiRequest('/menu', { method: 'GET' });
  const items = Array.isArray(data) ? data : data?.items || [];
  const derivedCategories = [
    'Tất cả',
    ...Array.from(new Set(items.map((item) => item.category).filter(Boolean)))
  ];

  return {
    items,
    categories: derivedCategories
  };
}

export async function getPopularMenu(limit = 4) {
  const { items } = await getMenu();
  const popular = items.filter((item) => item.isPopular);
  return (popular.length > 0 ? popular : items).slice(0, limit);
}
