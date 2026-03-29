/**
 * Ramadan mode: breakfast → Sehri, lunch → Iftari, dinner unchanged.
 */
export function getMealLabel(slot, isRamadan) {
  if (!isRamadan) {
    const labels = { breakfast: 'Breakfast', lunch: 'Lunch', dinner: 'Dinner' }
    return labels[slot] ?? slot
  }
  const labels = { breakfast: 'Sehri', lunch: 'Iftari', dinner: 'Dinner' }
  return labels[slot] ?? slot
}

export const MEAL_SLOTS = ['breakfast', 'lunch', 'dinner']
