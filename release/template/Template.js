// Panel-specific script for Template.svg.
//
// PanelCommon.js calls panelInitPreSocket() once, after the SVG has loaded and
// before the panel connects to JMRI. Put one-time setup here. It must exist,
// even if it is empty, or the panel refuses to start.
function panelInitPreSocket(evt)
{
}

// A "path" is a function that throws a set of turnouts. Wire one to a piece of
// track or a text label with onclick="MainToSidingPath()" (Inkscape: right-click
// the object > Object Properties > Interactivity > onclick).
//
// Each entry is "TO" + turnout number + "." + N (normal) or R (reverse).
function MainToSidingPath()
{
    executePathArray(["TO1.R"]);
}

function MainStraightPath()
{
    executePathArray(["TO1.N"]);
}
