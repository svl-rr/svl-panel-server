// Constant id prefix for objects
var DISPATCHSEGMENT_OBJID_PREFIX = "BLOCK";

var SELECTION_MIRRORING_ON = "Selection Mirroring: On";
var SELECTION_MIRRORING_OFF = "Selection Mirroring: Off";
var MIRRORED_TRAIN_SELECTION = "MIRRORED_TRAIN_SELECTION";
var SELECTION_MIRRORING_TEXTID = "SelectionMirroring";

var UNAUTHORIZED_STATE = "Unauthorized";
var AUTHORIZED_NB_STATE = "Authorized NB";
var AUTHORIZED_SB_STATE = "Authorized SB";
var AUTHORIZED_OOS_STATE = "Authorized OOS";
var OCCUPIED_NB_STATE = "Occupied NB";
var OCCUPIED_SB_STATE = "Occupied SB";
var OCCUPIED_OOS_STATE = "Occupied OOS";

var BLOCK_AUTH = "BA";
var TURNOUT_AUTH = "TA";

var ROUTE_AUTHORIZED_NA = "N/A";

var CONFLICTING_MOVEMENT_MSG = "The route selected conflicts with previously authorized movements.";

var dispatchSegmentStates = {};
var turnoutAuthsByDCCAddr = {};
var dispatchBlockElemIDsByNum = {};

var REGEX_TRAIN_LABEL = /^BLOCK\S*TrainLabel/;
var REGEX_NSO_LABEL = /^[NSO][0-9]+Label/;
var REGEX_NSO_TRAIN = /^[NSO][0-9]+Train/;

var nextAuthorizationState = AUTHORIZED_OOS_STATE;
var nextAuthorizationTrainID = "";

var selectionRect;
var selectedNSO;

var AUTHORIZED_COLOR = "#00ff00";
var OCCUPIED_COLOR = "#ff0000";
var OOS_COLOR = "#0000ff";
var UNAUTHORIZED_COLOR = "white";

var DISPATCH_DEFAULT_STYLE = { stroke: UNAUTHORIZED_COLOR, markerStart: null, markerEnd: null };
var DISPATCH_STATE_STYLES = {};
DISPATCH_STATE_STYLES[AUTHORIZED_OOS_STATE] = { stroke: OOS_COLOR, markerStart: null, markerEnd: null };
DISPATCH_STATE_STYLES[AUTHORIZED_NB_STATE] = { stroke: AUTHORIZED_COLOR, markerStart: null, markerEnd: "url(#TriangleAuthNBMarker)" };
DISPATCH_STATE_STYLES[AUTHORIZED_SB_STATE] = { stroke: AUTHORIZED_COLOR, markerStart: "url(#TriangleAuthSBMarker)", markerEnd: null };
DISPATCH_STATE_STYLES[OCCUPIED_NB_STATE] = { stroke: OCCUPIED_COLOR, markerStart: null, markerEnd: "url(#TriangleOccupiedNBMarker)" };
DISPATCH_STATE_STYLES[OCCUPIED_SB_STATE] = { stroke: OCCUPIED_COLOR, markerStart: "url(#TriangleOccupiedSBMarker)", markerEnd: null };
DISPATCH_STATE_STYLES[OCCUPIED_OOS_STATE] = { stroke: OCCUPIED_COLOR, markerStart: null, markerEnd: null };

var alwaysShowTrainID = true;

var AUTHORIZED_TO_OCCUPIED = {};
AUTHORIZED_TO_OCCUPIED[AUTHORIZED_NB_STATE] = OCCUPIED_NB_STATE;
AUTHORIZED_TO_OCCUPIED[AUTHORIZED_SB_STATE] = OCCUPIED_SB_STATE;
AUTHORIZED_TO_OCCUPIED[AUTHORIZED_OOS_STATE] = OCCUPIED_OOS_STATE;

function isOccupiedState(state)
{
	return (state == OCCUPIED_NB_STATE) || (state == OCCUPIED_SB_STATE) || (state == OCCUPIED_OOS_STATE);
}

function ensureNextTrainID()
{
	if((nextAuthorizationTrainID == "") || (nextAuthorizationTrainID == " "))
	{
		var returnedTrainID = prompt("Enter a train ID", "");

		if((returnedTrainID != null) && (returnedTrainID != "") && (returnedTrainID != " "))
			nextAuthorizationTrainID = returnedTrainID;
	}

	return (nextAuthorizationTrainID != null) && (nextAuthorizationTrainID != "") && (nextAuthorizationTrainID != " ");
}

function enableMultipleTurnoutAuthorizations(normalElemIDs, reverseElemIDs)
{
	for(var i = 0; i < normalElemIDs.length; i++)
	{
		var panelTurnout = getPanelTurnoutFromElemID(normalElemIDs[i]);
		if(panelTurnout != null)
			panelTurnout.allowMultipleNormalAuthorizations = true;
	}

	for(var i = 0; i < reverseElemIDs.length; i++)
	{
		var panelTurnout = getPanelTurnoutFromElemID(reverseElemIDs[i]);
		if(panelTurnout != null)
			panelTurnout.allowMultipleReverseAuthorizations = true;
	}
}

function registerDispatchSegmentState(entry)
{
	dispatchSegmentStates[entry.name] = entry;
	if(entry.name.indexOf(TURNOUT_AUTH) == 0)
	{
		var dccAddr = getDCCAddr(entry.name);
		if(turnoutAuthsByDCCAddr[dccAddr] == null)
			turnoutAuthsByDCCAddr[dccAddr] = [];
		turnoutAuthsByDCCAddr[dccAddr].push(entry);
	}
}

/* dispatchInit([Event] evt)
 * Called by PanelCommon.js to initialize dispatching separately
 */
function dispatchInit(evt)
{
	selectionRect = svgDocument.getElementById("selectedTrainIDRect");

	if(selectionRect == null)
		alert("Train ID selection rect could not be found in dispatchInit()!");
	else
		selectionRect.setAttribute("visibility", "hidden");

	var allTextElements = svgDocument.getElementsByTagName("text");
	for(var i = 0; i < allTextElements.length; i++)
	{
		var textElem = allTextElements[i];
		var textID = textElem.id;
		if(!textID)
			continue;

		if(REGEX_TRAIN_LABEL.test(textID))
		{
			setSVGText(textID, "");
		}
		else if(REGEX_NSO_LABEL.test(textID))
		{
			setStyleSubAttribute(textElem, "cursor", "pointer");
		}
		else if(REGEX_NSO_TRAIN.test(textID))
		{
			setSVGText(textID, "");
			setStyleSubAttribute(textElem, "cursor", "pointer");
		}
	}

    var allBlockElements = getAllObjectsOfTagNameAndID("path", DISPATCHSEGMENT_OBJID_PREFIX + "\\d+[A-Z]?");
    
    for(var j = 0; j < allBlockElements.length; j++)
    {
        var blockElemID = allBlockElements[j].id;
        var blockNum = getDCCAddr(blockElemID);
        var currentBlockID = BLOCK_AUTH + blockNum;

        if(dispatchBlockElemIDsByNum[blockNum] == null)
            dispatchBlockElemIDsByNum[blockNum] = [];
        dispatchBlockElemIDsByNum[blockNum].push(blockElemID);

        if(getDispatchLocalAuthorization(currentBlockID) == null)
            registerDispatchSegmentState({name:currentBlockID, route:ROUTE_AUTHORIZED_NA, state:UNAUTHORIZED_STATE, trainID:UNAUTHORIZED_STATE});
    }

    for(var k = 0; k < turnoutsOnPanel.length; k++)
    {
        registerDispatchSegmentState({name:TURNOUT_AUTH + turnoutsOnPanel[k].getInstanceID(), route:ROUTE_AUTHORIZED_NA, state:UNAUTHORIZED_STATE, trainID:UNAUTHORIZED_STATE});
    }
}

/* Entry point from server comms for sensors */

function setSensorState(sensorID, sensorState)
{
    if(sensorState == undefined)
		return false;
	else if((sensorState != JMRI_SENSOR_ACTIVE) && (sensorState != JMRI_SENSOR_INACTIVE))
	{
		alert("Bad sensor state (" + sensorState + ") passed to setSensorState() by " + sensorID);
		return false;
	}

	// Could be that sensorID is a userName.
	// If so, convert that userName into a sensorID
	// that the dispatch panel expects.
	var potentialUserName = sensorID;
	var matchedElements = svgDocument.getElementsByClassName(sensorID);
	for (var mIdx = 0; mIdx < matchedElements.length; mIdx++) {
		var elem = matchedElements[mIdx];
		var classesStr = elem.getAttribute("class");
        var classes = classesStr.split(" ");
        for (var cIdx = 0; cIdx < classes.length; cIdx++) {
            if (classes[cIdx] == 'sensor') {
            	// `elem` has an element ID like "BLOCK174".
            	var elementId = elem.id;
				// sensorID.search(...) below is looking for that suffix number (174)
				// prefixed with JMRI_SENSOR_OBJID_PREFIX.

				sensorID = JMRI_SENSOR_OBJID_PREFIX + elementId.replace(DISPATCHSEGMENT_OBJID_PREFIX, '');
				console.log('Mapped sensor', potentialUserName, 'to element ID', elementId, 'to hacky sensorID', sensorID);
				// TODO: remove hacky mapping once all loconet sensors are gone.
            }
        }
    }

	if(sensorID.search(JMRI_SENSOR_OBJID_PREFIX) == 0)
	{
		var blockAuthorization = getDispatchLocalAuthorization(BLOCK_AUTH + getDCCAddr(sensorID));         // will be null if a turnout
		var turnoutAuthorization = getDispatchLocalAuthorization(TURNOUT_AUTH + getDCCAddr(sensorID));      // will be null if not a turnout
		
		if(blockAuthorization != null) {
			setDispatchSensorState(blockAuthorization.name, blockAuthorization.state, sensorID, sensorState);
			return true;
		}
		
		if(turnoutAuthorization != null) {
			setDispatchSensorState(turnoutAuthorization.name, turnoutAuthorization.state, sensorID, sensorState);
			return true;
		}
			
		if((blockAuthorization == null) && (turnoutAuthorization == null))
			console.log("No corresponding authorization variable was found for sensor " + sensorID);
	}

	return false;
}

function setDispatchSensorState(authName, currentAuthState, sensorID, sensorState)
{
	if(sensorState == JMRI_SENSOR_ACTIVE)
	{
		var occupiedState = AUTHORIZED_TO_OCCUPIED[currentAuthState];
		if(occupiedState != null)
		{
			updateServerAuthorizationState(authName, null, occupiedState, null);
		}
		else if(!isOccupiedState(currentAuthState))
		{
			if(authName.indexOf(TURNOUT_AUTH) == 0)
			{
				var panelInstance = getPanelTurnoutFromDCCAddr(getDCCAddr(authName));

				if(panelInstance != null)
					updateServerAuthorizationState(authName, panelInstance.getSVGState(), OCCUPIED_OOS_STATE, "UNAUTHORIZED TRAIN!");
				else
					updateServerAuthorizationState(authName, "N", OCCUPIED_OOS_STATE, "UNAUTHORIZED TRAIN!");
			}
			else
				updateServerAuthorizationState(authName, null, OCCUPIED_OOS_STATE, "UNAUTHORIZED TRAIN!");
		}
	}
	else if(sensorState == JMRI_SENSOR_INACTIVE)
	{
		if(isOccupiedState(currentAuthState))
		{
			updateServerAuthorizationState(authName, ROUTE_AUTHORIZED_NA, UNAUTHORIZED_STATE, UNAUTHORIZED_STATE);
		}
		else
		{
			console.log("Unexpected sensor transition detected (" + sensorID + " changed to " + sensorState + "). Server and sensor states must not have been in sync.");
		}        
	}
}

function dispatchTurnoutSegmentClicked(elemID)
{
	var panelTurnout = getPanelTurnoutFromElemID(elemID);

	if(panelTurnout == null)
	{
		alert("PanelTurnout " + elemID + " could not be found in dispatchTurnoutSegmentClicked");
		return;
	}

	var authorizationName = TURNOUT_AUTH + getDCCAddrAndMotorSubAddr(elemID);

    var currentAuth = getDispatchLocalAuthorization(authorizationName);

	if(currentAuth == null)
	{
		alert("dispatchTurnoutSegmentClicked could not find local authorization for elemID " + elemID);
		return;
	}

	// Current authorized route matches item clicked
	if(currentAuth.route == getDCCAddrRoute(elemID))
	{
		var occupiedState = AUTHORIZED_TO_OCCUPIED[currentAuth.state];
		if(isOccupiedState(currentAuth.state))
		{
			updateServerAuthorizationState(authorizationName, ROUTE_AUTHORIZED_NA, UNAUTHORIZED_STATE, UNAUTHORIZED_STATE);
		}
		else if(occupiedState != null)
		{
			updateServerAuthorizationState(authorizationName, null, occupiedState, null);
		}
		else
		{
			alert("Unexpected dispatch segment state machine error for " + authorizationName + " in dispatchTurnoutSegmentClicked: " + currentAuth.state);
			updateServerAuthorizationState(authorizationName, ROUTE_AUTHORIZED_NA, UNAUTHORIZED_STATE, UNAUTHORIZED_STATE);
		}
    }
    else if(currentAuth.state == UNAUTHORIZED_STATE)
	{
		// Opposing direction being occupied or authorized will deny authorization
		var allowAuthorization = !anyTurnoutInstanceAuthorizedOrOccupied(true, elemID);
		
		// Same direction being occupied or authorized is determined by panel turnout (default is false)
		if(allowAuthorization && anyTurnoutInstanceAuthorizedOrOccupied(false, elemID))
			allowAuthorization = panelTurnout.doesTurnoutAllowMultipleAuthorizations(elemID);
		
		if(allowAuthorization)
		{
			if(ensureNextTrainID())
			{
				updateServerAuthorizationState(authorizationName, getDCCAddrRoute(elemID), nextAuthorizationState, nextAuthorizationTrainID);
				changeTurnoutRoute(elemID, false);
			}
		}
		else
		{
			alert(CONFLICTING_MOVEMENT_MSG);
		}
	}
	else	// user clicked on a different route in turnout but it wasn't unauthorized so there is nothing to do
	{
		alert(CONFLICTING_MOVEMENT_MSG);
	}
}

function anyTurnoutInstanceAuthorizedOrOccupied(checkOpposing, elemID)
{
    var turnoutDirectionToCheck = getDCCAddrRoute(elemID);
    
    if(checkOpposing)
        turnoutDirectionToCheck = (turnoutDirectionToCheck == 'R' ? 'N' : 'R');

    var turnoutAuths = turnoutAuthsByDCCAddr[getDCCAddr(elemID)] || [];
    for(var i = 0; i < turnoutAuths.length; i++)
    {
        if(turnoutAuths[i].route == turnoutDirectionToCheck && turnoutAuths[i].state != UNAUTHORIZED_STATE)
            return true;
    }
    
    return false;
}

function userClickChangeToNextState(elemID)
{
	var elem = svgDocument.getElementById(elemID);
	
	if(elem == null)
	{
		setPanelError("Bad object ID passed to userClickChangeToNextState(" + elemID + ")");
		return;
	}
    
    var blockAuthName = BLOCK_AUTH + getDCCAddr(elemID);
    
    var localAuth = getDispatchLocalAuthorization(blockAuthName);
    
    var occupiedState = AUTHORIZED_TO_OCCUPIED[localAuth.state];
    if(occupiedState != null)
    {
        // only used until sensors are implemented in the field. Dispatcher must emulate train movement via radio feedback
        updateServerAuthorizationState(blockAuthName, null, occupiedState, null);
    }
    else if(isOccupiedState(localAuth.state))
    {
        // only used until sensors are implemented in the field. Click should be ignored if sensors present
        updateServerAuthorizationState(blockAuthName, null, UNAUTHORIZED_STATE, UNAUTHORIZED_STATE);
    }
    else if(localAuth.state == UNAUTHORIZED_STATE)
    {
        if(ensureNextTrainID())
            updateServerAuthorizationState(blockAuthName, null, nextAuthorizationState, nextAuthorizationTrainID);
    }
    else
    {
        alert("Unexpected dispatch segment state machine error for " + blockAuthName + " in userClickChangeToNextState: " + localAuth.state);
        updateServerAuthorizationState(blockAuthName, null, UNAUTHORIZED_STATE, UNAUTHORIZED_STATE);
    }
}

/* updateServerAuthorizationState([String] name, [String] route, [String] state, [String] trainID)
 */
function updateServerAuthorizationState(name, route, state, trainID)
{
    var existing = dispatchSegmentStates[name];
    var resolvedRoute = route == null ? (existing != null ? existing.route : ROUTE_AUTHORIZED_NA) : route;
    var resolvedTrainID = trainID == null ? (existing != null ? existing.trainID : UNAUTHORIZED_STATE) : trainID;
    var newAuthString = resolvedRoute + ':' + state + ':' + resolvedTrainID;

    serverSet([new ServerObject(name, SERVER_TYPE_DISPATCH, newAuthString)]);
}

/* setDispatchAuthorization([String] elemID, [String] route, [String] state, [String] trainID)
*  This routine sets the local state variables (only) and then updates the SVG to display that state
 */
function setDispatchAuthorization(name, route, state, trainID)
{
    if(name.search(TURNOUT_AUTH) == 0)
    {
        // This is a turnout block segment
        setDispatchLocalAuthorization(name, route, state, trainID);
        
        if(state == UNAUTHORIZED_STATE)
        {
	        setDispatchSVGLowLevel(name.replace(TURNOUT_AUTH,PANEL_TURNOUT_OBJID_PREFIX) + ".R");
	        setDispatchSVGLowLevel(name.replace(TURNOUT_AUTH,PANEL_TURNOUT_OBJID_PREFIX) + ".N");
	    }
	    else
	    	setDispatchSVGLowLevel(name.replace(TURNOUT_AUTH,PANEL_TURNOUT_OBJID_PREFIX) + "." + route);
    }
    else if(name.search(BLOCK_AUTH) == 0)
    {
        // This is a standard block segment
        var blockNum = getDCCAddr(name);
        
        setDispatchLocalAuthorization(BLOCK_AUTH + blockNum, route, state, trainID);

        var cachedElemIDs = dispatchBlockElemIDsByNum[blockNum];
        if(cachedElemIDs != null)
        {
            for(var i = 0; i < cachedElemIDs.length; i++)
                setDispatchSVGLowLevel(cachedElemIDs[i]);
        }
        else
        {
            setDispatchSVGLowLevel(DISPATCHSEGMENT_OBJID_PREFIX + blockNum);

            var nextSubBlock = 'A';
            var success = setDispatchSVGLowLevel(DISPATCHSEGMENT_OBJID_PREFIX + blockNum + nextSubBlock);
            while(success)
            {
                nextSubBlock = String.fromCharCode(nextSubBlock.charCodeAt(0) + 1);

                success = setDispatchSVGLowLevel(DISPATCHSEGMENT_OBJID_PREFIX + blockNum + nextSubBlock);
            }
        }
    }
}

function setDispatchSVGLowLevel(elemID)
{
    var elem = svgDocument.getElementById(elemID);
	
	if(elem == null)
        return false;

	var localAuth = null;
	
	if(elemID.search(DISPATCHSEGMENT_OBJID_PREFIX) == 0)
		localAuth = getDispatchLocalAuthorization(BLOCK_AUTH + getDCCAddr(elemID));
	else if(elemID.search(PANEL_TURNOUT_OBJID_PREFIX) == 0)
		localAuth = getDispatchLocalAuthorization(TURNOUT_AUTH + getDCCAddrAndMotorSubAddr(elemID));

	var elemIDTextTrainID = elemID + "TrainLabel";
	var elemTextTrainID = svgDocument.getElementById(elemIDTextTrainID);

    var styleSpec = DISPATCH_STATE_STYLES[localAuth.state] || DISPATCH_DEFAULT_STYLE;
    setStyleSubAttribute(elem, "stroke", styleSpec.stroke);
    if(styleSpec.markerStart != null)
        setStyleSubAttribute(elem, "marker-start", styleSpec.markerStart);
    else
        removeStyleSubAttribute(elem, "marker-start");
    if(styleSpec.markerEnd != null)
        setStyleSubAttribute(elem, "marker-end", styleSpec.markerEnd);
    else
        removeStyleSubAttribute(elem, "marker-end");

    if(elemTextTrainID != null)
    {
    	addElementTitle(elemID, localAuth.trainID);
    
        if((localAuth.trainID != null) && (localAuth.trainID != UNAUTHORIZED_STATE) && (((localAuth.state != AUTHORIZED_NB_STATE) && (localAuth.state != AUTHORIZED_SB_STATE)) || alwaysShowTrainID))
        {
            setSVGText(elemIDTextTrainID, localAuth.trainID);
            elemTextTrainID.setAttribute("visibility", "visible");
        }
        else
        {
            elemTextTrainID.setAttribute("visibility", "hidden");
        }
    }

    return true;
}

function setDispatchLocalAuthorization(name, route, state, trainID)
{
    var existing = dispatchSegmentStates[name];
    if(existing != null)
    {
        // Update the new state
        existing.state = state;

        // Update the new route
        if(route != null)
            existing.route = route;

        // Only update trainID if it is not null
        if(trainID != null)
            existing.trainID = trainID;

        return;
    }

    // Didn't find an entry so create a new one
    registerDispatchSegmentState({name:name, route:route, state:state, trainID:trainID});
}

function getDispatchLocalAuthorization(name)
{
    return dispatchSegmentStates[name] || null;
}

function clickTrainListLabel(elemID)
{
	var trainIDElemID = elemID.replace("Label", "Train");
	
	var trainIDElem = svgDocument.getElementById(trainIDElemID);
	
	if(trainIDElem == null)
	{
		alert("Unsupported train ID element ID " + trainIDElem + " in clickTrainListLabel()!");
		return;
	}
	else
	{
		var currentTrainID = getTrainIDText(trainIDElemID);
	
		if(currentTrainID == " ")
			currentTrainID = "";
	
		var returnedTrainID = prompt("Enter a train ID:", currentTrainID);
		
        if((returnedTrainID != null) && (returnedTrainID != ""))
		{
            setTrainIDText(trainIDElemID, returnedTrainID);
            setNextAuthorizationTrain(trainIDElemID, true);
		}
	}
}

function clickClearTrainID(target)
{
    var trainIDElemID = target.parentNode.id.replace("ClearTrainID", "Train");
	
	var trainIDElem = svgDocument.getElementById(trainIDElemID);
	
	if(trainIDElem == null)
	{
		alert("Unsupported train ID element ID " + trainIDElem + " in clearTrainID()!");
		return;
	}
	else
	{
		setTrainIDText(trainIDElemID, "");
        setNextAuthorizationTrain(trainIDElemID, true);
	}
}

function setNextAuthorizationTrain(elemID, notifyServer = true)
{
	if(elemID.search("Train") != 2)
	{
		alert("Unsupported element ID " + elemID + " in setNextAuthorizationTrain()!");
		return;
	}

	if(elemID.charAt(0) == "N")
		nextAuthorizationState = AUTHORIZED_NB_STATE;
	else if(elemID.charAt(0) == "S")
		nextAuthorizationState = AUTHORIZED_SB_STATE;
	else if(elemID.charAt(0) == "O")
		nextAuthorizationState = AUTHORIZED_OOS_STATE;
	else
	{
		alert("Unsupported element ID " + elemID + " in setNextAuthorizationTrain()!");
		return;
	}
	
	var selectedElement = elemID.substring(0, 2);

	showSelectedAuthorizationElement(selectedElement);
	
	nextAuthorizationTrainID = getTrainIDText(elemID);
	
	if((nextAuthorizationTrainID == "") || (nextAuthorizationTrainID == " "))
		nextAuthorizationState = AUTHORIZED_OOS_STATE;
  
    if(notifyServer && getSelectionMirroringEnabled())
        setServerMirroredSelection(selectedElement);
}

function getSelectionMirroringEnabled()
{
	return (svgDocument.getElementById(SELECTION_MIRRORING_TEXTID) != null) && (getSVGText(SELECTION_MIRRORING_TEXTID) == SELECTION_MIRRORING_ON);
}

function toggleSelectionMirroringEnabled()
{
    if(getSelectionMirroringEnabled())
        setSVGText(SELECTION_MIRRORING_TEXTID, SELECTION_MIRRORING_OFF);
    else
        setSVGText(SELECTION_MIRRORING_TEXTID, SELECTION_MIRRORING_ON);
}

function setServerMirroredSelection(newSelection)
{
    sendServerRequests([new ServerObject(MIRRORED_TRAIN_SELECTION, SERVER_TYPE_DISPATCH, newSelection)], true);
}

function updateMirroredSelection(newSelection)
{
    setNextAuthorizationTrain(newSelection + "Train", false);
}

function getTrainIDText(trainIDElemID)
{
	return getSVGText(trainIDElemID);
}

function setTrainIDText(trainIDElemID, trainID)
{
    var oldTrainID = getSVGText(trainIDElemID);
    setSVGText(trainIDElemID, trainID);

    if(oldTrainID != trainID)
    {
        sendServerRequests([new ServerObject(trainIDElemID.substring(0,2), SERVER_TYPE_DISPATCH, trainID)], true);
    }

	showSelectedAuthorizationElement(trainIDElemID.substring(0, 2));
}

function showSelectedAuthorizationElement(whichElem)
{
	var leftElemID = whichElem + "Label";
	var rightElemID = whichElem + "Train";
	
	var leftElem = svgDocument.getElementById(leftElemID);
	var rightElem = svgDocument.getElementById(rightElemID);
    
	if((leftElem == null) || (rightElem == null))
	{
		alert("Unsupported element prefix " + whichElem + " in showSelectedAuthorizationElement()!");
		return;
	}
	
	if(selectionRect != null)
	{
		if(getTrainIDText(rightElemID) == "")
        {
			selectionRect.setAttribute("visibility", "hidden");
            selectedNSO = null;
		}
        else
		{
			selectionRect.setAttribute("visibility", "visible");
		
			var selectionRectOffset = 2;
		
			var lBBox = leftElem.getBBox();
			var rBBox = rightElem.getBBox();
			
			selectionRect.setAttribute("x", lBBox.x - selectionRectOffset);
			selectionRect.setAttribute("y", lBBox.y - selectionRectOffset);
			
			var width = (rBBox.x + rBBox.width + selectionRectOffset + 1) - (lBBox.x - selectionRectOffset);

			selectionRect.setAttribute("width", width < 0 ? width*-1 : width);
			selectionRect.setAttribute("height", lBBox.height + 2*selectionRectOffset);

            selectedNSO = whichElem;
		}
	}
	
	switch(whichElem.charAt(0))
	{
		case "O": setStyleSubAttribute(selectionRect, "stroke", OOS_COLOR); break;
		
		case "N":
		case "S": setStyleSubAttribute(selectionRect, "stroke", AUTHORIZED_COLOR); break;

		default: setStyleSubAttribute(selectionRect, "stroke", UNAUTHORIZED_COLOR); break;
	}
}

/* getCommonDispatchStates()
*  This is the method that PanelCommon.js uses to request initialization data from the server.  It is not used by DispatchCommon
*/

function getCommonDispatchStates()
{
    var commonObjs = [];
    var sensorObjs = [];
    
    for(var i = 1; i <= 8; i++)
    {
        commonObjs.push(new ServerObject("N" + i, SERVER_TYPE_DISPATCH, getTrainIDText("N" + i + "Train")));
        commonObjs.push(new ServerObject("S" + i, SERVER_TYPE_DISPATCH, getTrainIDText("S" + i + "Train")));
        commonObjs.push(new ServerObject("O" + i, SERVER_TYPE_DISPATCH, getTrainIDText("O" + i + "Train")));
    }

    var seenSensors = {};
    var cachedBlockNums = Object.keys(dispatchBlockElemIDsByNum);
    if(cachedBlockNums.length > 0)
    {
        for(var b = 0; b < cachedBlockNums.length; b++)
        {
            var addr = cachedBlockNums[b];
            commonObjs.push(new ServerObject(BLOCK_AUTH + addr, SERVER_TYPE_DISPATCH, null));
            var blockSensorName = JMRI_SENSOR_OBJID_PREFIX + addr;
            if(!seenSensors[blockSensorName])
            {
                seenSensors[blockSensorName] = true;
                sensorObjs.push(new ServerObject(blockSensorName, SERVER_TYPE_SENSOR, null));
            }
        }
    }
    else
    {
        var blockElements = {};
        var allBlockElements = getAllObjectsOfTagNameAndID("path", DISPATCHSEGMENT_OBJID_PREFIX + "\\d+[A-Z]?");
        for(var j = 0; j < allBlockElements.length; j++)
        {
            var blockID = DISPATCHSEGMENT_OBJID_PREFIX + getDCCAddr(allBlockElements[j].id);
            if(blockElements[blockID] == undefined)
                blockElements[blockID] = blockID;
        }

        for(var k in blockElements)
        {
            var addr = getDCCAddr(blockElements[k]);
            commonObjs.push(new ServerObject(BLOCK_AUTH + addr, SERVER_TYPE_DISPATCH, null));
            var blockSensorName = JMRI_SENSOR_OBJID_PREFIX + addr;
            if(!seenSensors[blockSensorName])
            {
                seenSensors[blockSensorName] = true;
                sensorObjs.push(new ServerObject(blockSensorName, SERVER_TYPE_SENSOR, null));
            }
        }
    }

    for(var m = 0; m < turnoutsOnPanel.length; m++)
    {
        commonObjs.push(new ServerObject(TURNOUT_AUTH + turnoutsOnPanel[m].getInstanceID(), SERVER_TYPE_DISPATCH, null));

        var turnoutSensorName = JMRI_SENSOR_OBJID_PREFIX + turnoutsOnPanel[m].getDCCID();
        if(!seenSensors[turnoutSensorName])
        {
            seenSensors[turnoutSensorName] = true;
            sensorObjs.push(new ServerObject(turnoutSensorName, SERVER_TYPE_SENSOR, null));
        }
    }
		
    return commonObjs.concat(sensorObjs);
}

/* setDispatchObject(stateObj)
*  This is the main entry point for information coming back from server.  All dispatch-related server sets go through this routine
*/

function setDispatchObject(object)
{
    if(object.type == SERVER_TYPE_DISPATCH)
    {
        // Handle train subpanels at bottom of dispatch panel
        if(object.name.search("[N|S|O][1-8]") == 0)
        {
            setSVGText(object.name + "Train", object.value);
            
            if(selectedNSO == object.name.substring(0,2))
            {
                if((object.value == "") || (object.value == null))
                {
                    selectionRect.setAttribute("visibility", "hidden");
                    selectedNSO = null;
                    
                    nextAuthorizationTrainID = "";
                    nextAuthorizationState = AUTHORIZED_OOS_STATE;
                }
                else
                    setNextAuthorizationTrain(selectedNSO + "Train", true);
            }
            
            var clearElemID = object.name.substring(0,2) + "ClearTrainID";
            var clearElem = svgDocument.getElementById(clearElemID);

            if(clearElem != null)
            {
                if(object.value == "")
                    clearElem.setAttribute("visibility", "hidden");
                else
                    clearElem.setAttribute("visibility", "visible");
            }
            
            return true;
        }
        // Handle block/turnout authorization/state
        else if((object.name.search(BLOCK_AUTH) == 0) || (object.name.search(TURNOUT_AUTH) == 0))
        {
        	var fields = object.value.split(':');
            var route = fields[0];
            var state = fields[1];
            var trainID = fields[2];
            
            if(trainID === "null")
                trainID = null;
            
            setDispatchAuthorization(object.name, route, state, trainID);
        
            return true;
        }
        // Handle selected train mirroring
        else if(object.name.search(MIRRORED_TRAIN_SELECTION) == 0)
        {
            if(getSelectionMirroringEnabled())
                updateMirroredSelection(object.value);
            
            return true;
        }
    }

    return false;
}

/* getDispatchObject(object)
*  This is the method that PanelCommon.js uses to initialize server state (if variables are not undefined).  It is not used by DispatchCommon
*/

function getDispatchObject(object)
{
    if(object.name.search("[N|S|O][1-8]") == 0)
    {
        object.value = getTrainIDText(object.name + "Train");
        return object;
    }
    else if((object.name.search(BLOCK_AUTH) == 0) || (object.name.search(TURNOUT_AUTH) == 0))
    {
    	var localAuth = getDispatchLocalAuthorization(object.name);
    
    	if(localAuth != null)
    	{
        	object.value = localAuth.route + ":" + localAuth.state + ":" + localAuth.trainID;
        	
	        return object;
	    }
    }
    
    return undefined;
}
