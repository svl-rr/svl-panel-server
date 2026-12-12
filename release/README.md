# Panel Server

Web control panels for a model railroad run by [JMRI][]. You draw a track
diagram in [Inkscape][], and it becomes a page that shows turnouts and block
occupancy live and lets you throw turnouts by clicking the track. Any number of
phones, tablets and computers can open the same panel at once and they all stay
in step.

There is nothing to install besides JMRI. The panels are plain SVG files plus
a little JavaScript, served by JMRI's own web server and kept up to date over
JMRI's JSON WebSocket.

This release contains the shared code, a starter template and a few test
panels. It does not contain any complete layout panels: you draw your own.

---

## What you need

- **JMRI** (PanelPro or DecoderPro) with the web server running. Any recent 4.x
  or 5.x release works.
- **Inkscape** 1.x, free from <https://inkscape.org>. You'll draw your panels in it.
- A text editor for the small `.js` file that goes with each panel.
- A modern browser (Chrome, Firefox, Safari, Edge).
- Your turnouts and sensors already defined in JMRI. Panels only talk to JMRI
  objects that exist; they don't create them.

## What's in this release

```
svg/
├── core/                      shared code: don't edit unless you mean to
│   ├── ServerComms.js         talks to JMRI over its JSON WebSocket
│   ├── PanelCommon.js         turnout and sensor behaviour for every panel
│   ├── FieldPanelCommon.js    colours track red/white for sensor state
│   └── TurnoutTester / SensorTester / TurnoutToggler   test panels
└── userPanels/                your panels go here
    ├── Sample.svg / Sample.js a finished example: passing siding, spur, route buttons
    ├── Template.svg           starter panel: copy this to begin
    ├── Template.js            the script that goes with it
    ├── index.html             a list of your panels (edit it)
    └── style.css
```

---

## 1. Install

Install into JMRI's **preferences folder** (also called the *User Files*
location), not into the folder where JMRI itself is installed. The program
folder is replaced whenever you update JMRI; the preferences folder is yours
and is left alone. JMRI's web server also serves everything in it under the
URL path `/prefs/`, so no extra setup is needed.

1. Find the preferences folder. The reliable way on every system is in JMRI:
   **Help ▸ File Locations ▸ User Files Location** (click it to open the
   folder). The usual places are:

   | System | Usual location |
   |---|---|
   | Windows | a folder named `JMRI` under your user folder, often in *Documents* (the JMRI entry in the Start menu also has a **Preferences** shortcut that opens it) |
   | macOS | `~/Library/Preferences/JMRI/` |
   | Linux | `~/.jmri/` (a hidden folder in your home directory) |

2. Copy this release's `svg` folder into that folder, so you end up with
   `.../JMRI/svg/core/` and `.../JMRI/svg/userPanels/`.
3. In JMRI, open **Preferences ▸ Web Access** (or **Start Up**) and make sure
   the web server is started, then note its port. The default is 12080.
4. Restart JMRI if you changed the preferences.

Then open this in a browser, using your JMRI computer's name or address:

```
http://localhost:12080/prefs/svg/userPanels/index.html
```

Click **Template**. At the bottom left the panel's status line should read
**Panel Ready (Connected)**. If it says *disconnected*, JMRI's web server isn't
reachable from that browser; see [Troubleshooting](#troubleshooting).

> The panels connect back to whatever host and port the page came from, so
> there is nothing to configure for the address. HTTPS and reverse proxies work
> too, as long as the proxy passes WebSocket connections under `/json/`.

## 2. Tell the panels how your JMRI objects are named

Open `svg/core/PanelCommon.js` and look near the top:

```js
var PANEL_TURNOUT_OBJID_PREFIX = "TO";    // what you type in Inkscape
var JMRI_TURNOUT_OBJID_PREFIX = "NT";     // the JMRI system name prefix
var PANEL_SENSOR_OBJID_PREFIX = "block";
var JMRI_SENSOR_OBJID_PREFIX = "LS";
```

A turnout drawn as `TO12` is sent to JMRI as the turnout whose system name is
`JMRI_TURNOUT_OBJID_PREFIX + "12"`, which is `NT12` as shipped. A block
drawn with class `block7` watches the sensor named `LS7`.

**Change the two `JMRI_` values to match your own system names.** Look at
**Tools ▸ Tables ▸ Turnouts** and **Sensors** in JMRI. For example:

| Your JMRI turnouts look like | Set `JMRI_TURNOUT_OBJID_PREFIX` to |
|---|---|
| `NT12` (NCE) | `"NT"` |
| `LT12` (LocoNet) | `"LT"` |
| `IT12` (Internal) | `"IT"` |

and likewise for sensors (`LS7`, `IS7`, `NS7`, …). The number after the prefix
is what you put in Inkscape. Leave the `PANEL_` values alone unless you want
different names in your drawings.

You can test this before drawing anything: open
`http://localhost:12080/prefs/svg/core/TurnoutTester.svg`, enter a turnout number
and throw it. If the right turnout moves, your prefix is correct.

---

## 3. Create a panel in Inkscape

### Look at the sample first

`Sample.svg` (with `Sample.js`) is a small finished panel: a main line with a
passing siding and a spur, three turnouts, six blocks and four route buttons.
Open it in a browser to see how a working panel behaves, then open it in
Inkscape and look at the XML Editor (Ctrl+Shift+X) to see the ids, classes and
`onclick` settings this guide describes. It expects JMRI turnouts numbered 1-3
and sensors numbered 1-6; anything missing is just ignored.

### Start from the template

1. In `svg/userPanels/`, copy `Template.svg` to a new name, such as
   `Yard.svg`, and copy `Template.js` to `Yard.js`. (Keep the pair's names
   matching; it makes things easy to follow.)
2. Open `Yard.svg` in Inkscape.
3. Open **Edit ▸ XML Editor** (Ctrl+Shift+X). Find the `<script>` element whose
   `id` is `script_panelSpecific` and change its `xlink:href` from
   `Template.js` to `Yard.js`.
4. Open the **Layers and Objects** panel (Ctrl+Shift+L). You'll see the layers
   described below.

Always edit the file in Inkscape's native **Inkscape SVG** format (the default
when you press Ctrl+S). Don't use *Save As ▸ Plain SVG* or *Optimized SVG*;
they can strip the scripts and event handlers the panel needs.

### Set up the page

- **Document Properties** (Ctrl+Shift+D): pick a size that fits your screen.
  Units in pixels. Turn the grid on and set it to **10 px** with a major line
  every 4. Turnouts and track snap together best on a 10 px grid.
- Colour the `Background` layer's rectangle however you like. The panel turns
  it dark red while it is disconnected from JMRI and restores your colour when
  it reconnects, so keep the rectangle's id as `panelBackground` and give it a
  solid fill.
- Type the panel's name into the title text. `panelTitle` and `panelStatus` must each stay a single line of text (a text object with one `tspan` inside); don't convert them to paths or flowed text.

### The layers

The template has these layers. Draw your track in the matching one.

| Layer id | What goes in it |
|---|---|
| `backgroundLayer` | The background rectangle (`panelBackground`). |
| `textLayer` | The title (`panelTitle`) and the status line (`panelStatus`). |
| `industrialTrackLayer` | Track that is always live: yards, industries, sidings. |
| `mainlineTrackLayer` | Track that can be locked out (see *Locking the mainline*). If you don't use that feature, draw everything here or in the industrial layer; either works, but this layer must exist. |
| `mainlinePanelLinkLayer` | Links to other panels along the mainline. |
| `industrialPanelLinkLayer` | Links to other panels that are always live. |
| `trackNameLayer` | Labels for tracks. |

You can add more layers for your own use. These ones must not be deleted or
renamed, and `mainlineLockedGroup`, `panelStatus` and `panelTitle` must stay
as well. A panel that is missing one of them fails to start.

**Setting an id in Inkscape:** select the object, open **Object ▸ Object
Properties** (Ctrl+Shift+O), type the id and press **Set**. For layers,
use the XML Editor. Inkscape's own "Label" is not the id and means nothing to
the panel.

### Draw plain track

Draw track with the pen or line tool as stroked paths with no fill, in a heavy
stroke (the template uses 10 px, white). Plain track needs no id and does
nothing when clicked. It only needs an id or class if it shows block
occupancy.

### Show block occupancy

Occupancy comes from JMRI **sensors**. To make a stretch of track follow a
sensor:

1. Select the track path(s).
2. In Object Properties, set **Class** to `block` followed by the sensor's number.
   For sensor `LS7` use `block7`. (In the XML Editor the attribute is `class`.)

The track is white when the sensor is inactive and red when it's active. Give
several track pieces the same class and they change together, so one block can
span many pieces.

Use a solid stroke colour for these paths; the panel changes the stroke only.

### Draw a turnout

A turnout is **one group containing exactly two paths**, one for each route.
This is the part that has to be exactly right:

1. Draw the **normal** (straight) route as a path, and the **reverse**
   (diverging) route as another path. Both should start at the same point
   (the points) so they look like a real turnout.
2. Give them ids built from the turnout number, then a dot, then the route:
   - `TO12.N` for the normal route of turnout 12
   - `TO12.R` for the reverse route of turnout 12
3. Select both paths and group them (Ctrl+G). The group must contain nothing else.
4. On **each** of the two paths set the `onclick` attribute to
   `turnoutSegmentClicked(evt.currentTarget.id)` (Object Properties ▸
   Interactivity ▸ onclick). The panel fixes this itself if you forget but
   logs a warning to the browser console.
5. Set the style so the two paths are stacked correctly: **the path drawn
   first in the group (underneath) is the faded one, with `opacity:0.25`; the
   one on top is solid.** The route on top is the one currently set. The panel
   changes the opacities and reorders the pair itself as the turnout moves, so
   you only need to get the starting arrangement right. (Object ▸ Raise/Lower
   reorders them in Inkscape.)

Points to know:

- Use a *different* number for every physical turnout, and the number must
  match the end of your JMRI turnout's system name (see step 2 above).
- Two motors that throw together, such as a crossover, can share a number with a
  letter on the end: `TO20A.N`, `TO20B.N`. They are thrown as one turnout
  (number 20) and the panel keeps both drawn pieces in step.
- You may draw the same turnout number more than once on a panel; they stay
  in step.
- Clicking either route throws the turnout to that route; clicking the route
  that is already set flips it.

### Draw a route button (a "path")

A path throws several turnouts with one click, for example to line a route into
a siding.

1. Put a function in your panel's `.js` file. Each entry is a turnout id as
   above, written `"TO<number>.N"` or `"TO<number>.R"`:

   ```js
   function MainToSidingPath()
   {
       executePathArray(["TO12.R", "TO13.N"]);
   }
   ```

2. In Inkscape, select the track or a text label to act as the button and set
   its `onclick` attribute to `MainToSidingPath()`.

Anything with an `onclick` set (other than the turnout handler) is shown with a
pointer cursor when you hover over it. Put the label in a transparent
rectangle if the text is hard to click.

Do the same for any function in the `.js` file. Keep `panelInitPreSocket()` in
there too, even if empty; the panel will not start without it.

### Link to other panels

In the link layers, make a text object, then wrap it in a link: right-click it
▸ **Create Link**, and set the link's **Href** to the other panel's file name
(for example `Yard.svg`). Set the text in italics so people know it's a link.
Panels in the same folder only need the file name.

Users can switch the links off for fixed display panels (for example a screen
mounted at a station) by setting the browser cookies listed in
`core/PanelCommon.js` (`disableMainlinePanelLinks`,
`disableIndustrialPanelLinks`).

### Locking the mainline (optional)

If you want a dispatcher to freeze the mainline so operators can't throw
turnouts, create a JMRI **memory** called `MAINLINE_LOCKED` and set its value to
`true`. Every panel then fades `mainlineTrackLayer`, ignores clicks on it,
and shows the `mainlineLockedGroup` text. Set it back to anything else to
unlock. If you never create this memory, nothing changes and you can ignore this.

---

## 4. Add the panel to the index

Open `userPanels/index.html` in a text editor and add a line:

```html
<li><a href="Yard.svg">Yard</a></li>
```

Open the panel in a browser and check:

1. The status line ends in `(Connected)`.
2. Each turnout shows the position JMRI says it is in. Throw it in JMRI and the
   panel follows; click it on the panel and JMRI follows.
3. Each block turns red when its sensor goes active. (Toggle a sensor from
   **Tools ▸ Tables ▸ Sensors** to test.)

Reload the page after every change in Inkscape. Browsers keep old copies of
scripts, so if a code change seems ignored, do a hard reload (Ctrl/Cmd+Shift+R).

## Troubleshooting

| Symptom | Likely cause |
|---|---|
| The status line says *Disconnected* | JMRI's web server isn't running or can't be reached from this browser; check the port, and that a firewall isn't blocking it. A page opened straight from disk (`file://`) tries `localhost:3000`; serve it from JMRI instead. |
| The panel is blank, or shows *Panel not initialized* | A script failed. Open the browser's developer console (F12) and read the first error. Usually a missing `panelInitPreSocket`, or a required id (`mainlineTrackLayer`, `mainlineLockedGroup`, `panelStatus`, `panelTitle`) was renamed. |
| A turnout doesn't move or JMRI says it doesn't exist | The id's number doesn't match a JMRI turnout, or `JMRI_TURNOUT_OBJID_PREFIX` doesn't match your system. Test it with `TurnoutTester.svg`. |
| A turnout is drawn but ignored | It isn't a group of exactly two paths, the two ids differ in more than the final `N`/`R`, or the ids don't start with `TO` and a number. The console says which. |
| A turnout looks backwards | The two paths are stacked the wrong way; swap them with Raise/Lower. Or the normal and reverse ids are swapped. |
| Track never turns red | The class isn't `block` + number, the number doesn't match a JMRI sensor, `JMRI_SENSOR_OBJID_PREFIX` is wrong, or `FieldPanelCommon.js` isn't loaded by your panel. Test with `SensorTester.svg`. |
| Scripts are missing after I saved | The file was saved as Plain or Optimized SVG. Re-copy `Template.svg` and redo, saving as Inkscape SVG. |

The browser console (F12 ▸ Console) is the quickest way to see what a panel is
doing. The panel reports each sensor and turnout it watches, and warns when
something in the drawing isn't quite right.

## Updating

Replace the files in `svg/core/` with the new release's. Your panels are in
`userPanels/` and aren't touched. Re-apply your two `JMRI_..._PREFIX` edits in
`PanelCommon.js` afterwards.

## License

MIT; see `LICENSE`. Originally developed by the Silicon Valley Lines Model
Railroad Club.

[JMRI]: https://www.jmri.org/
[Inkscape]: https://inkscape.org/
