export const DICE_SIDES = [4, 6, 8, 10, 12, 20, 100];

export function rollDice(sides, quantity, modifier, random = Math.random) {
  const rolls = Array.from({ length: quantity }, () => Math.floor(random() * sides) + 1);
  const sum = rolls.reduce((total, roll) => total + roll, 0);
  return {
    rolls,
    total: sum + modifier,
    isCrit: sides === 20 && quantity === 1 && sum === 20,
    isFail: sides === 20 && quantity === 1 && sum === 1,
  };
}

export function diceResult(sides, quantity, modifier) {
  const { rolls, total, isCrit, isFail } = rollDice(sides, quantity, modifier);
  const dice = `d${sides}`;
  const signedModifier = modifier ? ` ${modifier > 0 ? '+' : '-'} ${Math.abs(modifier)}` : '';
  const details = `${quantity}${dice}${signedModifier} = (${rolls.join(', ')})${signedModifier} = ${total}`;
  return {
    latestRoll: { total, dice, details, isCrit, isFail },
    entry: { id: crypto.randomUUID(), text: details, time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) },
  };
}
