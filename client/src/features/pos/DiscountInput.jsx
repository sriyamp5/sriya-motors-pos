import { MAX_DISCOUNT_PERCENT } from '@shared/constants.js';
import { formatMoney } from '@/lib/format.js';

const selectOnFocus = (e) => e.target.select();

/** Keeps digits and one dot, e.g. "12.5". */
const cleanNumber = (text) => {
  const [whole, ...rest] = text.replace(/[^\d.]/g, '').split('.');
  return rest.length ? `${whole}.${rest.join('').slice(0, 2)}` : whole;
};

/**
 * Discount typed either as a percentage or as a rupee amount.
 * In % mode the worked-out amount is shown under the box.
 *
 * @param {'percent'|'amount'} type
 * @param {string} percent  percentage text (used in % mode)
 * @param {string} amount   rupee amount (typed in Rs mode, worked out in % mode)
 * @param {(patch: {type?: string, percent?: string, amount?: string}) => void} onChange
 */
export function DiscountInput({ type = 'amount', percent, amount, onChange, label = 'Discount', compact = false }) {
  const isPercent = type === 'percent';

  const onType = (e) => {
    const value = cleanNumber(e.target.value);
    if (isPercent) {
      onChange({ percent: Number(value) > MAX_DISCOUNT_PERCENT ? String(MAX_DISCOUNT_PERCENT) : value });
    } else {
      onChange({ amount: value });
    }
  };

  return (
    <div className={`discount-input${compact ? ' compact' : ''}`}>
      <div className="discount-input-box">
        <input
          className="input input-num cart-input"
          value={isPercent ? (percent ?? '') : (amount ?? '')}
          placeholder={isPercent ? '0' : '0.00'}
          inputMode="decimal"
          onFocus={selectOnFocus}
          onChange={onType}
          aria-label={`${label} ${isPercent ? 'percentage' : 'amount'}`}
        />
        <div className="discount-toggle" role="radiogroup" aria-label={`${label} type`}>
          <button
            type="button"
            tabIndex={-1}
            role="radio"
            aria-checked={isPercent}
            className={isPercent ? 'active' : ''}
            onClick={() => onChange({ type: 'percent' })}
          >
            %
          </button>
          <button
            type="button"
            tabIndex={-1}
            role="radio"
            aria-checked={!isPercent}
            className={!isPercent ? 'active' : ''}
            onClick={() => onChange({ type: 'amount' })}
          >
            Rs
          </button>
        </div>
      </div>
      {isPercent && Number(amount) > 0 && (
        <div className="discount-amount small num">- {formatMoney(amount, false)}</div>
      )}
    </div>
  );
}
