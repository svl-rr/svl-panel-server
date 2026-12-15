var fieldSensorElementsByKey = null;

function resetFieldSensorCache()
{
	fieldSensorElementsByKey = null;
}

function addFieldSensorElement(key, elem)
{
	if (!key || elem == null)
		return;

	var list = fieldSensorElementsByKey[key];
	if (list == null)
	{
		list = [];
		fieldSensorElementsByKey[key] = list;
	}
	if (list.indexOf(elem) === -1)
		list.push(elem);
}

function buildFieldSensorCache()
{
	fieldSensorElementsByKey = {};
	if (svgDocument == null)
		return;

	var sensorElements = svgDocument.getElementsByClassName("sensor");
	for (var i = 0; i < sensorElements.length; i++)
	{
		var elem = sensorElements[i];
		var classesStr = elem.getAttribute("class");
		if (!classesStr)
			continue;

		var classes = classesStr.split(" ");
		for (var c = 0; c < classes.length; c++)
		{
			var cls = classes[c];
			if (cls && cls !== "sensor")
				addFieldSensorElement(cls, elem);
		}
	}

	var pathElements = svgDocument.getElementsByTagName("path");
	for (var j = 0; j < pathElements.length; j++)
	{
		var pathElem = pathElements[j];
		if (pathElem.id && pathElem.id.indexOf("block") === 0)
			addFieldSensorElement(pathElem.id, pathElem);

		var pathClassesStr = pathElem.getAttribute("class");
		if (!pathClassesStr)
			continue;

		var pathClasses = pathClassesStr.split(" ");
		for (var k = 0; k < pathClasses.length; k++)
		{
			if (pathClasses[k].indexOf("block") === 0)
				addFieldSensorElement(pathClasses[k], pathElem);
		}
	}
}

function setSensorState(sensorID, sensorState)
{
	if (sensorState == undefined)
		return false;

	if (fieldSensorElementsByKey == null)
		buildFieldSensorCache();

	var strokeColor = (sensorState == JMRI_SENSOR_ACTIVE) ? "red" : "white";
	var matched = false;
	var seenElems = [];

	function updateForKey(key)
	{
		var list = fieldSensorElementsByKey[key];
		if (list == null)
			return;

		for (var i = 0; i < list.length; i++)
		{
			var elem = list[i];
			if (seenElems.indexOf(elem) === -1)
			{
				seenElems.push(elem);
				setStyleSubAttribute(elem, "stroke", strokeColor);
				matched = true;
			}
		}
	}

	updateForKey(sensorID);

	if (sensorID.indexOf("LS") === 0)
	{
		var blockKey = sensorID.replace("LS", "block");
		if (typeof DEBUG !== "undefined" && DEBUG)
			console.log("Trying sensorID", blockKey, "in field sensor cache");
		updateForKey(blockKey);
	}

	return matched;
}