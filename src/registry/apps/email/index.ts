import { defineApp } from '../../types';
import { emailSchema, type EmailProps } from './schema';
import { composeState, emailLayout, isComposeTarget } from './layout';
import { Email } from './Email';
import { PALETTES } from './styles';

export default defineApp<EmailProps>({
  id: 'email',
  label: 'Email',
  modes: ['perfect'],
  styles: [
    { id: 'light', label: 'Light' },
    { id: 'dark', label: 'Dark' },
  ],
  schema: emailSchema,
  defaultProps: {
    appName: 'Postling',
    account: 'you@example.com',
    composeOpen: false,
    inbox: [
      { from: 'Sam Patel', subject: 'Plugin review notes', preview: 'Had a look at the settings screen and a couple of things…', time: '09:12', unread: true },
      { from: 'Meetup crew', subject: 'January meetup: speakers wanted', preview: 'We have two slots left for lightning talks…', time: '08:47', unread: true },
      { from: 'Hosting', subject: 'Your backup finished', preview: 'The nightly backup of example.com completed…', time: 'Yesterday', unread: false },
      { from: 'Alex Morgan', subject: 'Re: Video collab?', preview: 'Sounds great, Thursday works for me…', time: 'Yesterday', unread: false },
      { from: 'Newsletter', subject: 'This week in WordPress', preview: 'Release candidates, a new block, and more…', time: 'Mon', unread: false },
    ],
    openBody:
      'Hi,\n\nHad a look at the settings screen and a couple of things stood out. The schedule picker defaults to UTC, which caught me out, and the save button sits below the fold on smaller screens.\n\nHappy to jump on a call if that helps.\n\nSam',
    openAddress: 'sam@example.com',
  },
  targets: [
    { name: 'composeButton', kind: 'button', label: 'Compose button' },
    { name: 'toField', kind: 'text-input', label: 'To field' },
    { name: 'subjectField', kind: 'text-input', label: 'Subject field' },
    { name: 'bodyField', kind: 'text-input', label: 'Message body' },
    { name: 'sendButton', kind: 'button', label: 'Send button' },
    { name: 'composeWindow', kind: 'region', label: 'Compose window' },
    { name: 'messageList', kind: 'region', label: 'Message list' },
    { name: 'readingPane', kind: 'region', label: 'Open message' },
  ],
  layout: emailLayout,
  caretColour: (style) => PALETTES[style]?.accent ?? PALETTES.light.accent,
  // No caret in a compose window that has closed.
  caretHidden: (props, state, target) => isComposeTarget(target) && !composeState(props, state).open,
  Component: Email,
});
