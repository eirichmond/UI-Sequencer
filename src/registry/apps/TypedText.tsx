import React from 'react';
import { textBoxView, textCss, type TextStyle } from '../../text/layout';

/**
 * Typed text inside a text input, positioned by the caller. Lines come from
 * the same layout the caret uses (textBoxView), so text and caret always agree.
 * Shows the placeholder while empty.
 */
export const TypedText: React.FC<{
  text: string;
  style: TextStyle;
  box: { w: number; h: number };
  colour: string;
  placeholder?: string;
  placeholderColour?: string;
}> = ({ text, style, box, colour, placeholder, placeholderColour }) => {
  if (!text) return placeholder ? <div style={{ ...textCss(style), color: placeholderColour ?? colour }}>{placeholder}</div> : null;
  const view = textBoxView(text, style, box);
  return (
    <>
      {view.lines.map((line, i) => (
        <div key={i} style={{ ...textCss(style), position: 'absolute', left: 0, top: i * style.lineHeight - view.scrollY, color: colour }}>
          {line.text}
        </div>
      ))}
    </>
  );
};
