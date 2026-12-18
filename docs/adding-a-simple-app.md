# Adding a Simple app

A Simple app is a screenshot of an app with named hotspots drawn on it: a text
input to type into, buttons to press, a region where chat messages appear, a
region that scrolls. It's built in the editor's hotspot editor and saved as
data, so it needs no code. The sample app **Inkwell**
(`library/screenshot-apps/inkwell/`) was made this way, and this walkthrough
follows how it was built.

Use a Perfect app instead (see `adding-a-perfect-app.md`) when you need text
that stays sharp at very high zoom.

## 1. Take the screenshot

- Capture just the app's window (on a Mac, ⇧⌘4 then Space, then click the
  window), or a crop of it. A Retina capture (pixel ratio 2) gives you twice the
  zoom before it goes soft.
- Clear the input you'll type into, so it shows its placeholder, and remove
  anything personal.
- Use an invented app name and no real logos, as with the Perfect apps.
- For a dark style, take a second screenshot of the same window in dark mode,
  at the same size.
- For something that scrolls, take a tall capture (a full-page screenshot) and
  set the visible height in step 3.

## 2. Open the hotspot editor

In the panel, under **Selected sequence → App**, choose **+ New Simple app from
screenshots…**.

If you're making a screenshot version of one of the coded apps, select a
sequence that uses that app and click **Make a Simple version from
screenshots** instead. That starts with the coded app's target names
(`promptInput`, `sendButton`, `messageList` for the AI chat), so existing
sequences work with either mode.

## 3. App settings

- **Name**: shown in the app picker and the menu bar (Inkwell).
- **Id (folder name)**: lower case and dashes (`inkwell`). It becomes the
  folder in `library/screenshot-apps/` and the `appId` in projects.
- **Screenshots**: drop the image onto the editor or click to choose one. Use
  **Add a style** for the dark version.
- **Pixel ratio**: 2 for a Retina capture.
- **Draw a window frame around it**: leave it off if the screenshot already
  includes the window's title bar.
- **Visible height (px)**: only for a tall capture. Set it to how much of the
  screenshot the window shows, and the rest can be scrolled.

## 4. Draw the hotspots

Drag on the screenshot to draw a hotspot. Drag a hotspot to move it, drag its
handles to resize it, and press Delete to remove it. For each one, set
**Name** (the target name you'll pick in actions) and **Kind**:

| Kind | Use it for | Settings |
| --- | --- | --- |
| **Text input** | A box you'll type into | Font size, weight, text colour (**Pick** samples it from the screenshot), line height, padding. Draw the hotspot over the whole box, then set the padding so the sample text sits where real text would. **Draw placeholder area** covers the screenshot's placeholder text once typing starts. Pick its cover colour from the box's background. |
| **Button** | Anything you'll click | **When pressed**: darken, lighten or none. Radius, so the pressed tint follows the button's shape. |
| **Region** | Somewhere to point the cursor or camera | Tick **Show chat messages here** to make it the message list, then set your bubble, reply bubble, text colours and spacing. The background covers the screenshot's own messages once a new one appears. |
| **Scrollable** | Content that scrolls | Needs a tall screenshot and a visible height (step 3). |

Inkwell has four: `promptInput` (text input), `sendButton` (button),
`messageList` (region with chat messages) and `threadList` (scrollable).

Typed text is always drawn in Inter, because the caret's position is measured
from Inter's character widths. Match the size and weight to the screenshot and
it reads as the app's own text.

## 5. Check and save

- **To fix before saving** lists anything missing, such as a hotspot with no
  name or two hotspots with the same name. **Save app** stays disabled until
  it's empty.
- **Resolution check** shows the largest zoom that stays sharp at 1080p and 4K.
  Beyond that the screenshot is upscaled and looks soft. The export dialog
  warns about this too.

Click **Save app**. It writes:

```
library/screenshot-apps/<id>/app.json      the hotspots and settings
library/screenshot-apps/<id>/<style>-<hash>.png
```

Image files are named by their content, so replacing a screenshot never leaves
a stale copy cached. Commit the folder to keep the app.

## 6. Use it

The app is now in the picker. Add actions exactly as for a Perfect app: a
cursor-move to `promptInput`, a click, a type-text with the camera following
the caret, a click on `sendButton`, then a chat-message for the reply. If the
app also exists as a coded app, the **Perfect / Simple** toggle switches
between them.

To edit it later, select a sequence that uses it and click **Edit hotspots
for \<name\>**.

## Limits

- Screenshots have a fixed number of pixels. A Retina capture shown full-window
  is roughly 1.5 to 1.8 screenshot pixels per desktop pixel, so close zooms at
  4K will be soft. The resolution check tells you where the line is.
- Only text inputs, buttons, chat regions and scrolling come alive. Anything
  else in the screenshot stays as it was captured.
