import React from 'react';
import type { AppRenderProps, Rect } from '../../types';
import { TypedText } from '../TypedText';
import { textCss } from '../../../text/layout';
import { BrowserFrame } from '../browser/BrowserFrame';
import { pageLocal } from '../browser/chrome';
import { SiteMark, WP } from '../wp/common';
import {
  ADMIN_BAR_H,
  CLOSED_SECTION_H,
  MENU,
  MENU_AFTER,
  MENU_ITEM_H,
  MENU_W,
  SEARCH_TEXT,
  SUBMENU,
  SUBMENU_ITEM_H,
  TITLE_TEXT,
  UPLOAD_SECTION_H,
  wpPluginsRects,
  wpPluginsState,
} from './layout';
import type { WpPluginCard, WpPluginsProps } from './schema';

/** Rough line icons for the admin menu (not the real icon font). */
const MENU_ICONS: Record<string, string> = {
  Dashboard: 'M4 16a8 8 0 1 1 16 0 M12 16l4-5',
  Posts: 'M14 4l6 6-8 8H6v-6z M4 20l4-4',
  Media: 'M4 6h12v10H4z M8 20h12V10',
  Pages: 'M6 3h12v18H6z M9 8h6 M9 12h6 M9 16h4',
  Comments: 'M4 5h16v11H9l-5 4z',
  Appearance: 'M14 4l6 6-9 9-6 1 1-6z',
  Plugins: 'M9 3v5 M15 3v5 M6 8h12v4a6 6 0 0 1-12 0z M12 18v3',
  Users: 'M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6z M3 20a6 6 0 0 1 12 0 M17 11a3 3 0 1 0 0-6 M21 20a6 6 0 0 0-4-5.6',
  Tools: 'M14 6a4 4 0 0 0 5 5l-9 9-4-4 9-9z',
  Settings: 'M4 7h10 M18 7h2 M4 17h4 M12 17h8 M16 5v4 M10 15v4',
  'Collapse Menu': 'M15 6l-6 6 6 6',
};

const Glyph: React.FC<{ d: string; colour: string; size?: number }> = ({ d, colour, size = 22 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden style={{ flexShrink: 0 }}>
    <path d={d} fill="none" stroke={colour} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/** Soft tiles with dark initials: flat pastel areas survive 4:2:0 video encoding far better than saturated ones. */
const ICON_COLOURS = [
  ['#ebe4fb', '#4b2a9e'],
  ['#fbe3e6', '#9e1f33'],
  ['#dff4f1', '#11685e'],
  ['#fcefd9', '#8a5300'],
] as const;
const initials = (s: string) =>
  s
    .split(/[^A-Za-z0-9]+/)
    .filter(Boolean)
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

const button = (primary: boolean, pressed: boolean): React.CSSProperties => ({
  boxSizing: 'border-box',
  borderRadius: 3,
  border: `1px solid ${WP.accent}`,
  background: primary ? (pressed ? WP.accentDark : WP.accent) : pressed ? '#eef1fd' : WP.white,
  color: primary ? WP.white : WP.accent,
  fontSize: 17,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
});

const Stars: React.FC = () => (
  <div style={{ display: 'flex', gap: 3 }}>
    {[0, 1, 2, 3, 4].map((i) => (
      <Glyph key={i} d="M12 4l2.4 5 5.4.6-4 3.7 1.1 5.4L12 16l-4.9 2.7 1.1-5.4-4-3.7 5.4-.6z" colour={WP.star} size={22} />
    ))}
  </div>
);

const Card: React.FC<{
  plugin: WpPluginCard;
  index: number;
  rect: Rect;
  install: Rect;
  at: (r: Rect) => React.CSSProperties;
  installed: boolean;
  pressed: boolean;
}> = ({ plugin, index, rect, install, at, installed, pressed }) => (
  <>
    <div style={{ ...at(rect), boxSizing: 'border-box', background: WP.white, border: `1px solid ${WP.borderLight}`, overflow: 'hidden' }}>
      <div
        style={{
          position: 'absolute',
          left: 24,
          top: 26,
          width: 128,
          height: 128,
          borderRadius: 10,
          background: ICON_COLOURS[index % ICON_COLOURS.length][0],
          color: ICON_COLOURS[index % ICON_COLOURS.length][1],
          fontSize: 48,
          fontWeight: 700,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {initials(plugin.name)}
      </div>
      <div
        style={{
          position: 'absolute',
          left: 176,
          top: 22,
          width: rect.w - 176 - 24 - 124 - 18,
          fontSize: 22,
          lineHeight: '30px',
          fontWeight: 600,
          color: WP.accent,
        }}
      >
        {plugin.name}
      </div>
      <div style={{ position: 'absolute', right: 24, top: 80, fontSize: 17, color: WP.accent }}>More Details</div>
      <div style={{ position: 'absolute', left: 176, right: 24, top: 104, height: 81, overflow: 'hidden', fontSize: 17, lineHeight: '27px', color: WP.text }}>
        {plugin.description}
      </div>
      <div style={{ position: 'absolute', left: 176, top: 196, fontSize: 17, fontStyle: 'italic', color: WP.text }}>
        By <span style={{ color: WP.accent }}>{plugin.author}</span>
      </div>
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: 250,
          bottom: 0,
          background: WP.footer,
          borderTop: `1px solid ${WP.borderLight}`,
          padding: '18px 24px',
          boxSizing: 'border-box',
          fontSize: 17,
          lineHeight: '26px',
          color: WP.text,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Stars />
          <span>(0)</span>
        </div>
        <div style={{ marginTop: 8 }}>{plugin.installs} Active Installations</div>
        <div style={{ position: 'absolute', right: 24, top: 18, textAlign: 'right' }}>
          <div>
            <b>Last Updated:</b> {plugin.updated}
          </div>
          <div style={{ marginTop: 8 }}>
            <span style={{ color: WP.success }}>✓</span> <b>Compatible</b> with your version
          </div>
        </div>
      </div>
    </div>
    <div style={{ ...at(install), ...button(installed, pressed) }}>{installed ? 'Activate' : 'Install now'}</div>
  </>
);

/** A rough WordPress-style Add Plugins screen inside the browser. */
export const WpPlugins: React.FC<AppRenderProps<WpPluginsProps>> = ({ props, style, state, layout }) => {
  const r = wpPluginsRects(props);
  const t = layout.targets;
  const s = wpPluginsState(props, state);
  const at = (rect: Rect) => pageLocal(rect, r.window);
  // The cards move with the panel as it opens and closes.
  const shift = (s.uploadOpen ? UPLOAD_SECTION_H : CLOSED_SECTION_H) - (props.uploadOpen ? UPLOAD_SECTION_H : CLOSED_SECTION_H);
  const down = (rect: Rect): Rect => ({ ...rect, y: rect.y + shift });
  const pressed = (n: string) => state.pressed === n;
  const barText: React.CSSProperties = { fontSize: 16, color: WP.menuText, display: 'flex', alignItems: 'center', gap: 8 };
  const pluginsItem = t.pluginsMenu;
  const afterY = pluginsItem.y + MENU_ITEM_H + SUBMENU.length * SUBMENU_ITEM_H + 12;
  const searchFocused = state.focused === 'searchField';

  return (
    <BrowserFrame
      chrome={props}
      tabTitle={layout.title}
      favicon={<SiteMark size={16} colour={WP.text} />}
      pageBackground={WP.bg}
      style={style}
      state={state}
      layout={layout}
    >
      {/* Admin bar */}
      <div style={{ position: 'absolute', left: 0, top: 0, right: 0, height: ADMIN_BAR_H, background: WP.adminBar, display: 'flex', alignItems: 'center', gap: 26, padding: '0 12px' }}>
        <SiteMark size={26} colour="#a7aaad" />
        <div style={barText}>
          <Glyph d="M4 11l8-7 8 7v9H4z M10 20v-5h4v5" colour={WP.menuText} size={20} />
          {props.siteName}
        </div>
        <div style={barText}>
          <Glyph d="M20 12a8 8 0 1 1-2.3-5.6 M20 4v5h-5" colour={WP.menuText} size={20} />1
        </div>
        <div style={barText}>
          <Glyph d="M4 5h16v11H9l-5 4z" colour={WP.menuText} size={20} />0
        </div>
        <div style={barText}>
          <Glyph d="M12 5v14 M5 12h14" colour={WP.menuText} size={20} />
          New
        </div>
        <div style={{ ...barText, marginLeft: 'auto' }}>
          Howdy, {props.username}
          <div style={{ width: 24, height: 24, borderRadius: 12, background: '#8c8f94' }} />
        </div>
      </div>

      {/* Admin menu */}
      <div style={{ position: 'absolute', left: 0, top: ADMIN_BAR_H, bottom: 0, width: MENU_W, background: WP.menu }} />
      {MENU.map((m, i) => {
        const rect = r.menuItem(i, m.gaps);
        const active = m.label === 'Plugins';
        return (
          <div
            key={m.label}
            style={{
              ...at(rect),
              background: active ? WP.accent : undefined,
              color: WP.menuText,
              fontSize: 17,
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              paddingLeft: 12,
              boxSizing: 'border-box',
            }}
          >
            <Glyph d={MENU_ICONS[m.label]} colour={WP.menuText} />
            {m.label}
          </div>
        );
      })}
      <div
        style={{
          ...at({ x: pluginsItem.x, y: pluginsItem.y + MENU_ITEM_H, w: MENU_W, h: SUBMENU.length * SUBMENU_ITEM_H + 12 }),
          background: WP.submenu,
        }}
      >
        {SUBMENU.map((label, i) => (
          <div
            key={label}
            style={{
              position: 'absolute',
              left: 14,
              top: 6 + i * SUBMENU_ITEM_H,
              height: SUBMENU_ITEM_H,
              display: 'flex',
              alignItems: 'center',
              fontSize: 16,
              color: i === 1 ? WP.white : WP.submenuText,
              fontWeight: i === 1 ? 600 : 400,
            }}
          >
            {label}
          </div>
        ))}
      </div>
      {MENU_AFTER.map((label, i) => (
        <div
          key={label}
          style={{
            ...at({ x: pluginsItem.x, y: afterY + i * MENU_ITEM_H, w: MENU_W, h: MENU_ITEM_H }),
            color: WP.menuText,
            fontSize: 17,
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            paddingLeft: 12,
            boxSizing: 'border-box',
          }}
        >
          <Glyph d={MENU_ICONS[label]} colour={WP.menuText} />
          {label}
        </div>
      ))}

      {s.installed ? (
        <>
          <div style={{ ...at(r.resultTitle), ...textCss(TITLE_TEXT), color: WP.text, whiteSpace: 'nowrap' }}>
            Installing plugin from uploaded file: {props.zipFile}
          </div>
          <div style={{ ...at({ ...r.resultTitle, y: r.resultTitle.y + 64, h: 96 }), fontSize: 17, lineHeight: '32px', color: WP.text }}>
            <div>Unpacking the package…</div>
            <div>Installing the plugin…</div>
            <div>Plugin installed successfully.</div>
          </div>
          <div style={{ ...at(t.activatePluginButton), ...button(true, pressed('activatePluginButton')) }}>Activate Plugin</div>
          <div
            style={{
              ...at({ ...t.activatePluginButton, x: t.activatePluginButton.x + t.activatePluginButton.w + 20, w: 300 }),
              fontSize: 17,
              color: WP.accent,
              textDecoration: 'underline',
              display: 'flex',
              alignItems: 'center',
            }}
          >
            Go to Plugin Installer
          </div>
        </>
      ) : (
        <>
          <div style={{ ...at(r.title), ...textCss(TITLE_TEXT), color: WP.text }}>Add Plugins</div>
          <div
            style={{
              ...at(r.uploadButton),
              ...button(false, pressed('uploadPluginButton')),
              border: `2px solid ${WP.accent}`,
              fontWeight: 500,
            }}
          >
            Upload Plugin
          </div>

          {s.uploadOpen ? (
            <>
              <div style={{ ...at(r.uploadText), fontSize: 21, color: WP.muted, textAlign: 'center' }}>
                If you have a plugin in a .zip format, you may install or update it by uploading it here.
              </div>
              <div style={{ ...at(r.box), boxSizing: 'border-box', background: WP.footer, border: `1px solid ${WP.border}` }} />
              <div
                style={{
                  ...at(r.browseButton),
                  boxSizing: 'border-box',
                  border: '1px solid #8c8f94',
                  borderRadius: 5,
                  background: pressed('browseButton') ? '#dcdcde' : '#e9e9ed',
                  fontSize: 18,
                  color: WP.text,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                Browse…
              </div>
              <div
                style={{
                  ...at({ x: r.browseButton.x + r.browseButton.w + 12, y: r.browseButton.y, w: 260, h: r.browseButton.h }),
                  fontSize: 18,
                  color: WP.text,
                  display: 'flex',
                  alignItems: 'center',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                }}
              >
                {s.fileChosen ? props.zipFile : 'No file selected.'}
              </div>
              <div
                style={{
                  ...at(r.installNow),
                  ...(s.fileChosen
                    ? button(true, pressed('installNowButton'))
                    : { ...button(false, false), borderColor: WP.borderLight, color: WP.disabledText, background: WP.footer }),
                }}
              >
                Install now
              </div>
            </>
          ) : null}

          <div style={{ ...at(down(r.intro)), fontSize: 17, lineHeight: '26px', color: WP.text, whiteSpace: 'nowrap' }}>
            Plugins extend and expand what your site can do. Install them from the directory below, or upload a .zip with the button above.
          </div>
          <div style={{ ...at(down(r.filter)), boxSizing: 'border-box', background: WP.white, border: `1px solid ${WP.borderLight}` }}>
            {['Featured', 'Popular', 'Recommended', 'Favourites'].map((tab, i) => (
              <div
                key={tab}
                style={{
                  position: 'absolute',
                  left: 28 + [0, 112, 220, 376][i],
                  top: 0,
                  height: r.filter.h - 2,
                  display: 'flex',
                  alignItems: 'center',
                  fontSize: 17,
                  color: i === 0 ? WP.text : WP.muted,
                  borderBottom: i === 0 ? `4px solid ${WP.accent}` : undefined,
                  boxSizing: 'border-box',
                  paddingTop: i === 0 ? 4 : 0,
                }}
              >
                {tab}
              </div>
            ))}
          </div>
          <div
            style={{
              ...at(down({ ...r.searchBox, x: r.searchBox.x - 140, w: 130 })),
              fontSize: 17,
              color: WP.muted,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'flex-end',
            }}
          >
            Search Plugins
          </div>
          <div
            style={{
              ...at(down(r.searchBox)),
              boxSizing: 'border-box',
              border: `${searchFocused ? 2 : 1}px solid ${searchFocused ? WP.accent : '#8c8f94'}`,
              borderRadius: 4,
              background: WP.white,
            }}
          />
          <div style={{ ...at(down(t.searchField)), overflow: 'hidden' }}>
            <TypedText text={state.inputs.searchField ?? ''} style={SEARCH_TEXT} box={t.searchField} colour={WP.text} />
          </div>
          <div
            style={{
              ...at(down(r.keyword)),
              boxSizing: 'border-box',
              border: '1px solid #8c8f94',
              borderRadius: 4,
              background: WP.white,
              fontSize: 17,
              color: WP.text,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '0 12px',
            }}
          >
            Keyword
            <Glyph d="M6 9l6 6 6-6" colour={WP.text} size={16} />
          </div>
          {props.plugins.slice(0, 4).map((plugin, i) => {
            const rect = down(r.card(i));
            const install = r.installButton(rect);
            const name = i < 2 ? `installButton${i + 1}` : '';
            return (
              <Card
                key={i}
                plugin={plugin}
                index={i}
                rect={rect}
                install={install}
                at={at}
                installed={i < 2 && s.cardInstalled[i]}
                pressed={!!name && pressed(name)}
              />
            );
          })}
        </>
      )}
    </BrowserFrame>
  );
};
