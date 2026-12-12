// Panel-specific script for Sample.svg. See Template.js for the basics.

// Required, even if empty.
function panelInitPreSocket(evt)
{
}

// Route buttons. Each throws a set of turnouts in one click. The entries are
// "TO" + turnout number + ".N" (normal) or ".R" (reverse).

// Send a train from the main onto the passing siding.
function MainToSidingPath()
{
    executePathArray(["TO1.R", "TO2.R"]);
}

// Line both ends back up for the main.
function SidingToMainPath()
{
    executePathArray(["TO1.N", "TO2.N"]);
}

function IntoSpurPath()
{
    executePathArray(["TO3.R"]);
}

function SpurToMainPath()
{
    executePathArray(["TO3.N"]);
}
