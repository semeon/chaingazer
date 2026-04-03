import React from 'react';
import { Text, Tooltip } from '@radix-ui/themes';
import { NumericFormat } from 'react-number-format';

const TIERS: [number, string][] = [
  [1e15, 'Q'],
  [1e12, 'T'],
  [1e9, 'B'],
  [1e6, 'M'],
];

const balanceStyle: React.CSSProperties = {
  whiteSpace: 'nowrap',
  fontFamily: 'var(--font-mono)',
  color: 'var(--balance-color)',
};

/**
 * Formats a number string with full precision and thousand separators (for tooltips).
 */
function formatFull(value: string): string {
  const num = parseFloat(value);
  if (isNaN(num)) return value;

  const plain = /[eE]/.test(value)
    ? num.toFixed(Math.min(Math.max(0, -Math.floor(Math.log10(Math.abs(num))) + 20), 20))
    : value;

  const [intPart, fracPart] = plain.split('.');
  if (!intPart) return value;

  try {
    const formattedInt = BigInt(intPart).toLocaleString('en-US');
    if (!fracPart) return formattedInt;
    const trimmed = fracPart.replace(/0+$/, '');
    return trimmed ? `${formattedInt}.${trimmed}` : formattedInt;
  } catch {
    return value;
  }
}

interface TokenBalanceProps {
  value: string;
  symbol?: string;
}

export const TokenBalance: React.FC<TokenBalanceProps> = ({ value, symbol }) => {
  const num = parseFloat(value);
  if (isNaN(num)) {
    return <Text size="3" weight="medium" style={balanceStyle}>{value}</Text>;
  }

  const abs = Math.abs(num);
  const fullLabel = `${formatFull(value)}${symbol ? ` ${symbol}` : ''}`;

  let display: React.ReactNode;

  if (num === 0) {
    display = <NumericFormat value={0} displayType="text" thousandSeparator decimalScale={2} fixedDecimalScale />;
  } else if (abs < 0.01) {
    display = '< 0.01';
  } else {
    // Check compact tiers (>= 1M)
    let matched = false;
    for (const [threshold, suffix] of TIERS) {
      if (abs >= threshold) {
        display = <NumericFormat value={num / threshold} displayType="text" thousandSeparator decimalScale={2} fixedDecimalScale suffix={` ${suffix}`} />;
        matched = true;
        break;
      }
    }
    // Normal range (0.01 – 999,999)
    if (!matched) {
      display = <NumericFormat value={num} displayType="text" thousandSeparator decimalScale={2} fixedDecimalScale />;
    }
  }

  return (
    <Tooltip content={fullLabel}>
      <Text size="3" weight="medium" style={{ ...balanceStyle, cursor: 'default' }}>
        {display}
      </Text>
    </Tooltip>
  );
};
