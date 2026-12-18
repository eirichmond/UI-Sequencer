import { describe, expect, it } from 'vitest';
import email from './index';
import { composeState } from './layout';
import { emptyAppState } from '../../types';
import type { EmailProps } from './schema';

const props = email.defaultProps as EmailProps;
const withClicks = (clicked: string[]) => ({ ...emptyAppState(), clicked });

describe('email compose window', () => {
  it('is closed until Compose is clicked', () => {
    expect(composeState({ ...props, composeOpen: false }, withClicks([]))).toEqual({ open: false, sent: false });
    expect(composeState({ ...props, composeOpen: false }, withClicks(['composeButton']))).toEqual({ open: true, sent: false });
  });

  it('closes and shows sent after Send', () => {
    expect(composeState(props, withClicks(['composeButton', 'toField', 'sendButton']))).toEqual({ open: false, sent: true });
  });

  it('reopens when Compose is clicked again after sending', () => {
    expect(composeState(props, withClicks(['sendButton', 'composeButton'])).open).toBe(true);
  });
});
