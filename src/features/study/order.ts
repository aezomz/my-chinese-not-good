export function createStudyOrder(
  cardIds: string[],
  shuffled: boolean,
  random: () => number = Math.random,
): string[] {
  const order = [...cardIds]
  if (!shuffled) return order

  for (let index = order.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1))
    ;[order[index], order[swapIndex]] = [order[swapIndex]!, order[index]!]
  }
  return order
}
