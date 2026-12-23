import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { buildSupportBundle, SupportBundleReview } from './SupportBundleReview';

describe('support bundle privacy', () => {
  it('only serializes allowlisted diagnostics and excludes account and credential data', () => {
    const bundle = buildSupportBundle({
      routeName: 'Subscribe', correlationId: 'ERR-1234', digest: 'digest-1',
      // Extra runtime fields must not make it into the serialized payload.
      walletAddress: 'GSECRET', token: 'Bearer secret', account: 'unrelated-user',
    } as Parameters<typeof buildSupportBundle>[0]);
    const text = JSON.stringify(bundle);
    expect(text).toContain('Subscribe');
    expect(text).toContain('ERR-1234');
    expect(text).not.toMatch(/GSECRET|Bearer secret|unrelated-user/);
  });

  it('shows contents before copying and confirms successful copy', async () => {
    const writeText = jest.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
    render(<SupportBundleReview routeName="Dashboard" correlationId="ERR-42" />);
    fireEvent.click(screen.getByRole('button', { name: /review support bundle/i }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText(/wallet addresses, account data/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /copy reviewed bundle/i }));
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent(/copied/i));
    expect(writeText).toHaveBeenCalledTimes(1);
  });
});
