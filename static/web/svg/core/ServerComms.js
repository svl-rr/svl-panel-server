var DEBUG = false;

var SOCKET_CONNECTED = "Connected";
var SOCKET_DISCONNECTED = "Disconnected";

var socketStatus = SOCKET_DISCONNECTED;

var jmriSocket = null;

var JMRI_SOCKET_PORT = 3000;

// Object types we can send to the server
var SERVER_TYPE_TURNOUT = "turnout";
var SERVER_TYPE_DISPATCH = "memory";
var SERVER_TYPE_SENSOR = "sensor";
//var SERVER_TYPE_SIGNAL = "signal";

var supportedTypes = [SERVER_TYPE_TURNOUT, SERVER_TYPE_DISPATCH, SERVER_TYPE_SENSOR];

var SERVER_SET = 'set';
var SERVER_GET = 'get';

var undefinedStateMap = {"jmri":"0"};
var normalTurnoutStateMap = {"jmri":"2","svg":"N"};
var reverseTurnoutStateMap = {"jmri":"4","svg":"R"};
var onSensorStateMap = {"jmri":"2","svg":"on"};
var offSensorStateMap = {"jmri":"4","svg":"off"};

var pingTimer = null;
var reconnectTimer = null;
var reconnectDelay = 2000;
var MAX_RECONNECT_DELAY = 10000;

function getWebSocketURL()
{
    var protocol = (window.location.protocol === "https:") ? "wss://" : "ws://";
    var host = window.location.host;
    if (!host || host === "" || window.location.protocol === "file:") {
        host = "localhost:" + JMRI_SOCKET_PORT;
    }
    return protocol + host + "/json/";
}

function initSocketToServer(panelName)
{
    document.title = "JMRI SVG Panel: " + panelName;
	
	initSocketInstance();
}

function scheduleReconnect()
{
    if (reconnectTimer) {
        clearTimeout(reconnectTimer);
    }
    reconnectTimer = setTimeout(function() {
        reconnectTimer = null;
        initSocketInstance();
    }, reconnectDelay);

    // Exponential backoff up to MAX_RECONNECT_DELAY
    reconnectDelay = Math.min(Math.round(reconnectDelay * 1.5), MAX_RECONNECT_DELAY);
}

function initSocketInstance()
{
    // Avoid creating duplicate sockets if one is already connecting or connected
    if (jmriSocket && (jmriSocket.readyState === WebSocket.CONNECTING || jmriSocket.readyState === WebSocket.OPEN)) {
        return;
    }

    if (socketStatus == SOCKET_DISCONNECTED)
    {
        initJMRISocketInstance();
    }
}

function initJMRISocketInstance()
{
    var wsUrl = getWebSocketURL();
    console.log("connecting to JMRI WebSocket at " + wsUrl);

    try {
        jmriSocket = new WebSocket(wsUrl);
    } catch (err) {
        console.error("Failed to create WebSocket:", err);
        socketStatus = SOCKET_DISCONNECTED;
        handleSocketDisconnect();
        scheduleReconnect();
        return;
    }
    
    jmriSocket.onopen = function ()
    {
        console.log("connected via JMRI Socket!");

        socketStatus = SOCKET_CONNECTED;
        reconnectDelay = 2000;
        if (reconnectTimer) {
            clearTimeout(reconnectTimer);
            reconnectTimer = null;
        }

        // Set up ping to maintain connection (clear any previous timer)
        if (pingTimer) {
            clearInterval(pingTimer);
        }
        pingTimer = setInterval(function() {
            if (jmriSocket && jmriSocket.readyState === WebSocket.OPEN) {
                jmriSocket.send('{"type":"ping"}');
            }
        }, 10000);
        
        handleSocketConnect();
    };

    jmriSocket.onmessage = function(msg)
    {
        try {
            var msgObj = JSON.parse(msg.data);
            handleSocketDataResponse(handleJSONMessage(msgObj));
        } catch (e) {
            console.error("Error parsing WebSocket message:", e, msg.data);
        }
    };
    
    jmriSocket.onerror = function (e)
    {
        console.warn("web socket error: ", e);
    };

    jmriSocket.onclose = function (e)
    {
        console.log("disconnected from JMRI socket (code " + e.code + ")");
        
        socketStatus = SOCKET_DISCONNECTED;
        if (pingTimer) {
            clearInterval(pingTimer);
            pingTimer = null;
        }
        
        handleSocketDisconnect();
        scheduleReconnect();
    };   
}

function handleJSONMessage(msgObj)
{
    var serverObjs = [];

    if(msgObj != null)
    {
        var serverItem;

        if(!Array.isArray(msgObj))
        {
            serverItem = handleJSONObject(msgObj);

            if(serverItem != null)
                serverObjs.push(serverItem);
        }
        else
        {
            for(var i = 0; i < msgObj.length; i++)
            {
                serverItem = handleJSONObject(msgObj[i]);

                if(serverItem != null)
                    serverObjs.push(serverItem);
            }
        }
    }

    return serverObjs;
}

function handleJSONObject(msgObj)
{
    var humanReadableMessage = null;
    var serverObj = null;
    
    if(msgObj != null)
    {
        if (msgObj.type == "pong")
        {
            // Modifing DOM seems to help keep connection alive (for browsers where power saving might have been enabled)
            setPanelStatus("Panel Ready");
        }
        else if (msgObj.type == "hello")
        {
            humanReadableMessage = msgObj.data.railroad + " is running JMRI version " + msgObj.data.JMRI;
            console.log("server hello message: " + humanReadableMessage);
            
            setPanelStatus(humanReadableMessage);
        }
        else if (msgObj.type == "error")
        {
            humanReadableMessage = msgObj.data.message + " (code " + msgObj.data.code + ")";
            console.log("server error message: " + humanReadableMessage);
            setPanelStatus(humanReadableMessage);
        }
        else if(msgObj.type == "turnout")
        {
            if(DEBUG)
                console.log("server turnout message: " + msgObj.data.name + " has state " + msgObj.data.state);

            if(msgObj.data.state == undefinedStateMap.jmri)
                serverObj = new ServerObject(msgObj.data.name, SERVER_TYPE_TURNOUT);
            else if(msgObj.data.state == normalTurnoutStateMap.jmri)
                serverObj = new ServerObject(msgObj.data.name, SERVER_TYPE_TURNOUT, normalTurnoutStateMap.svg);
            else if (msgObj.data.state == reverseTurnoutStateMap.jmri)
                serverObj = new ServerObject(msgObj.data.name, SERVER_TYPE_TURNOUT, reverseTurnoutStateMap.svg);
        }
        else if(msgObj.type == "sensor")
        {
            if(DEBUG)
            {
                var name = msgObj.data.userName != "" ? msgObj.data.userName : msgObj.data.name;
                console.log("server sensor message: " + name + " has state " + msgObj.data.state);
            }
			
			if(msgObj.data.state == undefinedStateMap.jmri)
				serverObj = new ServerObject(msgObj.data.name, SERVER_TYPE_SENSOR);
			else if(msgObj.data.state == onSensorStateMap.jmri)
				serverObj = new ServerObject(msgObj.data.name, SERVER_TYPE_SENSOR, onSensorStateMap.svg);
			else if (msgObj.data.state == offSensorStateMap.jmri)
				serverObj = new ServerObject(msgObj.data.name, SERVER_TYPE_SENSOR, offSensorStateMap.svg);

            if(serverObj != null)
                serverObj.userName = msgObj.data.userName;
        }
        else if(msgObj.type == "memory")
        {
            if(DEBUG)
                console.log("server memory message: " + msgObj.data.name + " has value " + msgObj.data.value);
            
            if(msgObj.data.name.indexOf('IM') == 0)
                serverObj = new ServerObject(msgObj.data.name.substr(2), SERVER_TYPE_DISPATCH, msgObj.data.value);
            else
                serverObj = new ServerObject(msgObj.data.name, SERVER_TYPE_DISPATCH, msgObj.data.value);
        }
        else
            console.log("unknown server message of type: " + msgObj.type);
    }
    else
    {
        console.log("Null JSON server message received.");
        setPanelError("Null JSON server message received.");
    }
    
    return serverObj;
}

function UserNameServerObject(objectUserName, objectType) {
    var so = new ServerObject(objectUserName, objectType);
    so.useUserName = true;
    return so
}

function ServerObject(objectName, objectType, objectValue)
{
	this.name=objectName;
    this.useUserName = false;
    this.type=objectType;
	this.value=objectValue;
	
    this.getName=getName;
	this.getType=getType;
	this.getValue=getValue;
	
	this.setName=setName;
	this.setType=setType;
	this.setValue=setValue;
}

function getName()
{
	return this.name;
}

function setName(objectName)
{
	this.name=objectName;
}

function getType()
{
	return this.type;
}

function setType(objectType)
{
	this.type=objectType;
}

function getValue()
{
	return this.value;
}

function setValue(objectValue)
{
	this.value=objectValue;
}

function getJMRIObjects()
{
    for(var i = 0; i < supportedTypes.length; i++)
        getJMRIObjectsOfType(supportedTypes[i]);
}

function getJMRIObjectsOfType(type)
{
    if(type == SERVER_TYPE_DISPATCH)
        serverSendRawJSON('{"type":"list","list":"memories", "method":"get"}', SERVER_GET);
    else if(type == SERVER_TYPE_SENSOR)
        serverSendRawJSON('{"type":"list","list":"sensors", "method":"get"}', SERVER_GET);
    else if(type == SERVER_TYPE_TURNOUT)
        serverSendRawJSON('{"type":"list","list":"turnouts", "method":"get"}', SERVER_GET);
    else
        alert("Unnsupported type (" + type + ") passed to getAllJMRIObjects()");
}

function serverSet(setArray)
{
	serverSend(SERVER_SET, setArray);
}

function serverGet(getArray)
{
    serverSend(SERVER_GET, getArray);
}

function serverSend(action, dataArray)
{
	if((socketStatus == SOCKET_DISCONNECTED) || !enableServerAccesses)
	{        
        // Pretend the server returned the inbound item
        handleSocketDataResponse(dataArray);
	}
	else if(socketStatus == SOCKET_CONNECTED)
	{
        if((action == SERVER_GET) || (action == SERVER_SET))
        {
            for(var i = 0; i < dataArray.length; i++)
            {
                var jsonStr = null;
                
                if(action == SERVER_GET)
                	jsonStr = getAsGetJSONString(dataArray[i]);
                else if(action == SERVER_SET)
                	jsonStr = getAsSetJSONString(dataArray[i]);
                
                serverSendRawJSON(jsonStr, action);
            }
        }
        else
        {
            console.log("Error: unsupported action (" + action + ") in serverSend");
        }
	}
}

function serverSendRawJSON(jsonStr, action)
{
	if(socketStatus == SOCKET_CONNECTED)
	{
		if(jsonStr != null)
		{
			if(jmriSocket != null && jmriSocket.readyState === WebSocket.OPEN)
			{
				jmriSocket.send(jsonStr);
				return;
			}
		}
	}
	
	console.log("Error: serverSendRawJSON could not complete as expected (" + jsonStr + " " + action + " " + socketStatus + ")");
}

function getAsSetJSONString(serverObj)
{
    if(serverObj.type == SERVER_TYPE_TURNOUT)
    {
        var jmriState;
        
        if(serverObj.value == normalTurnoutStateMap.svg)
            jmriState = normalTurnoutStateMap.jmri;
        else if(serverObj.value == reverseTurnoutStateMap.svg)
            jmriState = reverseTurnoutStateMap.jmri;
        else
            jmriState = undefinedStateMap.jmri;
    
        return JSON.stringify({
            type: "turnout",
            data: { name: serverObj.name, state: String(jmriState) },
            method: "post"
        });
    }
    else if (serverObj.type == SERVER_TYPE_SENSOR) {
        var sensorData = { state: String(serverObj.value) };
        sensorData[serverObj.useUserName ? "userName" : "name"] = serverObj.name;
        return JSON.stringify({
            type: "sensor",
            data: sensorData,
            method: "post"
        });
    }
    else if(serverObj.type == SERVER_TYPE_DISPATCH)
    {
        return JSON.stringify({
            type: "memory",
            data: { name: "IM" + serverObj.name, value: String(serverObj.value) },
            method: "post"
        });
    }
    
    return null;
}

function getAsGetJSONString(serverObj)
{
    if(serverObj.type == SERVER_TYPE_TURNOUT)
    {
        return JSON.stringify({
            type: "turnout",
            data: { name: serverObj.name },
            method: "get"
        });
    }
    else if(serverObj.type == SERVER_TYPE_SENSOR)
    {
        var sensorData = {};
        sensorData[serverObj.useUserName ? "userName" : "name"] = serverObj.name;
        return JSON.stringify({
            type: "sensor",
            data: sensorData,
            method: "get"
        });
    }
    else if(serverObj.type == SERVER_TYPE_DISPATCH)
    {
        return JSON.stringify({
            type: "memory",
            data: { name: "IM" + serverObj.name },
            method: "get"
        });
    }
    
    return null;
}
