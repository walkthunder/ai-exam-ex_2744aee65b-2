// 以十进制整数（BigInt）做金额运算，避免二进制浮点累计误差；最终按分四舍五入。
function parseDecimal(value) {
  const text = String(value).trim();
  const match = /^([+-]?)(\d+)(?:\.(\d+))?(?:e([+-]?\d+))?$/i.exec(text);
  if (!match) throw new TypeError(`无法解析数值: ${value}`);
  const sign = match[1] === '-' ? -1n : 1n;
  const fraction = match[3] ?? '';
  const exponent = Number(match[4] ?? 0);
  let digits = BigInt(match[2] + fraction) * sign;
  let scale = fraction.length - exponent;
  if (scale < 0) {
    digits *= 10n ** BigInt(-scale);
    scale = 0;
  }
  return { digits, scale };
}

function addDecimal(a, b) {
  if (a.scale === b.scale) return { digits: a.digits + b.digits, scale: a.scale };
  if (a.scale > b.scale) {
    return { digits: a.digits + b.digits * 10n ** BigInt(a.scale - b.scale), scale: a.scale };
  }
  return { digits: a.digits * 10n ** BigInt(b.scale - a.scale) + b.digits, scale: b.scale };
}

function roundHalfUp(digits, divisor) {
  const negative = digits < 0n;
  const absolute = negative ? -digits : digits;
  const quotient = absolute / divisor;
  const remainder = absolute % divisor;
  const rounded = remainder * 2n >= divisor ? quotient + 1n : quotient;
  return negative ? -rounded : rounded;
}

function toCents({ digits, scale }) {
  if (scale <= 2) return digits * 10n ** BigInt(2 - scale);
  return roundHalfUp(digits, 10n ** BigInt(scale - 2));
}

export function lowStockItems(items, threshold) {
  return items
    .filter((item) => item.stock < threshold)
    .map((item) => item.name)
    .sort();
}

export function totalValue(items) {
  let total = { digits: 0n, scale: 0 };
  for (const item of items) {
    const price = parseDecimal(item.price);
    const stock = parseDecimal(item.stock);
    total = addDecimal(total, {
      digits: price.digits * stock.digits,
      scale: price.scale + stock.scale,
    });
  }
  return Number(toCents(total)) / 100;
}
