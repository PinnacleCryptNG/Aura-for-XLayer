import type { Chain } from 'viem';
import { base } from 'viem/chains';
import type { AomiWidgetProps } from '@aomi-labs/widget';

const COMPOSER_INPUT = '[data-testid="aomi-composer-input"]';
const USER_MESSAGE = '[data-testid="aomi-user-message"]';
const SEND_BUTTON = '[data-testid="aomi-send"]';

/** Starter prompts already handed to the widget, so React Strict Mode cannot send twice. */
const dispatchedPrompts = new Set<string>();

export type AomiStarterPrompt = {
  id: string;
  label: string;
  message: string;
};

/**
 * Aomi's client network list includes Base, not X Layer.
 * The widget is pinned to Base so simulate-before-sign runs on a supported chain.
 * AURA's own X Layer checks are unchanged.
 */
export const AOMI_BASE_CHAIN_ID = base.id;

export const AOMI_STARTER_PROMPTS: AomiStarterPrompt[] = [
  {
    id: 'simulate-usdc',
    label: 'Simulate a Base USDC transfer',
    message:
      'On Base (chain id 8453), simulate this before any signature and explain whether it is safe to sign. Transfer 1 USDC (contract 0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913) from 0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045 to 0x95222290DD7278Aa3Ddd389Cc1E1d165CC4BAfe5. Report the balance changes and gas. Do not request a signature.',
  },
  {
    id: 'explain-approval',
    label: 'Explain an approval in plain language',
    message:
      'Explain this Base USDC approval calldata in plain language before anyone signs it. Token 0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913 on chain id 8453. Calldata: 0x095ea7b30000000000000000000000008391a27f69201f8449c239d1089201a4e8291a27ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff. Who receives the allowance, is it unlimited, and what should I do instead of signing it?',
  },
  {
    id: 'base-gas',
    label: 'Check Base gas and status',
    message:
      'Check Base (chain id 8453) right now. What is the gas price, is the network healthy, and is this a reasonable moment to sign a small USDC transfer? Keep it to a short pre-sign check. Do not request a signature.',
  },
  {
    id: 'base-balance',
    label: 'Check a Base address balance',
    message:
      'Read-only check on Base (chain id 8453): what ETH and USDC (0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913) does 0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045 hold? Summarize the balances. Do not request a signature.',
  },
  {
    id: 'approve-then-transfer',
    label: 'Walk through approve-then-transfer',
    message:
      'Before I sign anything on Base (chain id 8453), walk through an approve of USDC (0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913) followed by a transfer. Flag unlimited allowances, unknown spenders, and drainer patterns in plain language. Do not request a signature.',
  },
];

function optionalEnv(value: string | undefined): string | undefined {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

/** Public guest mode when the optional env vars are left empty. */
export function getAomiWidgetProps(): Pick<
  AomiWidgetProps,
  'agent' | 'baseUrl' | 'clientOptions' | 'wallets' | 'walletFamilies'
> {
  const baseUrl = optionalEnv(import.meta.env.VITE_AOMI_BASE_URL);
  const agent = optionalEnv(import.meta.env.VITE_AOMI_AGENT);
  const apiKey = optionalEnv(import.meta.env.VITE_AOMI_API_KEY);
  const chains: readonly [Chain, ...Chain[]] = [base];

  return {
    ...(baseUrl ? { baseUrl } : {}),
    ...(agent ? { agent } : {}),
    ...(apiKey ? { clientOptions: { apiKey } } : {}),
    walletFamilies: ['evm'],
    wallets: {
      evm: {
        chains,
        appName: 'AURA',
      },
      solana: false,
    },
  };
}

function wait(ms: number) {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

function composerText(editor: HTMLElement): string {
  return (editor.innerText || editor.textContent || '')
    .replaceAll('\u00a0', ' ')
    .replaceAll('\u200b', '')
    .trim();
}

function placeCaret(editor: HTMLElement) {
  const selection = window.getSelection();
  if (!selection) return;
  const range = document.createRange();
  range.selectNodeContents(editor);
  range.collapse(false);
  selection.removeAllRanges();
  selection.addRange(range);
}

/**
 * The widget composer is a contenteditable that only syncs after it is the
 * active editing host. Focus it, insert the prompt, then submit the form.
 */
async function writeComposer(editor: HTMLElement, text: string) {
  editor.focus();
  placeCaret(editor);
  const inserted = document.execCommand('insertText', false, text);
  const visible = composerText(editor);
  if (!inserted || !visible.includes(text.slice(0, 32))) {
    editor.replaceChildren(document.createTextNode(text));
    editor.dispatchEvent(
      new InputEvent('input', {
        bubbles: true,
        cancelable: true,
        inputType: 'insertText',
        data: text,
      })
    );
  }
}

function userMessageCount(root: ParentNode) {
  return root.querySelectorAll(USER_MESSAGE).length;
}

async function waitForUserMessage(root: ParentNode, previousCount: number, ms: number) {
  const deadline = Date.now() + ms;
  while (Date.now() < deadline) {
    if (userMessageCount(root) > previousCount) return true;
    await wait(100);
  }
  return userMessageCount(root) > previousCount;
}

export async function sendAomiComposerMessage(root: ParentNode, text: string): Promise<void> {
  const deadline = Date.now() + 15000;
  let editor: HTMLElement | null = null;

  while (Date.now() < deadline) {
    editor = root.querySelector<HTMLElement>(COMPOSER_INPUT);
    if (editor && editor.getAttribute('contenteditable') !== 'false') break;
    editor = null;
    await wait(120);
  }

  if (!editor) {
    throw new Error('Aomi is still starting. Try the prompt again in a moment.');
  }

  const before = userMessageCount(root);

  editor.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
  editor.focus();
  editor.click();
  await wait(180);

  await writeComposer(editor, text);
  await wait(120);

  const form = editor.closest('form');
  if (form) {
    form.requestSubmit();
  } else {
    root.querySelector<HTMLButtonElement>(SEND_BUTTON)?.click();
  }

  if (await waitForUserMessage(root, before, 2000)) return;

  const stillDrafting = composerText(editor).length > 0;
  if (!stillDrafting) {
    if (await waitForUserMessage(root, before, 4000)) return;
    throw new Error('The prompt left the composer, but Aomi did not show it.');
  }

  editor.focus();
  placeCaret(editor);
  await writeComposer(editor, text);
  await wait(160);
  root.querySelector<HTMLButtonElement>(SEND_BUTTON)?.click();

  if (await waitForUserMessage(root, before, 4000)) return;
  throw new Error('Aomi did not accept that starter prompt.');
}

export function claimPromptDispatch(token: string): boolean {
  if (dispatchedPrompts.has(token)) return false;
  dispatchedPrompts.add(token);
  return true;
}
