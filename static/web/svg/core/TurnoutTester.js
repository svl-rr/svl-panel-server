function panelInitPreSocket(evt)
{
}

function oneAtATimeStartClick()
{
    promptAndSetField("oneAtATimeStart");
    
    setSVGText("oneAtATimeCurrent", getDCCAddr(getSVGText("oneAtATimeStart")));
}

function oneAtATimeEndClick()
{
    promptAndSetField("oneAtATimeEnd");
}

function oneAtATimeNextClick()
{
    var startValue = Number(getDCCAddr(getSVGText("oneAtATimeStart")));
    var currentValue = Number(getDCCAddr(getSVGText("oneAtATimeCurrent")));
    var endValue = Number(getDCCAddr(getSVGText("oneAtATimeEnd")));
    
    startValue = clampNumber(startValue, 1, 2044);
    currentValue = clampNumber(currentValue, 1, 2044);
    endValue = clampNumber(endValue, 1, 2044);
    
    if(endValue > startValue)
    {
        if((currentValue >= startValue) && (currentValue < endValue))
            setSVGText("oneAtATimeCurrent", new String(currentValue + 1));
        else
            setSVGText("oneAtATimeCurrent", new String(startValue));
    }
    else
    {
        if((currentValue > endValue) && (currentValue <= startValue))
            setSVGText("oneAtATimeCurrent", new String(currentValue - 1));
        else
            setSVGText("oneAtATimeCurrent", new String(startValue));
    }
        
    svgDocument.getElementById("oneAtATimeSetN").setAttribute("visibility", "visible");
    svgDocument.getElementById("oneAtATimeSetR").setAttribute("visibility", "visible");
}

function oneAtATimeSetNClick()
{
    oneAtATime('N');
    svgDocument.getElementById("oneAtATimeSetN").setAttribute("visibility", "hidden");
    svgDocument.getElementById("oneAtATimeSetR").setAttribute("visibility", "visible");
}

function oneAtATimeSetRClick()
{
    oneAtATime('R');
    svgDocument.getElementById("oneAtATimeSetR").setAttribute("visibility", "hidden");
    svgDocument.getElementById("oneAtATimeSetN").setAttribute("visibility", "visible");
}

function oneAtATime(state)
{
    addTurnoutStateChangeRequest(getDCCAddr(getSVGText("oneAtATimeCurrent")), state);
	
    executePanelStateChangeRequestsLowLevel(stateChangeRequests, false);
	setPanelStatus("Done");
}




function setAllStartClick()
{
    promptAndSetField("setAllStart");
}

function setAllEndClick()
{
    promptAndSetField("setAllEnd");
}

function setAllNClick()
{
    setAll('N');
}

function setAllRClick()
{
    setAll('R');
}

function setAll(state)
{
    var start = Number(getDCCAddr(getSVGText("setAllStart")));
    var end = Number(getDCCAddr(getSVGText("setAllEnd")));
    
    start = clampNumber(start, 1, 2044);
    end = clampNumber(end, 1, 2044);
    
    if(end > start)
    {
        for(var i = start; i <= end; i++)
            addTurnoutStateChangeRequest("" + i, state);
	}
    else
    {
        for(var i = start; i >= end; i--)
            addTurnoutStateChangeRequest("" + i, state);
    }
    
    executePanelStateChangeRequestsLowLevel(stateChangeRequests, false);
	setPanelStatus("Done");
}


function promptAndSetField(whichObj)
{
    promptForNumericField(whichObj, "Enter a turnout number:", 1, 2044);
}